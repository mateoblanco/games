import * as Sentry from '@sentry/nextjs';
import { Prisma } from '@prisma/client';
import {
  countCreatedThemedGameSessionsInRange,
  createDailyGameIfMissing,
  createGameSession,
  createOrGetPublicGame,
  createPublicGameAttempt,
  reservePublicGameAttempt,
  getUserByClerkUserId,
  getStarterGameBySlug,
  countSuccessfulThemedGameSessionsInRange,
  DailyGameAlreadyPlayedError as PersistenceDailyGameAlreadyPlayedError,
  finishGameSessionAndUpdateStats,
  getDailyGameByKey,
  getPublicGameAttemptByActor,
  getPublicGameAttemptStatus,
  getPublicGameById,
  getPublicGameBySourceSessionId,
  getRecentDailyGameMetadata,
  getRecentThemedSessionMetadata,
  getPersistedGameSessionMetadata,
  getUserById,
  hasUserPlayedDailyGame,
  listStarterGames,
  listPublicGameLeaderboard,
  releaseReservedPublicGameAttempt,
  restartPublicGameAttempt,
  attachRuntimeSessionToPublicGameAttempt,
  PublicGameAttemptAlreadyExistsError as PersistencePublicGameAttemptAlreadyExistsError,
  upsertOwnerSeededPublicGameAttempt,
  updatePublicGameAttemptOutcome,
  upsertStarterGame,
  upsertUserFromClerk,
  type CreateDailyGameIfMissingInput,
  type CreateGameSessionInput,
  type CreatePublicGameAttemptInput,
  type CreatePublicGameInput,
  type GetDailyGameByKeyInput,
  type GetStarterGameBySlugInput,
  type ListStarterGamesInput,
  type PublicGameAttemptStatusValue,
  type ReservePublicGameAttemptInput,
  type UpsertStarterGameInput,
  type UpsertUserFromClerkInput,
} from '@/server/persistence';
import { DailyAlreadyPlayedDomainError, PublicGameAlreadyStartedDomainError } from '@/server/domain/errors';

export type BufferedClientGameEvent = {
  eventType: 'ANSWER_SUBMITTED' | 'POWERUP_USED' | 'QUESTION_TIMEOUT' | 'WORD_CHECKED';
  payload: unknown;
  eventAt?: string;
};

const toDateOrNow = (value?: string): Date => {
  if (!value) return new Date();

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return new Date();
  }

  return parsed;
};

const toUtcDateOnly = (value: Date): Date =>
  new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));

export const getTodayUtcDate = (): Date => toUtcDateOnly(new Date());

export const upsertUser = (input: UpsertUserFromClerkInput) => upsertUserFromClerk(input);

export const findUserByClerkUserId = (clerkUserId: string) => getUserByClerkUserId(clerkUserId);

export const findUserById = (id: string) => getUserById(id);

export const findDailyGameByKey = (input: GetDailyGameByKeyInput) => getDailyGameByKey(input);

export const createDailyGame = (input: CreateDailyGameIfMissingInput) => createDailyGameIfMissing(input);

export const findRecentDailyGameMetadata = (params: {
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  locale: string;
  beforeDailyDate?: Date;
  limit?: number;
}) => getRecentDailyGameMetadata(params);

export const findRecentThemedSessionMetadata = (params: {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  locale: string;
  topic: string;
  limit?: number;
}) => getRecentThemedSessionMetadata(params);

export const findPersistedSessionMetadata = (sessionId: string) => getPersistedGameSessionMetadata(sessionId);

export const findStarterGames = (params: ListStarterGamesInput) => listStarterGames(params);

export const findStarterGameBySlug = (params: GetStarterGameBySlugInput) => getStarterGameBySlug(params);

export const createOrUpdateStarterGame = (params: UpsertStarterGameInput) => upsertStarterGame(params);

export const createSharedPublicGame = (input: CreatePublicGameInput) => createOrGetPublicGame(input);

export const findPublicGameById = (params: {
  id: string;
  gameType?: "TRIVIA" | "CROSSWORD";
  locale?: string;
}) => getPublicGameById(params);

export const findPublicGameBySourceSessionId = (params: {
  sourceSessionId: string;
  gameType?: "TRIVIA" | "CROSSWORD";
}) => getPublicGameBySourceSessionId(params);

export const findPublicGameAttemptByActor = (params: {
  publicGameId: string;
  playerActorId: string;
}) => getPublicGameAttemptByActor(params);

export const createSharedPublicGameAttempt = async (input: CreatePublicGameAttemptInput) => {
  try {
    return await createPublicGameAttempt(input);
  } catch (error) {
    if (error instanceof PersistencePublicGameAttemptAlreadyExistsError) {
      throw new PublicGameAlreadyStartedDomainError();
    }

    throw error;
  }
};

