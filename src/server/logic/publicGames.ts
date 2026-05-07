import { Prisma } from "@prisma/client";
import z from "zod";
import { CrosswordSessionRepository, SharedGameRepository, TriviaSessionRepository } from "@/server/dataRepository";
import { isGuestActorId } from "@/server/auth/guest";
import { ConflictDomainError, NotFoundDomainError, SessionNotOwnedDomainError } from "@/server/domain/errors";
import { buildCrosswordScoreSnapshot } from "@/server/game-sessions/crossword-session/scoring";
import { buildTriviaScoreSnapshot } from "@/server/game-sessions/trivia-session/scoring";
import { Difficulty } from "@/server/logic/types";
import { dailyCrosswordPayloadSchema, toPowerUpsState, toSessionAnnotations } from "@/server/logic/crossword/utils";
import { TriviaQuestionsSchema } from "@/server/logic/trivia/types";
import { toTriviaSnapshot } from "@/server/logic/trivia/utils";
import {
  DEFAULT_PUBLIC_CROSSWORD_CONFIG,
  DEFAULT_PUBLIC_TRIVIA_CONFIG,
  extractPublicSessionConfigCandidate,
  parseCrosswordPublicConfig,
  parseTriviaPublicConfig,
  serializeCrosswordPublicConfig,
  serializeTriviaPublicConfig,
  type PublicCrosswordConfig,
  type PublicTriviaConfig,
} from "@/server/logic/publicGameConfig";

const difficultySchema = z.nativeEnum(Difficulty);
const publicMedalSchema = z.enum(["star", "gold", "silver", "bronze"]);
const PUBLIC_ATTEMPT_RESERVATION_STALE_MS = 15_000;
type PersistedSessionMetadata = NonNullable<Awaited<ReturnType<typeof SharedGameRepository.findPersistedSessionMetadata>>>;

const readDifficultyFromMetadata = (value: unknown): Difficulty | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const parsed = difficultySchema.safeParse((value as Record<string, unknown>).difficulty);
  return parsed.success ? parsed.data : null;
};

const toTriviaPowerUpsState = (
  config: PublicTriviaConfig
): TriviaSessionRepository.TriviaSessionPowerUpsState => {
  const bomb = config.powerUps.find((powerUp) => powerUp.type === "bomb") ?? DEFAULT_PUBLIC_TRIVIA_CONFIG.powerUps[0];
  const repeat = config.powerUps.find((powerUp) => powerUp.type === "repeat") ?? DEFAULT_PUBLIC_TRIVIA_CONFIG.powerUps[1];
  const skip = config.powerUps.find((powerUp) => powerUp.type === "skip") ?? DEFAULT_PUBLIC_TRIVIA_CONFIG.powerUps[2];

  return {
    bomb: {
      enabled: bomb.active,
      remaining: bomb.uses,
    },
    repeat: {
      enabled: repeat.active,
      remaining: repeat.uses,
    },
    skip: {
      enabled: skip.active,
      remaining: skip.uses,
    },
  };
};

const toCrosswordPowerUpsState = (
  config: PublicCrosswordConfig
): CrosswordSessionRepository.CrosswordPowerUpsState => {
  const letter = config.powerUps.find((powerUp) => powerUp.type === "letter") ?? DEFAULT_PUBLIC_CROSSWORD_CONFIG.powerUps[0];
  const word = config.powerUps.find((powerUp) => powerUp.type === "word") ?? DEFAULT_PUBLIC_CROSSWORD_CONFIG.powerUps[1];

  return {
    letter: {
      enabled: letter.active,
      remaining: letter.uses,
    },
    word: {
      enabled: word.active,
      remaining: word.uses,
    },
  };
};

const toTriviaPayloadFromSession = (session: TriviaSessionRepository.TriviaSession) => ({
  questions: session.questions.map((question) => ({
    id: question.id,
    category: question.category,
    question: question.question,
    answers: question.answers.map((answer) => ({
      id: answer.id,
      answer: answer.answer,
      isCorrect: answer.id === question.correctAnswerId,
    })),
  })),
});

