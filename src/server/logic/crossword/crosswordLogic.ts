import { CrosswordSessionRepository, SharedGameRepository } from "@/server/dataRepository";
import { ConflictDomainError, DailyAlreadyPlayedDomainError, InternalDomainError } from "@/server/domain/errors";
import { gamesConfig } from "@/config/games";
import { Difficulty } from "../types";
import { type DailyCrosswordVariant } from "./generator/generateDailyCrossword";
import { generateDailyClassicCrossword } from "./generator/generateDailyClassicCrossword";
import { generateDailyMiniCrossword } from "./generator/generateDailyMiniCrossword";
import { generateThemedCrossword } from "./generator/generateThemedCrossword";
import { createCrosswordGameLogic } from "./crosswordGameLogic";
import { dailyCrosswordPayloadSchema, toPowerUpsState, toSessionAnnotations } from "./utils";
import { resolveDailyDifficulty } from "../dailyDifficulty";
import { createAiUsageTracker, createEmptyAiUsageSnapshot } from "../costs";
import { buildCrosswordContentMetadata, readCrosswordContentMetadata } from "../contentMetadata";
import { Config } from "./config";
import { createDailySeed } from "../seed";
import { isGuestActorId } from "@/server/auth/guest";
import { assertThemedGenerationQuota } from "../common/planQuota";
import {
  buildDailyGenerationGateKey,
  buildThemedGenerationGateKey,
  withDailyGenerationGate,
  withThemedGenerationGate,
} from "@/server/security/daily-generation-gate";

const DAILY_CROSSWORD_GATE_WAIT_TIMEOUT_MS = 95_000;
const DAILY_MINI_CROSSWORD_GATE_WAIT_TIMEOUT_MS = 45_000;
const THEMED_CROSSWORD_GATE_WAIT_TIMEOUT_MS = 95_000;

type DailyCrosswordSessionParams = {
  userId: string;
  locale: string;
  isMobile: boolean;
  powerUps: CrosswordSessionRepository.CrosswordPowerUpsState;
  dailyDate?: string;
};

const buildCrosswordHistoryContext = (history: unknown[]): string[] =>
  Array.from(
    new Set(
      history.flatMap((item) => readCrosswordContentMetadata(item).entryWords ?? [])
    )
  ).slice(0, 60);

