import "server-only";
import z from "zod";

import {
  DailyStatus,
  EventType,
  GameMode,
  GameType,
  PlanTier,
  Prisma,
  type PublicGame,
  type PublicGameAttempt,
  type StarterGame,
  SessionStatus,
  type GameEvent,
  type GameSession,
  type User,
  type UserStats,
} from "@prisma/client";
import { db } from "@/server/db";
import { getCrosswordSession } from "@/server/game-sessions/crossword-session/session";
import { getTriviaSession } from "@/server/game-sessions/trivia-session/session";
import type { AiUsageSnapshot } from "@/server/logic/costs";
import { Difficulty, TopicCategory, TopicCategorySchema } from "@/server/logic/types";
import {
  DAY_MS,
  getCurrentStreak,
  getMedalFromScoreJson,
  isSessionExpired,
  toUtcDayKey,
} from "@/server/persistence/userStats";

export const DEFAULT_SESSION_EXPIRES_IN_SECONDS = 60 * 60 * 24;

export type UpsertUserFromClerkInput = {
  clerkUserId: string;
  planTier?: PlanTier | null;
  email?: string | null;
  name?: string | null;
  preferredLocale?: string | null;
  timezone?: string | null;
};

export type CreateDailyGameIfMissingInput = {
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  locale: string;
  dailyDate: Date;
  payloadJson: Prisma.InputJsonValue;
  metadataJson?: Prisma.InputJsonValue;
  status?: DailyStatus;
};

export type GetDailyGameByKeyInput = {
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  locale: string;
  dailyDate: Date;
};

export type CreateGameSessionInput = {
  sessionId?: string;
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  mode: GameMode;
  locale: string;
  dailyGameId?: string | null;
  starterGameId?: string | null;
  topic?: string | null;
  contentMetadataJson?: Prisma.InputJsonValue;
  startedAt?: Date;
  expiresInSeconds?: number;
  scoreJson?: Prisma.InputJsonValue;
  aiUsageSnapshot?: AiUsageSnapshot;
};

export type AppendGameEventInput = {
  sessionId: string;
  eventType: EventType;
  payloadJson: Prisma.InputJsonValue;
  eventAt?: Date;
};

export type FinishGameSessionInput = {
  sessionId: string;
  status: Exclude<SessionStatus, "ACTIVE">;
  scoreJson: Prisma.InputJsonValue;
  endedAt?: Date;
  powerUpsUsedCount?: number;
  events?: Array<{
    eventType: EventType;
    payloadJson: Prisma.InputJsonValue;
    eventAt?: Date;
  }>;
};

export type SessionWithDerivedExpiration = GameSession & {
  isExpired: boolean;
};

export type StarterGameSummary = Pick<
  StarterGame,
  "id" | "locale" | "slug" | "title" | "topic" | "sortOrder" | "isPublished"
> & {
  gameType: "TRIVIA" | "CROSSWORD";
  category: TopicCategory | null;
  difficulty: Difficulty;
};

export type UpsertStarterGameInput = {
  gameType: "TRIVIA" | "CROSSWORD";
  locale: string;
  slug: string;
  title: string;
  topic: string;
  category?: TopicCategory | null;
  difficulty: Difficulty;
  payloadJson: Prisma.InputJsonValue;
  metadataJson?: Prisma.InputJsonValue;
  sortOrder?: number;
  isPublished?: boolean;
};

export type ListStarterGamesInput = {
  gameType: "TRIVIA" | "CROSSWORD";
  locale: string;
  publishedOnly?: boolean;
};

export type GetStarterGameBySlugInput = {
  gameType: "TRIVIA" | "CROSSWORD";
  locale: string;
  slug: string;
  publishedOnly?: boolean;
};

export type CreatePublicGameInput = {
  ownerUserId: string;
  sourceSessionId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  locale: string;
  topic: string;
  difficulty: Difficulty;
  payloadJson: Prisma.InputJsonValue;
  metadataJson?: Prisma.InputJsonValue;
  isPublic?: boolean;
};

export type CreatePublicGameAttemptInput = {
  publicGameId: string;
  playerActorId: string;
  playerUserId?: string | null;
  playerDisplayName: string;
  isGuest: boolean;
  runtimeSessionId: string;
  startedAt?: Date;
  scoreJson?: Prisma.InputJsonValue;
};

export type ReservePublicGameAttemptInput = {
  publicGameId: string;
  playerActorId: string;
  playerUserId?: string | null;
  playerDisplayName: string;
  isGuest: boolean;
  startedAt?: Date;
  scoreJson?: Prisma.InputJsonValue;
};

export type PublicGameAttemptStatusValue = "not_started" | "in_progress" | "completed";

export type PublicGameLeaderboardEntry = {
  id: string;
  playerDisplayName: string;
  isGuest: boolean;
  medal: string | null;
  resultLabel: string | null;
  powerUpsUsedCount: number;
  durationSec: number | null;
  status: Exclude<SessionStatus, "ACTIVE">;
  endedAt: Date | null;
};

export type UpsertOwnerSeededPublicGameAttemptInput = {
  publicGameId: string;
  sourceSessionId: string;
  playerActorId: string;
  playerUserId: string;
  playerDisplayName: string;
  status: Exclude<SessionStatus, "ACTIVE">;
  scoreJson: Prisma.InputJsonValue;
  powerUpsUsedCount: number;
  durationSec: number | null;
  startedAt: Date;
  endedAt: Date | null;
};

export class DailyGameAlreadyPlayedError extends Error {
  constructor() {
    super("Daily game already played by this user");
    this.name = "DailyGameAlreadyPlayedError";
  }
}