const toCrosswordPayloadFromSession = (session: CrosswordSessionRepository.CrosswordSession) => ({
  grid: session.gridSolution,
  annotations: session.annotations.map((annotation) => ({
    index: annotation.index,
    vertical: annotation.vertical,
    word: annotation.answer,
    start: annotation.start,
    ...(annotation.clue ? { clue: annotation.clue } : {}),
  })),
  puzzleDensity: null,
});

const toPublicPath = (params: {
  locale: string;
  gameType: "TRIVIA" | "CROSSWORD";
  id: string;
}): string => {
  const segment = params.gameType === "TRIVIA" ? "trivia" : "crossword";
  return `/${params.locale}/${segment}/shared/${params.id}`;
};

const toPublicLinkResponse = (params: {
  id: string;
  locale: string;
  gameType: "TRIVIA" | "CROSSWORD";
  isPublic: boolean;
}) => ({
  id: params.id,
  path: toPublicPath(params),
  isPublic: params.isPublic,
});

const resolveOwnedShareableSession = async (params: {
  clerkUserId: string;
  sessionId: string;
  gameType: "TRIVIA" | "CROSSWORD";
}) => {
  const persistentUser = await SharedGameRepository.upsertUser({
    clerkUserId: params.clerkUserId,
  });

  const persistedSession = await SharedGameRepository.findPersistedSessionMetadata(params.sessionId);
  if (!persistedSession || persistedSession.gameType !== params.gameType) {
    throw new NotFoundDomainError("Game session not found");
  }

  if (persistedSession.userId !== persistentUser.id) {
    throw new SessionNotOwnedDomainError("This game session does not belong to the current user");
  }

  return {
    persistentUser,
    persistedSession,
  };
};

const resolveAuthenticatedPlayer = async (params: {
  clerkUserId: string;
  locale: string;
  playerDisplayName?: string;
}) => {
  const persistentUser = await SharedGameRepository.upsertUser({
    clerkUserId: params.clerkUserId,
    preferredLocale: params.locale,
  });

  const normalizedName = params.playerDisplayName?.trim() || persistentUser.name?.trim() || "Player";

  return {
    persistentUser,
    playerDisplayName: normalizedName,
  };
};

const resolveGuestPlayerName = (playerDisplayName?: string): string => {
  const normalizedName = playerDisplayName?.trim();
  if (!normalizedName) {
    throw new ConflictDomainError("Guest players must provide a display name");
  }

  return normalizedName;
};

const getShareableCompletedSessionContext = (persistedSession: PersistedSessionMetadata) => {
  if (persistedSession.gameType !== "TRIVIA" && persistedSession.gameType !== "CROSSWORD") {
    throw new ConflictDomainError("Only crossword and trivia games can be public");
  }

  if (persistedSession.mode !== "THEMED") {
    throw new ConflictDomainError("Only themed games can be public");
  }

  if (!persistedSession.topic) {
    throw new ConflictDomainError("Only themed games can be public");
  }

  if (persistedSession.status !== "FINISHED" && persistedSession.status !== "GAVE_UP") {
    throw new ConflictDomainError("Only completed games can be public");
  }

  const difficulty = readDifficultyFromMetadata(persistedSession.contentMetadataJson);
  if (!difficulty) {
    throw new ConflictDomainError("Game difficulty metadata is missing");
  }

  return {
    gameType: persistedSession.gameType,
    difficulty,
  } as const;
};

const buildCanonicalPublicMetadataJson = (params: {
  persistedSession: PersistedSessionMetadata;
}) => {
  const metadataJson = {
    sharedAt: new Date().toISOString(),
    sourceSessionId: params.persistedSession.id,
    ...((params.persistedSession.contentMetadataJson as Prisma.JsonObject | null) ?? {}),
  };

  if (params.persistedSession.gameType === "TRIVIA") {
    const config = parseTriviaPublicConfig({
      primaryValue: params.persistedSession.contentMetadataJson,
      fallbackValue: metadataJson,
    });

    return {
      ...metadataJson,
      sessionConfig: serializeTriviaPublicConfig({
        timer: config.timer,
        powerUps: toTriviaPowerUpsState(config),
      }),
    };
  }

  const config = parseCrosswordPublicConfig({
    primaryValue: params.persistedSession.contentMetadataJson,
    fallbackValue: metadataJson,
  });

  return {
    ...metadataJson,
    sessionConfig: serializeCrosswordPublicConfig({
      timer: config.timer,
      checkMode: config.checkMode,
      powerUps: toCrosswordPowerUpsState(config),
    }),
  };
};

