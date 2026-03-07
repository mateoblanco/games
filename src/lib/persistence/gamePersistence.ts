import "server-only";

import {
  DailyStatus,
  EventType,
  GameMode,
  Prisma,
  SessionStatus,
  type GameEvent,
  type GameSession,
  type User,
  type UserStats,
} from "@prisma/client";
import { db } from "@/lib/db";
import { computeUserStatsFromSessions, isSessionExpired } from "@/lib/persistence/userStats";

export const DEFAULT_SESSION_EXPIRES_IN_SECONDS = 60 * 60 * 24;

export type UpsertUserFromClerkInput = {
  clerkUserId: string;
  email?: string | null;
  name?: string | null;
  preferredLocale?: string | null;
  timezone?: string | null;
};

export type CreateDailyGameIfMissingInput = {
  gameType: "TRIVIA" | "CROSSWORD";
  locale: string;
  dailyDate: Date;
  payloadJson: Prisma.InputJsonValue;
  metadataJson?: Prisma.InputJsonValue;
  status?: DailyStatus;
};

export type CreateGameSessionInput = {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  mode: GameMode;
  locale: string;
  dailyGameId?: string | null;
  topic?: string | null;
  startedAt?: Date;
  expiresInSeconds?: number;
  scoreJson?: Prisma.InputJsonValue;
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
};

export type SessionWithDerivedExpiration = GameSession & {
  isExpired: boolean;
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

const assertDailySessionShape = (input: CreateGameSessionInput): void => {
  if (input.mode === "DAILY" && !input.dailyGameId) {
    throw new Error("DAILY sessions require a dailyGameId");
  }

  if (input.mode === "THEMED" && input.dailyGameId) {
    throw new Error("THEMED sessions must not include dailyGameId");
  }
};

export const upsertUserFromClerk = async (input: UpsertUserFromClerkInput): Promise<User> => {
  return db.user.upsert({
    where: {
      clerkUserId: input.clerkUserId,
    },
    create: {
      clerkUserId: input.clerkUserId,
      email: input.email ?? null,
      name: input.name ?? null,
      preferredLocale: input.preferredLocale ?? null,
      timezone: input.timezone ?? null,
    },
    update: {
      email: input.email ?? null,
      name: input.name ?? null,
      preferredLocale: input.preferredLocale ?? null,
      timezone: input.timezone ?? null,
    },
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

export const createGameSession = async (input: CreateGameSessionInput): Promise<GameSession> => {
  assertDailySessionShape(input);

  const startedAt = input.startedAt ?? new Date();
  const expiresInSeconds = input.expiresInSeconds ?? DEFAULT_SESSION_EXPIRES_IN_SECONDS;
  const expiresAt = new Date(startedAt.getTime() + expiresInSeconds * 1000);

  try {
    return await db.gameSession.create({
      data: {
        userId: input.userId,
        gameType: input.gameType,
        mode: input.mode,
        locale: input.locale,
        dailyGameId: input.dailyGameId ?? null,
        topic: input.topic ?? null,
        status: SessionStatus.ACTIVE,
        scoreJson: input.scoreJson ?? {},
        startedAt,
        expiresAt,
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

export const hasUserPlayedDailyGame = async (params: {
  userId: string;
  dailyGameId: string;
}): Promise<boolean> => {
  const existing = await db.gameSession.findFirst({
    where: {
      userId: params.userId,
      dailyGameId: params.dailyGameId,
    },
    select: {
      id: true,
    },
  });

  return Boolean(existing);
};