export class PublicGameAttemptAlreadyExistsError extends Error {
  constructor() {
    super("Public game attempt already exists for this actor");
    this.name = "PublicGameAttemptAlreadyExistsError";
  }
}

const PUBLIC_MEDAL_RANK: Record<string, number> = {
  star: 4,
  gold: 3,
  silver: 2,
  bronze: 1,
};

const toUtcDateOnly = (value: Date): Date => {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
};

const toResultBreakdown = (scoreJson: Prisma.JsonValue): {
  label: string | null;
  ratio: number | null;
  value: number | null;
  total: number | null;
} => {
  if (!scoreJson || typeof scoreJson !== "object" || Array.isArray(scoreJson)) {
    return { label: null, ratio: null, value: null, total: null };
  }

  const result = (scoreJson as Prisma.JsonObject).result;
  if (typeof result !== "string") {
    return { label: null, ratio: null, value: null, total: null };
  }

  const match = result.match(/^(\d+)\/(\d+)$/);
  if (!match) {
    return { label: result, ratio: null, value: null, total: null };
  }

  const value = Number(match[1]);
  const total = Number(match[2]);
  if (!Number.isFinite(value) || !Number.isFinite(total) || total <= 0) {
    return { label: result, ratio: null, value: null, total: null };
  }

  return {
    label: result,
    ratio: value / total,
    value,
    total,
  };
};

const toScoreMedal = (scoreJson: Prisma.JsonValue): string | null => {
  if (!scoreJson || typeof scoreJson !== "object" || Array.isArray(scoreJson)) {
    return null;
  }

  const medal = (scoreJson as Prisma.JsonObject).medal;
  return typeof medal === "string" ? medal : null;
};

const assertSessionShape = (input: CreateGameSessionInput): void => {
  if (input.mode === "DAILY" && !input.dailyGameId) {
    throw new Error("DAILY sessions require a dailyGameId");
  }

  if (input.mode === "DAILY" && input.starterGameId) {
    throw new Error("DAILY sessions must not include starterGameId");
  }

  if (input.mode === "THEMED" && (input.dailyGameId || input.starterGameId)) {
    throw new Error("THEMED sessions must not include dailyGameId or starterGameId");
  }

  if (input.mode === "STARTER" && !input.starterGameId) {
    throw new Error("STARTER sessions require a starterGameId");
  }

  if (input.mode === "STARTER" && input.dailyGameId) {
    throw new Error("STARTER sessions must not include dailyGameId");
  }
};

const buildUserUpdateData = (input: UpsertUserFromClerkInput): Prisma.UserUpdateInput => ({
  ...(input.planTier !== undefined
    ? {
        planTier: input.planTier ?? PlanTier.FREE,
      }
    : {}),
  ...(input.email !== undefined
    ? {
        email: input.email,
      }
    : {}),
  ...(input.name !== undefined
    ? {
        name: input.name,
      }
    : {}),
  ...(input.preferredLocale !== undefined
    ? {
        preferredLocale: input.preferredLocale,
      }
    : {}),
  ...(input.timezone !== undefined
    ? {
        timezone: input.timezone,
      }
    : {}),
});

export const getUserByClerkUserId = async (clerkUserId: string): Promise<User | null> => {
  return db.user.findUnique({
    where: {
      clerkUserId,
    },
  });
};

export const getUserById = async (id: string): Promise<User | null> => {
  return db.user.findUnique({
    where: {
      id,
    },
  });
};

export const upsertUserFromClerk = async (input: UpsertUserFromClerkInput): Promise<User> => {
  return db.user.upsert({
    where: {
      clerkUserId: input.clerkUserId,
    },
    create: {
      clerkUserId: input.clerkUserId,
      planTier: input.planTier ?? PlanTier.FREE,
      email: input.email ?? null,
      name: input.name ?? null,
      preferredLocale: input.preferredLocale ?? null,
      timezone: input.timezone ?? null,
    },
    update: buildUserUpdateData(input),
  });
};

export const createDailyGameIfMissing = async (input: CreateDailyGameIfMissingInput) => {
  const normalizedDate = toUtcDateOnly(input.dailyDate);

  return db.dailyGame.upsert({
    where: {
      gameType_locale_dailyDate: {
        gameType: input.gameType,
        locale: input.locale,
        dailyDate: normalizedDate,
      },
    },
    create: {
      gameType: input.gameType,
      mode: "DAILY",
      locale: input.locale,
      dailyDate: normalizedDate,
      payloadJson: input.payloadJson,
      metadataJson: input.metadataJson ?? {},
      status: input.status ?? DailyStatus.PUBLISHED,
    },
    update: {},
  });
};

export const getDailyGameByKey = async (input: GetDailyGameByKeyInput) => {
  const normalizedDate = toUtcDateOnly(input.dailyDate);

  return db.dailyGame.findUnique({
    where: {
      gameType_locale_dailyDate: {
        gameType: input.gameType,
        locale: input.locale,
        dailyDate: normalizedDate,
      },
    },
  });
};

export const getRecentDailyGameMetadata = async (params: {
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  locale: string;
  beforeDailyDate?: Date;
  limit?: number;
}) => {
  const beforeDailyDate = params.beforeDailyDate ? toUtcDateOnly(params.beforeDailyDate) : null;

  return db.dailyGame.findMany({
    where: {
      gameType: params.gameType,
      locale: params.locale,
      ...(beforeDailyDate ? { dailyDate: { lt: beforeDailyDate } } : {}),
    },
    orderBy: {
      dailyDate: "desc",
    },
    take: Math.max(1, Math.min(params.limit ?? 10, 100)),
    select: {
      id: true,
      dailyDate: true,
      metadataJson: true,
    },
  });
};