export const reserveSharedPublicGameAttempt = async (input: ReservePublicGameAttemptInput) => {
  try {
    return await reservePublicGameAttempt(input);
  } catch (error) {
    if (error instanceof PersistencePublicGameAttemptAlreadyExistsError) {
      throw new PublicGameAlreadyStartedDomainError();
    }

    throw error;
  }
};

export const attachRuntimeSessionToSharedPublicGameAttempt = (params: {
  attemptId: string;
  runtimeSessionId: string;
}) => attachRuntimeSessionToPublicGameAttempt(params);

export const releaseReservedSharedPublicGameAttempt = (attemptId: string) =>
  releaseReservedPublicGameAttempt(attemptId);

export const findPublicGameAttemptStatus = (params: {
  publicGameId: string;
  playerActorId: string;
}): Promise<{
  status: PublicGameAttemptStatusValue;
  runtimeSessionId: string | null;
  scoreJson: Prisma.JsonValue | null;
}> => getPublicGameAttemptStatus(params);

export const persistPublicGameAttemptOutcome = (params: {
  runtimeSessionId: string;
  status: "FINISHED" | "GAVE_UP";
  scoreJson: Prisma.InputJsonValue;
  powerUpsUsedCount: number;
  endedAt?: Date;
}) => updatePublicGameAttemptOutcome(params);

export const restartSharedPublicGameAttempt = (params: {
  attemptId: string;
  runtimeSessionId: string;
  playerDisplayName: string;
  playerUserId?: string | null;
  isGuest: boolean;
  startedAt?: Date;
}) => restartPublicGameAttempt(params);

export const upsertOwnerSeededSharedPublicGameAttempt = (params: {
  publicGameId: string;
  sourceSessionId: string;
  playerActorId: string;
  playerUserId: string;
  playerDisplayName: string;
  status: "FINISHED" | "GAVE_UP";
  scoreJson: Prisma.InputJsonValue;
  powerUpsUsedCount: number;
  durationSec: number | null;
  startedAt: Date;
  endedAt: Date | null;
}) => upsertOwnerSeededPublicGameAttempt(params);

export const findPublicGameLeaderboard = (publicGameId: string) => listPublicGameLeaderboard(publicGameId);

export const hasUserPlayedDaily = (params: { userId: string; dailyGameId: string }) => hasUserPlayedDailyGame(params);

export const countPlayedThemedSessionsInRange = (params: {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  startedAtGte: Date;
  startedAtLt: Date;
}) => countSuccessfulThemedGameSessionsInRange(params);

export const countCreatedThemedSessionsInRange = (params: {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  startedAtGte: Date;
  startedAtLt: Date;
}) => countCreatedThemedGameSessionsInRange(params);

export const createPersistentSession = async (input: CreateGameSessionInput) => {
  try {
    return await createGameSession(input);
  } catch (error) {
    if (error instanceof PersistenceDailyGameAlreadyPlayedError) {
      throw new DailyAlreadyPlayedDomainError();
    }

    throw error;
  }
};

export const persistFinishedSession = async (params: {
  sessionId: string;
  status: 'FINISHED' | 'GAVE_UP';
  scoreSnapshot: Prisma.InputJsonValue;
  powerUpsUsedCount: number;
  events?: BufferedClientGameEvent[];
}): Promise<void> => {
  try {
    const events: Array<{
      eventType:
        | 'ANSWER_SUBMITTED'
        | 'POWERUP_USED'
        | 'QUESTION_TIMEOUT'
        | 'WORD_CHECKED'
        | 'GIVE_UP'
        | 'FINISH';
      payloadJson: Prisma.InputJsonValue;
      eventAt: Date;
    }> = (params.events ?? []).map((event) => ({
      eventType: event.eventType,
      payloadJson: event.payload as Prisma.InputJsonValue,
      eventAt: toDateOrNow(event.eventAt),
    }));

    events.push({
      eventType: params.status === 'GAVE_UP' ? 'GIVE_UP' : 'FINISH',
      payloadJson: {
        scoreSnapshot: params.scoreSnapshot,
      } as Prisma.InputJsonValue,
      eventAt: new Date(),
    });

    await finishGameSessionAndUpdateStats({
      sessionId: params.sessionId,
      status: params.status,
      scoreJson: params.scoreSnapshot as Prisma.InputJsonValue,
      powerUpsUsedCount: params.powerUpsUsedCount,
      events,
    });
  } catch (error) {
    Sentry.captureException(error);
    console.error('Failed to persist finished session', {
      sessionId: params.sessionId,
      status: params.status,
      error,
    });
  }
};
