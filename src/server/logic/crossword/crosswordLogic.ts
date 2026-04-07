import { CrosswordSessionRepository, SharedGameRepository } from "@/server/dataRepository";
import { ConflictDomainError, DailyAlreadyPlayedDomainError, InternalDomainError } from "@/server/domain/errors";
import { Difficulty } from "../types";
import { type DailyCrosswordVariant } from "./generator/generateDailyCrossword";
import { generateDailyClassicCrossword } from "./generator/generateDailyClassicCrossword";
import { generateDailyMiniCrossword } from "./generator/generateDailyMiniCrossword";
import { generateThemedCrossword } from "./generator/generateThemedCrossword";
import { createCrosswordGameLogic } from "./crosswordGameLogic";
import { dailyCrosswordPayloadSchema, toPowerUpsState, toSessionAnnotations } from "./utils";
import { resolveDailyDifficulty } from "../dailyDifficulty";
import { createAiUsageTracker, createEmptyAiUsageSnapshot } from "../costs";

type DailyCrosswordSessionParams = {
  userId: string;
  locale: string;
  isMobile: boolean;
  powerUps: CrosswordSessionRepository.CrosswordPowerUpsState;
  dailyDate?: string;
};

const parseDailyDate = (value?: string): Date | null => {
  if (!value) {
    return null;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() !== month - 1
    || parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return parsed;
};

const getDailyCrosswordByType = async (
  params: DailyCrosswordSessionParams & {
    gameType: "CROSSWORD" | "MINI_CROSSWORD";
    variant: DailyCrosswordVariant;
    source: "daily_crossword" | "daily_mini_crossword";
  }
) => {
  const persistentUser = await SharedGameRepository.upsertUser({
    clerkUserId: params.userId,
    preferredLocale: params.locale,
  });
  const selectedDailyDate = parseDailyDate(params.dailyDate);
  if (params.dailyDate && !selectedDailyDate) {
    throw new InternalDomainError("Invalid daily crossword date");
  }

  const dailyDate = selectedDailyDate ?? SharedGameRepository.getTodayUtcDate();

  let dailyGame = await SharedGameRepository.findDailyGameByKey({
    gameType: params.gameType,
    locale: params.locale,
    dailyDate,
  });
  let aiUsageSnapshot = createEmptyAiUsageSnapshot();
  const dailyDifficulty = resolveDailyDifficulty({
    gameType: params.gameType,
    dailyDate,
  });

  if (!dailyGame) {
    const usageTracker = createAiUsageTracker();
    let generatedCrossword;
    try {
      generatedCrossword = params.variant === "mini"
        ? await generateDailyMiniCrossword({
            difficulty: dailyDifficulty,
            locale: params.locale,
            isMobile: params.isMobile,
            usageTracker,
          })
        : await generateDailyClassicCrossword({
            difficulty: dailyDifficulty,
            locale: params.locale,
            isMobile: params.isMobile,
            usageTracker,
          });
    } catch (error) {
      if (params.variant === "mini") {
        console.error("Mini daily generation failed", { error });
        throw new ConflictDomainError("MINI_DAILY_UNAVAILABLE");
      }

      throw error;
    }
    aiUsageSnapshot = usageTracker.summary();

    dailyGame = await SharedGameRepository.createDailyGame({
      gameType: params.gameType,
      locale: params.locale,
      dailyDate,
      payloadJson: generatedCrossword,
      metadataJson: {
        source: params.source,
        locale: params.locale,
        difficulty: dailyDifficulty,
        generatedAt: new Date().toISOString(),
        isMobile: params.isMobile,
        variant: params.variant,
        aiUsage: aiUsageSnapshot,
      },
    });
  }

  const alreadyPlayed = await SharedGameRepository.hasUserPlayedDaily({
    userId: persistentUser.id,
    dailyGameId: dailyGame.id,
  });

  if (alreadyPlayed) {
    throw new DailyAlreadyPlayedDomainError();
  }

  const parsedCrossword = dailyCrosswordPayloadSchema.safeParse(dailyGame.payloadJson);
  if (!parsedCrossword.success) {
    throw new InternalDomainError("Invalid persisted daily crossword payload");
  }

  const annotations = toSessionAnnotations(parsedCrossword.data.annotations ?? []);

  const { sessionId, session } = await CrosswordSessionRepository.createSession({
    userId: params.userId,
    locale: params.locale,
    mode: "daily",
    gridSolution: parsedCrossword.data.grid ?? [],
    annotations,
    powerUps: params.powerUps,
  });

  await SharedGameRepository.createPersistentSession({
    sessionId,
    userId: persistentUser.id,
    gameType: params.gameType,
    mode: "DAILY",
    locale: params.locale,
    dailyGameId: dailyGame.id,
    aiUsageSnapshot,
  });

  return {
    sessionId,
    gridMask: session.gridMask,
    annotations: CrosswordSessionRepository.toPublicSessionAnnotations(session.annotations),
    puzzleDensity: parsedCrossword.data.puzzleDensity,
    placementStats: parsedCrossword.data.placementStats,
    difficulty: dailyDifficulty,
    powerUpsState: toPowerUpsState(session.powerUps),
  };
};

const getDailyCrossword = async (params: DailyCrosswordSessionParams) => {
  return getDailyCrosswordByType({
    ...params,
    gameType: "CROSSWORD",
    variant: "classic",
    source: "daily_crossword",
  });
};

const getDailyMiniCrossword = async (params: DailyCrosswordSessionParams) => {
  return getDailyCrosswordByType({
    ...params,
    gameType: "MINI_CROSSWORD",
    variant: "mini",
    source: "daily_mini_crossword",
  });
};

const getThemedCrossword = async (params: {
  userId: string;
  topic: string;
  difficulty: Difficulty;
  locale: string;
  isMobile: boolean;
  powerUps: CrosswordSessionRepository.CrosswordPowerUpsState;
}) => {
  const normalizedTopic = params.topic.trim();
  const usageTracker = createAiUsageTracker();

  if (!normalizedTopic) {
    throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
  }

  const crossword = await generateThemedCrossword(
    normalizedTopic,
    params.difficulty,
    params.locale,
    params.isMobile,
    usageTracker
  );
  const annotations = toSessionAnnotations(crossword.annotations ?? []);

  const { sessionId, session } = await CrosswordSessionRepository.createSession({
    userId: params.userId,
    locale: params.locale,
    mode: "themed",
    gridSolution: crossword.grid ?? [],
    annotations,
    powerUps: params.powerUps,
  });

  const persistentUser = await SharedGameRepository.upsertUser({
    clerkUserId: params.userId,
    preferredLocale: params.locale,
  });

  await SharedGameRepository.createPersistentSession({
    sessionId,
    userId: persistentUser.id,
    gameType: "CROSSWORD",
    mode: "THEMED",
    locale: params.locale,
    topic: normalizedTopic,
    aiUsageSnapshot: usageTracker.summary(),
  });

  return {
    sessionId,
    gridMask: session.gridMask,
    annotations: CrosswordSessionRepository.toPublicSessionAnnotations(session.annotations),
    puzzleDensity: crossword.puzzleDensity,
    placementStats: crossword.placementStats,
    powerUpsState: toPowerUpsState(session.powerUps),
  };
};

const CrosswordGameLogic = createCrosswordGameLogic();

export const CrosswordLogic = {
  getDailyCrossword,
  getDailyMiniCrossword,
  getThemedCrossword,
  ...CrosswordGameLogic,
};