const toDateKey = (value: Date): string => value.toISOString().slice(0, 10);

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
  const isGuest = isGuestActorId(params.userId);
  const persistentUser = isGuest
    ? null
    : await SharedGameRepository.upsertUser({
        clerkUserId: params.userId,
        preferredLocale: params.locale,
      });
  const selectedDailyDate = parseDailyDate(params.dailyDate);
  if (params.dailyDate && !selectedDailyDate) {
    throw new InternalDomainError("Invalid daily crossword date");
  }

  const dailyDate = selectedDailyDate ?? SharedGameRepository.getTodayUtcDate();
  const seed = createDailySeed({
    gameType: params.gameType,
    locale: params.locale,
    dailyDate,
  });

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
    const gameConfig = params.variant === "mini" ? gamesConfig.miniCrossword : gamesConfig.crossword;

    if (isGuest && gameConfig.access.guestDailyUnavailableWhenMissingContent) {
      return {
        available: false as const,
        locale: params.locale,
        dailyDate: toDateKey(dailyDate),
      };
    }

    const dailyDateKey = toDateKey(dailyDate);
    dailyGame = await withDailyGenerationGate({
      gateKey: buildDailyGenerationGateKey({
        gameType: params.gameType,
        locale: params.locale,
        dateKey: dailyDateKey,
      }),
      waitTimeoutMs:
        params.variant === "mini"
          ? DAILY_MINI_CROSSWORD_GATE_WAIT_TIMEOUT_MS
          : DAILY_CROSSWORD_GATE_WAIT_TIMEOUT_MS,
      findExisting: () =>
        SharedGameRepository.findDailyGameByKey({
          gameType: params.gameType,
          locale: params.locale,
          dailyDate,
        }),
      generate: async () => {
        const existingDailyGame = await SharedGameRepository.findDailyGameByKey({
          gameType: params.gameType,
          locale: params.locale,
          dailyDate,
        });
        if (existingDailyGame) {
          return existingDailyGame;
        }

        const recentDailyGames = await SharedGameRepository.findRecentDailyGameMetadata({
          gameType: params.gameType,
          locale: params.locale,
          beforeDailyDate: dailyDate,
          limit: 7,
        });
        const recentAvoidWords = buildCrosswordHistoryContext(
          recentDailyGames.map((dailyGameRow) => dailyGameRow.metadataJson)
        );
        const usageTracker = createAiUsageTracker();
        let generatedCrossword;
        try {
          generatedCrossword = params.variant === "mini"
            ? await generateDailyMiniCrossword({
                difficulty: dailyDifficulty,
                locale: params.locale,
                isMobile: params.isMobile,
                seed,
                recentAvoidWords,
                usageTracker,
              })
            : await generateDailyClassicCrossword({
                difficulty: dailyDifficulty,
                locale: params.locale,
                isMobile: params.isMobile,
                seed,
                recentAvoidWords,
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
        const contentMetadata = buildCrosswordContentMetadata({
          model: String(Config.aiConfig.model),
          difficulty: dailyDifficulty,
          grid: generatedCrossword.grid ?? [],
          annotations: generatedCrossword.annotations ?? [],
          puzzleDensity: generatedCrossword.puzzleDensity,
        });

        return SharedGameRepository.createDailyGame({
          gameType: params.gameType,
          locale: params.locale,
          dailyDate,
          payloadJson: generatedCrossword,
          metadataJson: {
            source: params.source,
            locale: params.locale,
            seed,
            generatedAt: new Date().toISOString(),
            isMobile: params.isMobile,
            variant: params.variant,
            aiUsage: aiUsageSnapshot,
            ...contentMetadata,
          },
        });
      },
    });
  }

  if (persistentUser) {
    const alreadyPlayed = await SharedGameRepository.hasUserPlayedDaily({
      userId: persistentUser.id,
      dailyGameId: dailyGame.id,
    });

    if (alreadyPlayed) {
      throw new DailyAlreadyPlayedDomainError();
    }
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

  if (persistentUser) {
    await SharedGameRepository.createPersistentSession({
      sessionId,
      userId: persistentUser.id,
      gameType: params.gameType,
      mode: "DAILY",
      locale: params.locale,
      dailyGameId: dailyGame.id,
      aiUsageSnapshot,
    });
  }

  return {
    available: true as const,
    locale: params.locale,
    dailyDate: toDateKey(dailyDate),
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

  if (!normalizedTopic) {
    throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
  }

  const persistentUser = await SharedGameRepository.upsertUser({
    clerkUserId: params.userId,
    preferredLocale: params.locale,
  });
  const quotaDate = SharedGameRepository.getTodayUtcDate();

  return withThemedGenerationGate({
    gateKey: buildThemedGenerationGateKey({
      userId: persistentUser.id,
      gameType: "CROSSWORD",
      dateKey: toDateKey(quotaDate),
    }),
    waitTimeoutMs: THEMED_CROSSWORD_GATE_WAIT_TIMEOUT_MS,
    execute: async () => {
      await assertThemedGenerationQuota({
        userId: persistentUser.id,
        planTier: persistentUser.planTier,
        gameType: "CROSSWORD",
        now: quotaDate,
      });
      const recentSessions = await SharedGameRepository.findRecentThemedSessionMetadata({
        userId: persistentUser.id,
        gameType: "CROSSWORD",
        locale: params.locale,
        topic: normalizedTopic,
        limit: 5,
      });
      const recentAvoidWords = buildCrosswordHistoryContext(
        recentSessions.map((session) => session.contentMetadataJson)
      );
      const usageTracker = createAiUsageTracker();

      const crossword = await generateThemedCrossword(
        normalizedTopic,
        params.difficulty,
        params.locale,
        params.isMobile,
        recentAvoidWords,
        usageTracker
      );
      const contentMetadata = buildCrosswordContentMetadata({
        model: String(Config.aiConfig.model),
        difficulty: params.difficulty,
        grid: crossword.grid ?? [],
        annotations: crossword.annotations ?? [],
        puzzleDensity: crossword.puzzleDensity,
      });
      const annotations = toSessionAnnotations(crossword.annotations ?? []);

      const { sessionId, session } = await CrosswordSessionRepository.createSession({
        userId: params.userId,
        locale: params.locale,
        mode: "themed",
        gridSolution: crossword.grid ?? [],
        annotations,
        powerUps: params.powerUps,
      });

      await SharedGameRepository.createPersistentSession({
        sessionId,
        userId: persistentUser.id,
        gameType: "CROSSWORD",
        mode: "THEMED",
        locale: params.locale,
        topic: normalizedTopic,
        contentMetadataJson: contentMetadata,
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
    },
  });
};

const CrosswordGameLogic = createCrosswordGameLogic();

export const CrosswordLogic = {
  getDailyCrossword,
  getDailyMiniCrossword,
  getThemedCrossword,
  ...CrosswordGameLogic,
};