const getPublicTriviaConfigFromPersistedSession = async (params: {
  sourceSessionId: string;
  fallbackMetadataJson: unknown;
}) => {
  if (extractPublicSessionConfigCandidate(params.fallbackMetadataJson)) {
    return parseTriviaPublicConfig({
      primaryValue: params.fallbackMetadataJson,
    });
  }

  const persistedSession = await SharedGameRepository.findPersistedSessionMetadata(params.sourceSessionId);
  if (!persistedSession || persistedSession.gameType !== "TRIVIA") {
    return parseTriviaPublicConfig({
      primaryValue: params.fallbackMetadataJson,
    });
  }

  return parseTriviaPublicConfig({
    primaryValue: persistedSession.contentMetadataJson,
    fallbackValue: params.fallbackMetadataJson,
  });
};

const getPublicCrosswordConfigFromPersistedSession = async (params: {
  sourceSessionId: string;
  fallbackMetadataJson: unknown;
}) => {
  if (extractPublicSessionConfigCandidate(params.fallbackMetadataJson)) {
    return parseCrosswordPublicConfig({
      primaryValue: params.fallbackMetadataJson,
    });
  }

  const persistedSession = await SharedGameRepository.findPersistedSessionMetadata(params.sourceSessionId);
  if (!persistedSession || persistedSession.gameType !== "CROSSWORD") {
    return parseCrosswordPublicConfig({
      primaryValue: params.fallbackMetadataJson,
    });
  }

  return parseCrosswordPublicConfig({
    primaryValue: persistedSession.contentMetadataJson,
    fallbackValue: params.fallbackMetadataJson,
  });
};

const buildFallbackTriviaScoreSnapshot = (publicGamePayload: unknown) => {
  const parsedPayload = TriviaQuestionsSchema.safeParse(publicGamePayload);
  const totalQuestions = parsedPayload.success ? parsedPayload.data.questions.length : 0;

  return {
    correctAnswers: 0,
    totalQuestions,
    points: 0,
    result: `0/${totalQuestions}`,
    medal: null,
    powerUpsUsed: 0,
  } as const;
};

const buildFallbackCrosswordScoreSnapshot = (publicGamePayload: unknown) => {
  const parsedPayload = dailyCrosswordPayloadSchema.safeParse(publicGamePayload);
  const totalWords = parsedPayload.success ? parsedPayload.data.annotations.length : 0;

  return {
    correctWords: 0,
    totalWords,
    points: 0,
    result: `0/${totalWords}`,
    medal: null,
    powerUpsUsed: 0,
  } as const;
};