export const getRecentThemedSessionMetadata = async (params: {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  locale: string;
  topic: string;
  limit?: number;
}) => {
  return db.gameSession.findMany({
    where: {
      userId: params.userId,
      gameType: params.gameType,
      mode: GameMode.THEMED,
      locale: params.locale,
      topic: params.topic,
      contentMetadataJson: {
        not: Prisma.AnyNull,
      },
    },
    orderBy: {
      startedAt: "desc",
    },
    take: Math.max(1, Math.min(params.limit ?? 10, 100)),
    select: {
      id: true,
      topic: true,
      startedAt: true,
      contentMetadataJson: true,
    },
  });
};

export const listStarterGames = async (input: ListStarterGamesInput): Promise<StarterGameSummary[]> => {
  const games = await db.starterGame.findMany({
    where: {
      gameType: input.gameType,
      locale: input.locale,
      ...(input.publishedOnly !== false ? { isPublished: true } : {}),
    },
    orderBy: [
      { sortOrder: "asc" },
      { createdAt: "asc" },
    ],
    select: {
      id: true,
      gameType: true,
      locale: true,
      slug: true,
      title: true,
      topic: true,
      category: true,
      difficulty: true,
      sortOrder: true,
      isPublished: true,
    },
  });

  return games.flatMap((game) => {
    const parsedDifficulty = z.nativeEnum(Difficulty).safeParse(game.difficulty);
    if (!parsedDifficulty.success) {
      return [];
    }

    const parsedCategory = game.category === null
      ? { success: true as const, data: null }
      : TopicCategorySchema.safeParse(game.category);

    return [{
      ...game,
      gameType: game.gameType as "TRIVIA" | "CROSSWORD",
      category: parsedCategory.success ? parsedCategory.data as TopicCategory : null,
      difficulty: parsedDifficulty.data,
    }];
  });
};

export const getStarterGameBySlug = async (input: GetStarterGameBySlugInput) => {
  return db.starterGame.findUnique({
    where: {
      gameType_locale_slug: {
        gameType: input.gameType,
        locale: input.locale,
        slug: input.slug,
      },
    },
  }).then((starterGame) => {
    if (!starterGame) {
      return null;
    }

    if (input.publishedOnly !== false && !starterGame.isPublished) {
      return null;
    }

    return starterGame;
  });
};

export const upsertStarterGame = async (input: UpsertStarterGameInput) => {
  return db.starterGame.upsert({
    where: {
      gameType_locale_slug: {
        gameType: input.gameType,
        locale: input.locale,
        slug: input.slug,
      },
    },
    create: {
      gameType: input.gameType,
      mode: GameMode.STARTER,
      locale: input.locale,
      slug: input.slug,
      title: input.title,
      topic: input.topic,
      category: input.category ?? null,
      difficulty: input.difficulty,
      payloadJson: input.payloadJson,
      metadataJson: input.metadataJson ?? {},
      sortOrder: input.sortOrder ?? 0,
      isPublished: input.isPublished ?? false,
    },
    update: {
      title: input.title,
      topic: input.topic,
      category: input.category ?? null,
      difficulty: input.difficulty,
      payloadJson: input.payloadJson,
      metadataJson: input.metadataJson ?? {},
      sortOrder: input.sortOrder ?? 0,
      isPublished: input.isPublished ?? false,
    },
  });
};

export const countSuccessfulThemedGameSessionsInRange = async (params: {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  startedAtGte: Date;
  startedAtLt: Date;
}) => {
  const sessions = await db.gameSession.findMany({
    where: {
      userId: params.userId,
      gameType: params.gameType,
      mode: GameMode.THEMED,
      startedAt: {
        gte: params.startedAtGte,
        lt: params.startedAtLt,
      },
    },
    select: {
      id: true,
      gameType: true,
      status: true,
    },
  });

  const playedSessions = await Promise.all(
    sessions.map((session) =>
      isPersistedGameSessionPlayed({
        sessionId: session.id,
        gameType: session.gameType,
        status: session.status,
      })
    )
  );

  return playedSessions.filter(Boolean).length;
};

export const countCreatedThemedGameSessionsInRange = async (params: {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  startedAtGte: Date;
  startedAtLt: Date;
}) => {
  return db.gameSession.count({
    where: {
      userId: params.userId,
      gameType: params.gameType,
      mode: GameMode.THEMED,
      startedAt: {
        gte: params.startedAtGte,
        lt: params.startedAtLt,
      },
    },
  });
};

const hasTriviaSessionProgress = (session: Awaited<ReturnType<typeof getTriviaSession>>): boolean => {
  if (!session) {
    return true;
  }

  if (session.powerUpsUsedCount > 0) {
    return true;
  }

  return session.questions.some(
    (question) =>
      question.userAnswerId !== null ||
      question.userRepeatAnswerId !== null ||
      question.revealedCorrectAnswerId !== null ||
      question.hiddenAnswerIds.length > 0 ||
      question.timeUp ||
      question.resolved ||
      question.status !== "idle" ||
      question.powerUp !== null
  );
};

const hasCrosswordSessionProgress = (session: Awaited<ReturnType<typeof getCrosswordSession>>): boolean => {
  if (!session) {
    return true;
  }

  return (
    session.powerUpsUsedCount > 0 ||
    session.solvedWordKeys.length > 0 ||
    (session.attemptedWordKeys?.length ?? 0) > 0 ||
    session.lockedCellKeys.length > 0 ||
    session.powerUpLetterCells.length > 0 ||
    session.powerUpWordIndexes.length > 0 ||
    session.status !== "active"
  );
};

