import * as Sentry from '@sentry/nextjs';
import { Prisma } from '@prisma/client';
import {
  countCreatedThemedGameSessionsInRange,
  createDailyGameIfMissing,
  createGameSession,
  getUserByClerkUserId,
  getStarterGameBySlug,
  countSuccessfulThemedGameSessionsInRange,
  DailyGameAlreadyPlayedError as PersistenceDailyGameAlreadyPlayedError,
  finishGameSessionAndUpdateStats,
  getDailyGameByKey,
  getRecentDailyGameMetadata,
  getRecentThemedSessionMetadata,
  getPersistedGameSessionMetadata,
  hasUserPlayedDailyGame,
  listStarterGames,
  upsertStarterGame,
  upsertUserFromClerk,
  type CreateDailyGameIfMissingInput,
  type CreateGameSessionInput,
  type GetDailyGameByKeyInput,
  type GetStarterGameBySlugInput,
  type ListStarterGamesInput,
  type UpsertStarterGameInput,
  type UpsertUserFromClerkInput,
} from '@/server/persistence';
import { DailyAlreadyPlayedDomainError } from '@/server/domain/errors';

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