const normalizeActivePublicAttempt = async (params: {
  publicGame: NonNullable<Awaited<ReturnType<typeof SharedGameRepository.findPublicGameById>>>;
  attempt: NonNullable<Awaited<ReturnType<typeof SharedGameRepository.findPublicGameAttemptByActor>>>;
}) => {
  if (params.attempt.status !== "ACTIVE" || !params.attempt.runtimeSessionId) {
    return params.attempt;
  }

  if (params.publicGame.gameType === "TRIVIA") {
    const session = await TriviaSessionRepository.getSession(params.attempt.runtimeSessionId);
    const normalizedSession = session ? {
      ...session,
      status: "gave_up" as const,
      questions: session.questions.map((question) => ({
        ...question,
        revealedCorrectAnswerId: question.correctAnswerId,
      })),
    } : null;

    if (normalizedSession) {
      await TriviaSessionRepository.saveSession(params.attempt.runtimeSessionId, normalizedSession);
    }

    return await SharedGameRepository.persistPublicGameAttemptOutcome({
      runtimeSessionId: params.attempt.runtimeSessionId,
      status: "GAVE_UP",
      scoreJson: normalizedSession
        ? buildTriviaScoreSnapshot(normalizedSession)
        : buildFallbackTriviaScoreSnapshot(params.publicGame.payloadJson),
      powerUpsUsedCount: normalizedSession?.powerUpsUsedCount ?? params.attempt.powerUpsUsedCount,
    }) ?? params.attempt;
  }

  const session = await CrosswordSessionRepository.getSession(params.attempt.runtimeSessionId);
  const scoreSnapshot = session
    ? buildCrosswordScoreSnapshot({
        ...session,
        status: "gave_up",
      })
    : buildFallbackCrosswordScoreSnapshot(params.publicGame.payloadJson);

  const normalizedSession = session ? {
    ...session,
    status: "gave_up" as const,
    solvedWordKeys: [],
    lockedCellKeys: [],
    powerUpLetterCells: [],
    powerUpWordIndexes: [],
  } : null;

  if (normalizedSession) {
    await CrosswordSessionRepository.saveSession(params.attempt.runtimeSessionId, normalizedSession);
  }

  return await SharedGameRepository.persistPublicGameAttemptOutcome({
    runtimeSessionId: params.attempt.runtimeSessionId,
    status: "GAVE_UP",
    scoreJson: scoreSnapshot,
    powerUpsUsedCount: session?.powerUpsUsedCount ?? params.attempt.powerUpsUsedCount,
  }) ?? params.attempt;
};

const ensurePublicGameForPersistedSession = async (params: {
  persistedSession: PersistedSessionMetadata;
  ownerUserId: string;
  clerkUserId?: string;
  isPublic?: boolean;
}) => {
  const sessionContext = getShareableCompletedSessionContext(params.persistedSession);
  const completedStatus = params.persistedSession.status === "FINISHED" ? "FINISHED" : "GAVE_UP";
  const metadataJson = buildCanonicalPublicMetadataJson({
    persistedSession: params.persistedSession,
  });

  const owner = await SharedGameRepository.findUserById(params.ownerUserId);
  if (!owner?.clerkUserId) {
    throw new NotFoundDomainError("Public game owner not found");
  }

  const seedOwnerAttempt = async (publicGameId: string) => {
    await SharedGameRepository.upsertOwnerSeededSharedPublicGameAttempt({
      publicGameId,
      sourceSessionId: params.persistedSession.id,
      playerActorId: owner.clerkUserId,
      playerUserId: owner.id,
      playerDisplayName: owner.name?.trim() || "Player",
      status: completedStatus,
      scoreJson: (params.persistedSession.scoreJson as Prisma.InputJsonValue | null) ?? {},
      powerUpsUsedCount: Math.max(0, params.persistedSession.powerUpsUsedCount ?? 0),
      durationSec: params.persistedSession.durationSec ?? null,
      startedAt: params.persistedSession.startedAt,
      endedAt: params.persistedSession.endedAt ?? null,
    });
  };

  if (sessionContext.gameType === "CROSSWORD") {
    const session = await CrosswordSessionRepository.getSession(params.persistedSession.id);
    if (!session || (params.clerkUserId && !CrosswordSessionRepository.isOwnedByUser(session, params.clerkUserId))) {
      throw new NotFoundDomainError("Crossword session not found");
    }

    const publicGame = await SharedGameRepository.createSharedPublicGame({
      ownerUserId: params.ownerUserId,
      sourceSessionId: params.persistedSession.id,
      gameType: "CROSSWORD",
      locale: params.persistedSession.locale,
      topic: params.persistedSession.topic!,
      difficulty: sessionContext.difficulty,
      payloadJson: toCrosswordPayloadFromSession(session) as Prisma.InputJsonValue,
      metadataJson,
      isPublic: params.isPublic,
    });

    await seedOwnerAttempt(publicGame.id);
    return publicGame;
  }

  const session = await TriviaSessionRepository.getSession(params.persistedSession.id);
  if (!session || (params.clerkUserId && !TriviaSessionRepository.isSessionOwnedByUser(session, params.clerkUserId))) {
    throw new NotFoundDomainError("Trivia session not found");
  }

  const publicGame = await SharedGameRepository.createSharedPublicGame({
    ownerUserId: params.ownerUserId,
    sourceSessionId: params.persistedSession.id,
    gameType: "TRIVIA",
    locale: params.persistedSession.locale,
    topic: params.persistedSession.topic!,
    difficulty: sessionContext.difficulty,
    payloadJson: toTriviaPayloadFromSession(session) as Prisma.InputJsonValue,
    metadataJson,
    isPublic: params.isPublic,
  });

  await seedOwnerAttempt(publicGame.id);
  return publicGame;
};