export const hasActiveGameSessionProgress = async (params: {
  sessionId: string;
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
}): Promise<boolean> => {
  if (params.gameType === "TRIVIA") {
    const session = await getTriviaSession(params.sessionId);
    return hasTriviaSessionProgress(session);
  }

  const session = await getCrosswordSession(params.sessionId);
  return hasCrosswordSessionProgress(session);
};

export const isPersistedGameSessionPlayed = async (params: {
  sessionId: string;
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  status: SessionStatus;
}): Promise<boolean> => {
  if (params.status === SessionStatus.FINISHED || params.status === SessionStatus.GAVE_UP) {
    return true;
  }

  if (params.status !== SessionStatus.ACTIVE) {
    return false;
  }

  return hasActiveGameSessionProgress({
    sessionId: params.sessionId,
    gameType: params.gameType,
  });
};

export const createGameSession = async (input: CreateGameSessionInput): Promise<GameSession> => {
  assertSessionShape(input);

  const startedAt = input.startedAt ?? new Date();
  const expiresInSeconds = input.expiresInSeconds ?? DEFAULT_SESSION_EXPIRES_IN_SECONDS;
  const expiresAt = new Date(startedAt.getTime() + expiresInSeconds * 1000);

  try {
    return await db.gameSession.create({
      data: {
        userId: input.userId,
        ...(input.sessionId ? { id: input.sessionId } : {}),
        gameType: input.gameType,
        mode: input.mode,
        locale: input.locale,
        dailyGameId: input.dailyGameId ?? null,
        starterGameId: input.starterGameId ?? null,
        topic: input.topic ?? null,
        contentMetadataJson: input.contentMetadataJson,
        status: SessionStatus.ACTIVE,
        scoreJson: input.scoreJson ?? {},
        startedAt,
        expiresAt,
        aiModelsJson: input.aiUsageSnapshot?.models as Prisma.InputJsonValue | undefined,
        aiInputTokens: input.aiUsageSnapshot?.inputTokens,
        aiOutputTokens: input.aiUsageSnapshot?.outputTokens,
        aiTotalTokens: input.aiUsageSnapshot?.totalTokens,
        aiCostUsd: input.aiUsageSnapshot?.costUsd ?? undefined,
        aiUsageJson: input.aiUsageSnapshot as Prisma.InputJsonValue | undefined,
      },
    });
  } catch (error) {
    if (
      input.mode === "DAILY" &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new DailyGameAlreadyPlayedError();
    }

    throw error;
  }
};

export const appendGameEvent = async (input: AppendGameEventInput): Promise<GameEvent> => {
  return db.gameEvent.create({
    data: {
      sessionId: input.sessionId,
      eventType: input.eventType,
      payloadJson: input.payloadJson,
      eventAt: input.eventAt ?? new Date(),
    },
  });
};

const TERMINAL_SESSION_STATUSES: SessionStatus[] = [SessionStatus.FINISHED, SessionStatus.GAVE_UP];
const STREAK_QUERY_BATCH_SIZE = 32;

type PersistedSessionWithDailyDate = GameSession & {
  dailyGame: {
    dailyDate: Date;
  } | null;
};

const addUtcDays = (value: Date, days: number): Date => {
  const normalized = toUtcDateOnly(value);
  return new Date(normalized.getTime() + (days * DAY_MS));
};

const buildUserStatsIncrementData = (params: {
  gameType: GameType;
  mode: GameMode;
  medal: ReturnType<typeof getMedalFromScoreJson>;
}): Prisma.UserStatsUpdateInput => {
  const data: Prisma.UserStatsUpdateInput = {};

  if (params.gameType === GameType.CROSSWORD) {
    if (params.mode === GameMode.DAILY) {
      data.crosswordDailyCount = { increment: 1 };
    } else if (params.mode === GameMode.THEMED) {
      data.crosswordThemedCount = { increment: 1 };
    }
  } else if (params.gameType === GameType.MINI_CROSSWORD) {
    if (params.mode === GameMode.DAILY) {
      data.miniCrosswordDailyCount = { increment: 1 };
    }
  } else if (params.mode === GameMode.DAILY) {
    data.triviaDailyCount = { increment: 1 };
  } else if (params.mode === GameMode.THEMED) {
    data.triviaThemedCount = { increment: 1 };
  }

  if (params.medal === "star") {
    data.medalStar = { increment: 1 };
  } else if (params.medal === "gold") {
    data.medalGold = { increment: 1 };
  } else if (params.medal === "silver") {
    data.medalSilver = { increment: 1 };
  } else if (params.medal === "bronze") {
    data.medalBronze = { increment: 1 };
  }

  return data;
};

const findAdjacentCompletedDailyRunLength = async (params: {
  tx: Prisma.TransactionClient;
  userId: string;
  dailyDate: Date;
  direction: "prev" | "next";
}): Promise<number> => {
  const offset = params.direction === "prev" ? -1 : 1;
  let cursorDate = toUtcDateOnly(params.dailyDate);
  let expectedDate = addUtcDays(cursorDate, offset);
  let runLength = 0;

  while (true) {
    const batch = await params.tx.dailyGame.findMany({
      where: {
        dailyDate: params.direction === "prev"
          ? { lt: cursorDate }
          : { gt: cursorDate },
        gameSessions: {
          some: {
            userId: params.userId,
            mode: GameMode.DAILY,
            status: {
              in: TERMINAL_SESSION_STATUSES,
            },
          },
        },
      },
      select: {
        dailyDate: true,
      },
      distinct: ["dailyDate"],
      orderBy: {
        dailyDate: params.direction === "prev" ? "desc" : "asc",
      },
      take: STREAK_QUERY_BATCH_SIZE,
    });

    if (!batch.length) {
      return runLength;
    }

    for (const row of batch) {
      const rowDate = toUtcDateOnly(row.dailyDate);
      if (rowDate.getTime() !== expectedDate.getTime()) {
        return runLength;
      }

      runLength += 1;
      cursorDate = rowDate;
      expectedDate = addUtcDays(expectedDate, offset);
    }
  }
};

