import "server-only";
import z from "zod";

import {
  DailyStatus,
  EventType,
  GameMode,
  PlanTier,
  Prisma,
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
import { computeUserStatsFromSessions, isSessionExpired } from "@/server/persistence/userStats";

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

export class DailyGameAlreadyPlayedError extends Error {
  constructor() {
    super("Daily game already played by this user");
    this.name = "DailyGameAlreadyPlayedError";
  }
}

const toUtcDateOnly = (value: Date): Date => {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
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

const getCompletedSessionsForStats = async (tx: Prisma.TransactionClient, userId: string) => {
  return tx.gameSession.findMany({
    where: {
      userId,
      status: {
        in: [SessionStatus.FINISHED, SessionStatus.GAVE_UP],
      },
      endedAt: {
        not: null,
      },
    },
    select: {
      gameType: true,
      mode: true,
      scoreJson: true,
      dailyGame: {
        select: {
          dailyDate: true,
        },
      },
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
    });

    if (!session) {
      throw new Error("Game session not found");
    }

    let persistedSession = session;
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
    }

    const completedSessions = await getCompletedSessionsForStats(tx, session.userId);
    const computedStats = computeUserStatsFromSessions(completedSessions);

    const userStats = await tx.userStats.upsert({
      where: { userId: session.userId },
      create: {
        userId: session.userId,
        ...computedStats,
      },
      update: computedStats,
    });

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
      locale: true,
      topic: true,
      contentMetadataJson: true,
    },
  });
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