const buildPublicGameResponse = async (params: {
  publicGame: NonNullable<Awaited<ReturnType<typeof SharedGameRepository.findPublicGameById>>>;
  actorId: string | null;
}) => {
  if (!params.publicGame.isPublic) {
    throw new NotFoundDomainError("Public game not found");
  }

  const parsedDifficulty = difficultySchema.safeParse(params.publicGame.difficulty);
  if (!parsedDifficulty.success) {
    throw new NotFoundDomainError("Public game not found");
  }

  const [owner, attemptStatus, leaderboard, config] = await Promise.all([
    SharedGameRepository.findUserById(params.publicGame.ownerUserId),
    resolveAttemptStatusForPublicGame({
      publicGame: params.publicGame,
      publicGameId: params.publicGame.id,
      gameType: params.publicGame.gameType as "TRIVIA" | "CROSSWORD",
      actorId: params.actorId,
    }),
    SharedGameRepository.findPublicGameLeaderboard(params.publicGame.id),
    params.publicGame.gameType === "TRIVIA"
      ? getPublicTriviaConfigFromPersistedSession({
          sourceSessionId: params.publicGame.sourceSessionId,
          fallbackMetadataJson: params.publicGame.metadataJson,
        })
      : getPublicCrosswordConfigFromPersistedSession({
          sourceSessionId: params.publicGame.sourceSessionId,
          fallbackMetadataJson: params.publicGame.metadataJson,
        }),
  ]);
  const ownerName = owner?.name?.trim() || "Someone";

  return {
    id: params.publicGame.id,
    gameType: params.publicGame.gameType as "TRIVIA" | "CROSSWORD",
    locale: params.publicGame.locale,
    topic: params.publicGame.topic,
    ownerName,
    difficulty: parsedDifficulty.data,
    config,
    canPlay: attemptStatus.status === "not_started",
    alreadyPlayed: attemptStatus.status === "completed",
    attemptStatus: attemptStatus.status,
    runtimeSessionId: attemptStatus.runtimeSessionId,
    currentAttemptId: attemptStatus.attempt?.id ?? null,
    leaderboard: leaderboard.map((entry) => {
      const parsedMedal = publicMedalSchema.safeParse(entry.medal);

      return {
        ...entry,
        medal: parsedMedal.success ? parsedMedal.data : null,
        endedAt: entry.endedAt ? entry.endedAt.toISOString() : null,
      };
    }),
  };
};