const computeDailyStreakUpdate = async (params: {
  tx: Prisma.TransactionClient;
  userId: string;
  sessionId: string;
  dailyDate: Date;
  existingStats: UserStats;
}): Promise<Pick<Prisma.UserStatsUpdateInput, "streakBest" | "streakCurrent">> => {
  const normalizedDailyDate = toUtcDateOnly(params.dailyDate);
  const duplicateDateSession = await params.tx.gameSession.findFirst({
    where: {
      userId: params.userId,
      id: {
        not: params.sessionId,
      },
      mode: GameMode.DAILY,
      status: {
        in: TERMINAL_SESSION_STATUSES,
      },
      dailyGame: {
        is: {
          dailyDate: normalizedDailyDate,
        },
      },
    },
    select: {
      id: true,
    },
  });

  if (duplicateDateSession) {
    return {};
  }

  const [prevRunLength, nextRunLength, latestCompletedDaily] = await Promise.all([
    findAdjacentCompletedDailyRunLength({
      tx: params.tx,
      userId: params.userId,
      dailyDate: normalizedDailyDate,
      direction: "prev",
    }),
    findAdjacentCompletedDailyRunLength({
      tx: params.tx,
      userId: params.userId,
      dailyDate: normalizedDailyDate,
      direction: "next",
    }),
    params.tx.dailyGame.findFirst({
      where: {
        gameSessions: {
          some: {
            userId: params.userId,
            mode: GameMode.DAILY,
            status: {
              in: TERMINAL_SESSION_STATUSES,
            },
          },
        },
      },
      select: {
        dailyDate: true,
      },
      distinct: ["dailyDate"],
      orderBy: {
        dailyDate: "desc",
      },
    }),
  ]);

  const nextBest = Math.max(params.existingStats.streakBest, prevRunLength + 1 + nextRunLength);
  const latestCompletedDailyDate = latestCompletedDaily
    ? toUtcDateOnly(latestCompletedDaily.dailyDate)
    : null;
  const todayDate = toUtcDateOnly(new Date());

  if (!latestCompletedDailyDate) {
    return {
      streakBest: nextBest,
      streakCurrent: 0,
    };
  }

  if (latestCompletedDailyDate.getTime() > todayDate.getTime()) {
    return {
      streakBest: nextBest,
      streakCurrent: 0,
    };
  }

  const mergedRunEndDate = addUtcDays(normalizedDailyDate, nextRunLength);
  if (mergedRunEndDate.getTime() === latestCompletedDailyDate.getTime()) {
    const mergedRunLength = prevRunLength + 1 + nextRunLength;
    const mergedRunStartDate = addUtcDays(mergedRunEndDate, -(mergedRunLength - 1));
    const mergedRunDayKeys = Array.from({ length: mergedRunLength }, (_, index) =>
      toUtcDayKey(addUtcDays(mergedRunStartDate, index))
    );
    const candidateCurrent = getCurrentStreak(
      mergedRunDayKeys,
      todayDate,
    );

    return {
      streakBest: nextBest,
      streakCurrent: candidateCurrent,
    };
  }

  return {
    streakBest: nextBest,
  };
};

const applyIncrementalUserStatsUpdate = async (params: {
  tx: Prisma.TransactionClient;
  existingStats: UserStats;
  session: PersistedSessionWithDailyDate;
  scoreJson: Prisma.JsonValue;
}): Promise<UserStats> => {
  const medal = getMedalFromScoreJson(params.scoreJson);
  const incrementalData = buildUserStatsIncrementData({
    gameType: params.session.gameType,
    mode: params.session.mode,
    medal,
  });

  const streakData = params.session.mode === GameMode.DAILY && params.session.dailyGame?.dailyDate
    ? await computeDailyStreakUpdate({
        tx: params.tx,
        userId: params.session.userId,
        sessionId: params.session.id,
        dailyDate: params.session.dailyGame.dailyDate,
        existingStats: params.existingStats,
      })
    : {};

  return params.tx.userStats.update({
    where: {
      userId: params.session.userId,
    },
    data: {
      ...incrementalData,
      ...streakData,
    },
  });
};

