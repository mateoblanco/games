import { CrosswordSessionRepository, SharedGameRepository } from "@/server/dataRepository";
import { generateDailyCrossword } from "./generator/generateDailyCrossword";
import { DailyAlreadyPlayedDomainError, InternalDomainError } from "@/server/domain/errors";
import { createCrosswordGameLogic } from "./crosswordGameLogic";
import { dailyCrosswordPayloadSchema, toPowerUpsState, toSessionAnnotations } from "./utils";
import { Difficulty } from "../types";
import { generateThemedCrossword } from "./generator/generateThemedCrossword";


const getDailyCrossword = async (params: {
  userId: string;
  locale: string;
  isMobile: boolean;
  powerUps: CrosswordSessionRepository.CrosswordPowerUpsState;
}) => {
  const persistentUser = await SharedGameRepository.upsertUser({
    clerkUserId: params.userId,
    preferredLocale: params.locale,
  });
  const dailyDate = SharedGameRepository.getTodayUtcDate();

  let dailyGame = await SharedGameRepository.findDailyGameByKey({
    gameType: 'CROSSWORD',
    locale: params.locale,
    dailyDate,
  });

  if (!dailyGame) {
    const generatedCrossword = await generateDailyCrossword(params.locale, params.isMobile);
    dailyGame = await SharedGameRepository.createDailyGame({
      gameType: 'CROSSWORD',
      locale: params.locale,
      dailyDate,
      payloadJson: generatedCrossword,
      metadataJson: {
        source: 'daily_crossword',
        locale: params.locale,
        generatedAt: new Date().toISOString(),
        isMobile: params.isMobile,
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
    throw new InternalDomainError('Invalid persisted daily crossword payload');
  }

  const annotations = toSessionAnnotations(parsedCrossword.data.annotations ?? []);

  const { sessionId, session } = await CrosswordSessionRepository.createSession({
    userId: params.userId,
    locale: params.locale,
    mode: 'daily',
    gridSolution: parsedCrossword.data.grid ?? [],
    annotations,
    powerUps: params.powerUps,
  });

  await SharedGameRepository.createPersistentSession({
    sessionId,
    userId: persistentUser.id,
    gameType: 'CROSSWORD',
    mode: 'DAILY',
    locale: params.locale,
    dailyGameId: dailyGame.id,
  });

  return {
    sessionId,
    gridMask: session.gridMask,
    annotations: CrosswordSessionRepository.toPublicSessionAnnotations(session.annotations),
    puzzleDensity: parsedCrossword.data.puzzleDensity,
    placementStats: parsedCrossword.data.placementStats,
    powerUpsState: toPowerUpsState(session.powerUps),
  };
};


const getThemedCrossword = async (params: {
  userId: string;
  topic: string;
  difficulty: Difficulty;
  locale: string;
  isMobile: boolean;
  powerUps: CrosswordSessionRepository.CrosswordPowerUpsState;
}) => {
  const crossword = await generateThemedCrossword(
    params.topic,
    params.difficulty,
    params.locale,
    params.isMobile
  );
  const annotations = toSessionAnnotations(crossword.annotations ?? []);

  const { sessionId, session } = await CrosswordSessionRepository.createSession({
    userId: params.userId,
    locale: params.locale,
    mode: 'themed',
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
    gameType: 'CROSSWORD',
    mode: 'THEMED',
    locale: params.locale,
    topic: params.topic,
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

const TriviaGameLogic = createCrosswordGameLogic();

export const CrosswordLogic = {
  getDailyCrossword,
  getThemedCrossword,
  ...TriviaGameLogic,
};