const resolveAttemptStatusForPublicGame = async (params: {
  publicGame?: NonNullable<Awaited<ReturnType<typeof SharedGameRepository.findPublicGameById>>>;
  publicGameId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  actorId: string | null;
}) => {
  if (!params.actorId) {
    return {
      status: "not_started" as const,
      runtimeSessionId: null,
      scoreJson: null,
      attempt: null,
    };
  }

  const attempt = await SharedGameRepository.findPublicGameAttemptByActor({
    publicGameId: params.publicGameId,
    playerActorId: params.actorId,
  });

  if (!attempt) {
    return {
      status: "not_started" as const,
      runtimeSessionId: null,
      scoreJson: null,
      attempt: null,
    };
  }

  if (attempt.status !== "ACTIVE") {
    return {
      status: "completed" as const,
      runtimeSessionId: null,
      scoreJson: attempt.scoreJson,
      attempt,
    };
  }

  if (!attempt.runtimeSessionId) {
    if (Date.now() - attempt.updatedAt.getTime() > PUBLIC_ATTEMPT_RESERVATION_STALE_MS) {
      await SharedGameRepository.releaseReservedSharedPublicGameAttempt(attempt.id);
      return {
        status: "not_started" as const,
        runtimeSessionId: null,
        scoreJson: null,
        attempt: null,
      };
    }

    return {
      status: "in_progress" as const,
      runtimeSessionId: null,
      scoreJson: attempt.scoreJson,
      attempt,
    };
  }

  const publicGame = params.publicGame ?? await SharedGameRepository.findPublicGameById({
    id: params.publicGameId,
    gameType: params.gameType,
  });
  if (!publicGame) {
    throw new NotFoundDomainError("Public game not found");
  }

  const sessionExists = params.gameType === "TRIVIA"
    ? Boolean(await TriviaSessionRepository.getSession(attempt.runtimeSessionId))
    : Boolean(await CrosswordSessionRepository.getSession(attempt.runtimeSessionId));

  if (sessionExists) {
    return {
      status: "in_progress" as const,
      runtimeSessionId: attempt.runtimeSessionId,
      scoreJson: attempt.scoreJson,
      attempt,
    };
  }

  const normalizedAttempt = await normalizeActivePublicAttempt({
    publicGame,
    attempt,
  });

  return {
    status: "completed" as const,
    runtimeSessionId: null,
    scoreJson: normalizedAttempt.scoreJson,
    attempt: normalizedAttempt,
  };
};

const cleanupPublicStartSession = async (params: {
  sessionId?: string | null;
  gameType: "TRIVIA" | "CROSSWORD";
}) => {
  if (!params.sessionId) {
    return;
  }

  if (params.gameType === "TRIVIA") {
    await TriviaSessionRepository.deleteSession(params.sessionId);
    return;
  }

  await CrosswordSessionRepository.deleteSession(params.sessionId);
};