export const finishGameSessionAndUpdateStats = async (
  input: FinishGameSessionInput
): Promise<{ session: GameSession; userStats: UserStats }> => {
  return db.$transaction(async (tx) => {
    const session = await tx.gameSession.findUnique({
      where: {
        id: input.sessionId,
      },
      include: {
        dailyGame: {
          select: {
            dailyDate: true,
          },
        },
      },
    });

    if (!session) {
      throw new Error("Game session not found");
    }

    const existingUserStats = await tx.userStats.upsert({
      where: {
        userId: session.userId,
      },
      create: {
        userId: session.userId,
      },
      update: {},
    });

    let persistedSession: GameSession = session;
    let userStats = existingUserStats;

    if (session.status === SessionStatus.ACTIVE) {
      const endedAt = input.endedAt ?? new Date();
      const durationSec = Math.max(0, Math.floor((endedAt.getTime() - session.startedAt.getTime()) / 1000));

      persistedSession = await tx.gameSession.update({
        where: {
          id: session.id,
        },
        data: {
          status: input.status,
          endedAt,
          durationSec,
          scoreJson: input.scoreJson,
          powerUpsUsedCount: Math.max(0, input.powerUpsUsedCount ?? session.powerUpsUsedCount),
        },
      });

      const events = (input.events ?? []).slice(0, 500);
      if (events.length > 0) {
        await tx.gameEvent.createMany({
          data: events.map((event) => ({
            sessionId: session.id,
            eventType: event.eventType,
            payloadJson: event.payloadJson,
            eventAt: event.eventAt ?? endedAt,
          })),
        });
      }
      userStats = await applyIncrementalUserStatsUpdate({
        tx,
        existingStats: existingUserStats,
        session,
        scoreJson: input.scoreJson as Prisma.JsonValue,
      });
    }

    return {
      session: persistedSession,
      userStats,
    };
  });
};

export const getGameSessionWithDerivedExpiration = async (
  sessionId: string,
  now = new Date()
): Promise<SessionWithDerivedExpiration | null> => {
  const session = await db.gameSession.findUnique({
    where: {
      id: sessionId,
    },
  });

  if (!session) {
    return null;
  }

  return {
    ...session,
    isExpired: isSessionExpired({
      status: session.status,
      expiresAt: session.expiresAt,
      now,
    }),
  };
};

export const getPersistedGameSessionMetadata = async (sessionId: string) => {
  return db.gameSession.findUnique({
    where: {
      id: sessionId,
    },
    select: {
      id: true,
      userId: true,
      gameType: true,
      mode: true,
      locale: true,
      topic: true,
      status: true,
      startedAt: true,
      endedAt: true,
      durationSec: true,
      scoreJson: true,
      powerUpsUsedCount: true,
      contentMetadataJson: true,
    },
  });
};

export const createOrGetPublicGame = async (
  input: CreatePublicGameInput
): Promise<PublicGame> => {
  return db.publicGame.upsert({
    where: {
      sourceSessionId: input.sourceSessionId,
    },
    create: {
      ownerUserId: input.ownerUserId,
      sourceSessionId: input.sourceSessionId,
      gameType: input.gameType,
      locale: input.locale,
      topic: input.topic,
      difficulty: input.difficulty,
      payloadJson: input.payloadJson,
      metadataJson: input.metadataJson ?? {},
      isPublic: input.isPublic ?? true,
    },
    update: {
      gameType: input.gameType,
      locale: input.locale,
      topic: input.topic,
      difficulty: input.difficulty,
      payloadJson: input.payloadJson,
      metadataJson: input.metadataJson ?? {},
      ...(input.isPublic !== undefined ? {
        isPublic: input.isPublic,
      } : {}),
    },
  });
};

export const getPublicGameById = async (params: {
  id: string;
  gameType?: "TRIVIA" | "CROSSWORD";
  locale?: string;
}) => {
  const publicGame = await db.publicGame.findUnique({
    where: {
      id: params.id,
    },
    select: {
      id: true,
      ownerUserId: true,
      sourceSessionId: true,
      gameType: true,
      locale: true,
      topic: true,
      difficulty: true,
      payloadJson: true,
      metadataJson: true,
      isPublic: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!publicGame) {
    return null;
  }

  if (params.gameType && publicGame.gameType !== params.gameType) {
    return null;
  }

  if (params.locale && publicGame.locale !== params.locale) {
    return null;
  }

  return publicGame;
};

export const getPublicGameBySourceSessionId = async (params: {
  sourceSessionId: string;
  gameType?: "TRIVIA" | "CROSSWORD";
}) => {
  const publicGame = await db.publicGame.findUnique({
    where: {
      sourceSessionId: params.sourceSessionId,
    },
    select: {
      id: true,
      ownerUserId: true,
      sourceSessionId: true,
      gameType: true,
      locale: true,
      topic: true,
      difficulty: true,
      payloadJson: true,
      metadataJson: true,
      isPublic: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!publicGame) {
    return null;
  }

  if (params.gameType && publicGame.gameType !== params.gameType) {
    return null;
  }

  return publicGame;
};

export const getPublicGameAttemptByActor = async (params: {
  publicGameId: string;
  playerActorId: string;
}): Promise<PublicGameAttempt | null> => {
  return db.publicGameAttempt.findUnique({
    where: {
      publicGameId_playerActorId: {
        publicGameId: params.publicGameId,
        playerActorId: params.playerActorId,
      },
    },
  });
};

export const createPublicGameAttempt = async (
  input: CreatePublicGameAttemptInput
): Promise<PublicGameAttempt> => {
  return db.publicGameAttempt.create({
    data: {
      publicGameId: input.publicGameId,
      playerActorId: input.playerActorId,
      playerUserId: input.playerUserId ?? null,
      playerDisplayName: input.playerDisplayName,
      isGuest: input.isGuest,
      runtimeSessionId: input.runtimeSessionId,
      status: SessionStatus.ACTIVE,
      startedAt: input.startedAt ?? new Date(),
      scoreJson: input.scoreJson ?? {},
    },
  });
};

export const reservePublicGameAttempt = async (
  input: ReservePublicGameAttemptInput
): Promise<PublicGameAttempt> => {
  try {
    return await db.publicGameAttempt.create({
      data: {
        publicGameId: input.publicGameId,
        playerActorId: input.playerActorId,
        playerUserId: input.playerUserId ?? null,
        playerDisplayName: input.playerDisplayName,
        isGuest: input.isGuest,
        runtimeSessionId: null,
        status: SessionStatus.ACTIVE,
        startedAt: input.startedAt ?? new Date(),
        scoreJson: input.scoreJson ?? {},
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new PublicGameAttemptAlreadyExistsError();
    }

    throw error;
  }
};

export const attachRuntimeSessionToPublicGameAttempt = async (params: {
  attemptId: string;
  runtimeSessionId: string;
}): Promise<PublicGameAttempt | null> => {
  const attempt = await db.publicGameAttempt.findUnique({
    where: {
      id: params.attemptId,
    },
  });

  if (!attempt || attempt.status !== SessionStatus.ACTIVE || attempt.runtimeSessionId !== null) {
    return null;
  }

  return db.publicGameAttempt.update({
    where: {
      id: attempt.id,
    },
    data: {
      runtimeSessionId: params.runtimeSessionId,
    },
  });
};

export const releaseReservedPublicGameAttempt = async (attemptId: string): Promise<void> => {
  await db.publicGameAttempt.deleteMany({
    where: {
      id: attemptId,
      status: SessionStatus.ACTIVE,
      runtimeSessionId: null,
    },
  });
};

export const getPublicGameAttemptStatus = async (params: {
  publicGameId: string;
  playerActorId: string;
}): Promise<{
  status: PublicGameAttemptStatusValue;
  runtimeSessionId: string | null;
  scoreJson: Prisma.JsonValue | null;
}> => {
  const attempt = await getPublicGameAttemptByActor(params);

  if (!attempt) {
    return {
      status: "not_started",
      runtimeSessionId: null,
      scoreJson: null,
    };
  }

  return {
    status: attempt.status === SessionStatus.ACTIVE ? "in_progress" : "completed",
    runtimeSessionId: attempt.runtimeSessionId,
    scoreJson: attempt.scoreJson,
  };
};

export const updatePublicGameAttemptOutcome = async (params: {
  runtimeSessionId: string;
  status: Exclude<SessionStatus, "ACTIVE">;
  scoreJson: Prisma.InputJsonValue;
  powerUpsUsedCount: number;
  endedAt?: Date;
}): Promise<PublicGameAttempt | null> => {
  const attempt = await db.publicGameAttempt.findUnique({
    where: {
      runtimeSessionId: params.runtimeSessionId,
    },
  });

  if (!attempt) {
    return null;
  }

  if (attempt.status !== SessionStatus.ACTIVE) {
    return attempt;
  }

  const endedAt = params.endedAt ?? new Date();
  const durationSec = Math.max(0, Math.floor((endedAt.getTime() - attempt.startedAt.getTime()) / 1000));
  const resultBreakdown = toResultBreakdown(params.scoreJson as Prisma.JsonValue);
  const medal = toScoreMedal(params.scoreJson as Prisma.JsonValue);

  return db.publicGameAttempt.update({
    where: {
      id: attempt.id,
    },
    data: {
      status: params.status,
      scoreJson: params.scoreJson,
      endedAt,
      durationSec,
      medal,
      resultLabel: resultBreakdown.label,
      resultRatio: resultBreakdown.ratio,
      resultValue: resultBreakdown.value,
      resultTotal: resultBreakdown.total,
      powerUpsUsedCount: Math.max(0, params.powerUpsUsedCount),
    },
  });
};

export const restartPublicGameAttempt = async (params: {
  attemptId: string;
  runtimeSessionId: string;
  playerDisplayName: string;
  playerUserId?: string | null;
  isGuest: boolean;
  startedAt?: Date;
}): Promise<PublicGameAttempt | null> => {
  const attempt = await db.publicGameAttempt.findUnique({
    where: {
      id: params.attemptId,
    },
  });

  if (!attempt) {
    return null;
  }

  return db.publicGameAttempt.update({
    where: {
      id: attempt.id,
    },
    data: {
      runtimeSessionId: params.runtimeSessionId,
      playerDisplayName: params.playerDisplayName,
      playerUserId: params.playerUserId ?? null,
      isGuest: params.isGuest,
      status: SessionStatus.ACTIVE,
      startedAt: params.startedAt ?? new Date(),
      endedAt: null,
      durationSec: null,
      medal: null,
      resultLabel: null,
      resultRatio: null,
      resultValue: null,
      resultTotal: null,
      powerUpsUsedCount: 0,
      scoreJson: {},
    },
  });
};

export const upsertOwnerSeededPublicGameAttempt = async (
  input: UpsertOwnerSeededPublicGameAttemptInput
): Promise<PublicGameAttempt> => {
  const runtimeSessionId = `seed:${input.sourceSessionId}`;
  const resultBreakdown = toResultBreakdown(input.scoreJson as Prisma.JsonValue);
  const medal = toScoreMedal(input.scoreJson as Prisma.JsonValue);

  return db.publicGameAttempt.upsert({
    where: {
      publicGameId_playerActorId: {
        publicGameId: input.publicGameId,
        playerActorId: input.playerActorId,
      },
    },
    create: {
      publicGameId: input.publicGameId,
      playerActorId: input.playerActorId,
      playerUserId: input.playerUserId,
      playerDisplayName: input.playerDisplayName,
      isGuest: false,
      runtimeSessionId,
      status: input.status,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      durationSec: input.durationSec,
      medal,
      resultLabel: resultBreakdown.label,
      resultRatio: resultBreakdown.ratio,
      resultValue: resultBreakdown.value,
      resultTotal: resultBreakdown.total,
      powerUpsUsedCount: Math.max(0, input.powerUpsUsedCount),
      scoreJson: input.scoreJson,
    },
    update: {
      playerUserId: input.playerUserId,
      playerDisplayName: input.playerDisplayName,
      isGuest: false,
      runtimeSessionId,
      status: input.status,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      durationSec: input.durationSec,
      medal,
      resultLabel: resultBreakdown.label,
      resultRatio: resultBreakdown.ratio,
      resultValue: resultBreakdown.value,
      resultTotal: resultBreakdown.total,
      powerUpsUsedCount: Math.max(0, input.powerUpsUsedCount),
      scoreJson: input.scoreJson,
    },
  });
};

export const listPublicGameLeaderboard = async (
  publicGameId: string
): Promise<PublicGameLeaderboardEntry[]> => {
  const attempts = await db.publicGameAttempt.findMany({
    where: {
      publicGameId,
      status: {
        in: [SessionStatus.FINISHED, SessionStatus.GAVE_UP],
      },
    },
    select: {
      id: true,
      playerDisplayName: true,
      isGuest: true,
      medal: true,
      resultLabel: true,
      resultRatio: true,
      resultValue: true,
      powerUpsUsedCount: true,
      durationSec: true,
      status: true,
      endedAt: true,
    },
  });

  return attempts
    .sort((attemptA, attemptB) => {
      const medalDelta = (PUBLIC_MEDAL_RANK[attemptB.medal ?? ""] ?? 0) - (PUBLIC_MEDAL_RANK[attemptA.medal ?? ""] ?? 0);
      if (medalDelta !== 0) {
        return medalDelta;
      }

      const ratioDelta = (attemptB.resultRatio ?? -1) - (attemptA.resultRatio ?? -1);
      if (ratioDelta !== 0) {
        return ratioDelta;
      }

      const valueDelta = (attemptB.resultValue ?? -1) - (attemptA.resultValue ?? -1);
      if (valueDelta !== 0) {
        return valueDelta;
      }

      const powerUpDelta = attemptA.powerUpsUsedCount - attemptB.powerUpsUsedCount;
      if (powerUpDelta !== 0) {
        return powerUpDelta;
      }

      const durationDelta = (attemptA.durationSec ?? Number.MAX_SAFE_INTEGER) - (attemptB.durationSec ?? Number.MAX_SAFE_INTEGER);
      if (durationDelta !== 0) {
        return durationDelta;
      }

      return (attemptA.endedAt?.getTime() ?? Number.MAX_SAFE_INTEGER) - (attemptB.endedAt?.getTime() ?? Number.MAX_SAFE_INTEGER);
    })
    .map((attempt) => ({
      id: attempt.id,
      playerDisplayName: attempt.playerDisplayName,
      isGuest: attempt.isGuest,
      medal: attempt.medal,
      resultLabel: attempt.resultLabel,
      powerUpsUsedCount: attempt.powerUpsUsedCount,
      durationSec: attempt.durationSec,
      status: attempt.status as Exclude<SessionStatus, "ACTIVE">,
      endedAt: attempt.endedAt,
    }));
};

export const hasUserPlayedDailyGame = async (params: {
  userId: string;
  dailyGameId: string;
}): Promise<boolean> => {
  const completedSession = await db.gameSession.findFirst({
    where: {
      userId: params.userId,
      dailyGameId: params.dailyGameId,
      status: {
        in: [SessionStatus.FINISHED, SessionStatus.GAVE_UP],
      },
    },
    select: {
      id: true,
    },
  });

  if (completedSession) {
    return true;
  }

  const activeSession = await db.gameSession.findFirst({
    where: {
      userId: params.userId,
      dailyGameId: params.dailyGameId,
      status: SessionStatus.ACTIVE,
    },
    select: {
      id: true,
      gameType: true,
      scoreJson: true,
      powerUpsUsedCount: true,
    },
  });

  if (!activeSession) {
    return false;
  }

  const hasProgress = await hasActiveGameSessionProgress({
    sessionId: activeSession.id,
    gameType: activeSession.gameType,
  });

  if (!hasProgress) {
    // Idempotent cleanup: another request may have deleted it already.
    await db.gameSession.deleteMany({
      where: {
        id: activeSession.id,
      },
    });
    return false;
  }

  // Daily sessions with real progress are one-shot: leaving the run forfeits it.
  await finishGameSessionAndUpdateStats({
    sessionId: activeSession.id,
    status: SessionStatus.GAVE_UP,
    scoreJson: activeSession.scoreJson ?? {},
    powerUpsUsedCount: Math.max(0, activeSession.powerUpsUsedCount),
  });

  return true;
};

export const hasUserPlayedDailyGameReadOnly = async (params: {
  userId: string;
  dailyGameId: string;
}): Promise<boolean> => {
  const completedSession = await db.gameSession.findFirst({
    where: {
      userId: params.userId,
      dailyGameId: params.dailyGameId,
      status: {
        in: [SessionStatus.FINISHED, SessionStatus.GAVE_UP],
      },
    },
    select: {
      id: true,
    },
  });

  if (completedSession) {
    return true;
  }

  const activeSession = await db.gameSession.findFirst({
    where: {
      userId: params.userId,
      dailyGameId: params.dailyGameId,
      status: SessionStatus.ACTIVE,
    },
    select: {
      id: true,
      gameType: true,
    },
  });

  if (!activeSession) {
    return false;
  }

  return hasActiveGameSessionProgress({
    sessionId: activeSession.id,
    gameType: activeSession.gameType,
  });
};

export const getOrCreateUserStats = async (userId: string): Promise<UserStats> => {
  const existing = await db.userStats.findUnique({
    where: { userId },
  });

  if (existing) {
    return existing;
  }

  return db.userStats.create({
    data: {
      userId,
    },
  });
};