export const PublicGamesLogic = {
  getPublicGameLinkForSession: async (params: {
    clerkUserId: string;
    sessionId: string;
    gameType: "TRIVIA" | "CROSSWORD";
  }) => {
    const { persistentUser, persistedSession } = await resolveOwnedShareableSession(params);

    const existingPublicGame = await SharedGameRepository.findPublicGameBySourceSessionId({
      sourceSessionId: params.sessionId,
      gameType: params.gameType,
    });
    if (existingPublicGame) {
      return toPublicLinkResponse({
        id: existingPublicGame.id,
        locale: existingPublicGame.locale,
        gameType: existingPublicGame.gameType as "TRIVIA" | "CROSSWORD",
        isPublic: existingPublicGame.isPublic,
      });
    }

    const publicGame = await ensurePublicGameForPersistedSession({
      persistedSession,
      ownerUserId: persistentUser.id,
      clerkUserId: params.clerkUserId,
      isPublic: false,
    });

    return toPublicLinkResponse({
      id: publicGame.id,
      locale: publicGame.locale,
      gameType: publicGame.gameType as "TRIVIA" | "CROSSWORD",
      isPublic: publicGame.isPublic,
    });
  },

  publishPublicGameForSession: async (params: {
    clerkUserId: string;
    sessionId: string;
    gameType: "TRIVIA" | "CROSSWORD";
  }) => {
    const { persistentUser, persistedSession } = await resolveOwnedShareableSession(params);

    const existingPublicGame = await SharedGameRepository.findPublicGameBySourceSessionId({
      sourceSessionId: params.sessionId,
      gameType: params.gameType,
    });
    if (existingPublicGame?.isPublic) {
      return toPublicLinkResponse({
        id: existingPublicGame.id,
        locale: existingPublicGame.locale,
        gameType: existingPublicGame.gameType as "TRIVIA" | "CROSSWORD",
        isPublic: true,
      });
    }

    const publicGame = await ensurePublicGameForPersistedSession({
      persistedSession,
      ownerUserId: persistentUser.id,
      clerkUserId: params.clerkUserId,
      isPublic: true,
    });

    return toPublicLinkResponse({
      id: publicGame.id,
      locale: publicGame.locale,
      gameType: publicGame.gameType as "TRIVIA" | "CROSSWORD",
      isPublic: publicGame.isPublic,
    });
  },

  ensurePublicGameForCompletedSession: async (params: {
    sessionId: string;
  }) => {
    const persistedSession = await SharedGameRepository.findPersistedSessionMetadata(params.sessionId);
    if (!persistedSession) {
      throw new NotFoundDomainError("Game session not found");
    }

    const publicGame = await ensurePublicGameForPersistedSession({
      persistedSession,
      ownerUserId: persistedSession.userId,
      isPublic: false,
    });

    return toPublicLinkResponse({
      id: publicGame.id,
      locale: publicGame.locale,
      gameType: publicGame.gameType as "TRIVIA" | "CROSSWORD",
      isPublic: publicGame.isPublic,
    });
  },

  getDetail: async (params: {
    publicGameId: string;
    actorId: string | null;
    locale: string;
    gameType: "TRIVIA" | "CROSSWORD";
  }) => {
    const publicGame = await SharedGameRepository.findPublicGameById({
      id: params.publicGameId,
      gameType: params.gameType,
    });

    if (!publicGame || !publicGame.isPublic) {
      throw new NotFoundDomainError("Public game not found");
    }

    return buildPublicGameResponse({
      publicGame,
      actorId: params.actorId,
    });
  },

  getAttemptStatus: async (params: {
    publicGameId: string;
    actorId: string;
    locale: string;
    gameType: "TRIVIA" | "CROSSWORD";
  }) => {
    const publicGame = await SharedGameRepository.findPublicGameById({
      id: params.publicGameId,
      gameType: params.gameType,
    });

    if (!publicGame || !publicGame.isPublic) {
      throw new NotFoundDomainError("Public game not found");
    }

    const attemptStatus = await resolveAttemptStatusForPublicGame({
      publicGame,
      publicGameId: publicGame.id,
      gameType: params.gameType,
      actorId: params.actorId,
    });

    return {
      status: attemptStatus.status,
      runtimeSessionId: attemptStatus.runtimeSessionId,
      scoreJson: attemptStatus.scoreJson,
    };
  },

  startCrossword: async (params: {
    publicGameId: string;
    actorId: string;
    clerkUserId: string | null;
    locale: string;
    playerDisplayName?: string;
  }) => {
    const publicGame = await SharedGameRepository.findPublicGameById({
      id: params.publicGameId,
      gameType: "CROSSWORD",
    });

    if (!publicGame || !publicGame.isPublic) {
      throw new NotFoundDomainError("Public game not found");
    }

    const existingAttemptStatus = await resolveAttemptStatusForPublicGame({
      publicGame,
      publicGameId: publicGame.id,
      gameType: "CROSSWORD",
      actorId: params.actorId,
    });
    if (existingAttemptStatus.status !== "not_started") {
      throw new ConflictDomainError("This public game was already played by the current player");
    }
    if (existingAttemptStatus.attempt) {
      throw new ConflictDomainError("This public game was already played by the current player");
    }

    const parsedDifficulty = difficultySchema.safeParse(publicGame.difficulty);
    const parsedPayload = dailyCrosswordPayloadSchema.safeParse(publicGame.payloadJson);
    if (!parsedDifficulty.success || !parsedPayload.success) {
      throw new NotFoundDomainError("Public game not found");
    }
    const config = await getPublicCrosswordConfigFromPersistedSession({
      sourceSessionId: publicGame.sourceSessionId,
      fallbackMetadataJson: publicGame.metadataJson,
    });

    const playerData = params.clerkUserId
      ? await resolveAuthenticatedPlayer({
          clerkUserId: params.clerkUserId,
          locale: publicGame.locale,
          playerDisplayName: params.playerDisplayName,
        })
      : {
          persistentUser: null,
          playerDisplayName: resolveGuestPlayerName(params.playerDisplayName),
        };

    const annotations = toSessionAnnotations(publicGame.locale, parsedPayload.data.annotations ?? []);
    let sessionId: string | null = null;

    try {
      const createdSession = await CrosswordSessionRepository.createSession({
        userId: params.actorId,
        locale: publicGame.locale,
        mode: "public",
        timer: config.timer,
        gridSolution: parsedPayload.data.grid,
        annotations,
        powerUps: toCrosswordPowerUpsState(config),
      });
      sessionId = createdSession.sessionId;

      await SharedGameRepository.createSharedPublicGameAttempt({
        publicGameId: publicGame.id,
        playerActorId: params.actorId,
        playerUserId: playerData.persistentUser?.id ?? null,
        playerDisplayName: playerData.playerDisplayName,
        isGuest: isGuestActorId(params.actorId),
        runtimeSessionId: createdSession.sessionId,
        scoreJson: {},
      });

      return {
        sessionId: createdSession.sessionId,
        gridMask: createdSession.session.gridMask,
        annotations: CrosswordSessionRepository.toPublicSessionAnnotations(createdSession.session.annotations),
        timer: createdSession.session.timer,
        puzzleDensity: parsedPayload.data.puzzleDensity ?? null,
        placementStats: parsedPayload.data.placementStats,
        difficulty: parsedDifficulty.data,
        powerUpsState: toPowerUpsState(createdSession.session.powerUps),
      };
    } catch (error) {
      await cleanupPublicStartSession({
        sessionId,
        gameType: "CROSSWORD",
      });
      throw error;
    }
  },

  startTrivia: async (params: {
    publicGameId: string;
    actorId: string;
    clerkUserId: string | null;
    locale: string;
    playerDisplayName?: string;
  }) => {
    const publicGame = await SharedGameRepository.findPublicGameById({
      id: params.publicGameId,
      gameType: "TRIVIA",
    });

    if (!publicGame || !publicGame.isPublic) {
      throw new NotFoundDomainError("Public game not found");
    }

    const existingAttemptStatus = await resolveAttemptStatusForPublicGame({
      publicGame,
      publicGameId: publicGame.id,
      gameType: "TRIVIA",
      actorId: params.actorId,
    });
    if (existingAttemptStatus.status !== "not_started") {
      throw new ConflictDomainError("This public game was already played by the current player");
    }
    if (existingAttemptStatus.attempt) {
      throw new ConflictDomainError("This public game was already played by the current player");
    }

    const parsedDifficulty = difficultySchema.safeParse(publicGame.difficulty);
    const parsedPayload = TriviaQuestionsSchema.safeParse(publicGame.payloadJson);
    if (!parsedDifficulty.success || !parsedPayload.success) {
      throw new NotFoundDomainError("Public game not found");
    }
    const config = await getPublicTriviaConfigFromPersistedSession({
      sourceSessionId: publicGame.sourceSessionId,
      fallbackMetadataJson: publicGame.metadataJson,
    });

    const playerData = params.clerkUserId
      ? await resolveAuthenticatedPlayer({
          clerkUserId: params.clerkUserId,
          locale: publicGame.locale,
          playerDisplayName: params.playerDisplayName,
        })
      : {
          persistentUser: null,
          playerDisplayName: resolveGuestPlayerName(params.playerDisplayName),
        };

    let sessionId: string | null = null;

    try {
      const createdSession = await TriviaSessionRepository.createSession({
        userId: params.actorId,
        locale: publicGame.locale,
        mode: "public",
        timer: config.timer,
        questions: parsedPayload.data.questions,
        powerUps: toTriviaPowerUpsState(config),
      });
      sessionId = createdSession.sessionId;

      await SharedGameRepository.createSharedPublicGameAttempt({
        publicGameId: publicGame.id,
        playerActorId: params.actorId,
        playerUserId: playerData.persistentUser?.id ?? null,
        playerDisplayName: playerData.playerDisplayName,
        isGuest: isGuestActorId(params.actorId),
        runtimeSessionId: createdSession.sessionId,
        scoreJson: {},
      });

      return {
        ...toTriviaSnapshot(createdSession.sessionId, createdSession.session),
        difficulty: parsedDifficulty.data,
      };
    } catch (error) {
      await cleanupPublicStartSession({
        sessionId,
        gameType: "TRIVIA",
      });
      throw error;
    }
  },
};
