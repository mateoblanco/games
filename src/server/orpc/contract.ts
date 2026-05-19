import { oc } from "@orpc/contract";
import { z } from "zod";
import { gamesConfig } from "@/config/games";
import { Difficulty, TopicCategory } from "@/server/logic/types";
import { API_ERROR_CODES } from "@/lib/api-error-contract";

const localeSchema = z.string().min(2).max(10);
const { answerCount, questionCount } = gamesConfig.trivia.generation;
const starterGameTypeSchema = z.enum(["TRIVIA", "CROSSWORD"]);

const crosswordPublicAnnotationSchema = z.object({
  index: z.number(),
  vertical: z.boolean(),
  length: z.number().int().positive(),
  start: z.object({
    x: z.number(),
    y: z.number(),
  }),
  clue: z.string().optional(),
});

const crosswordAnswerAnnotationSchema = crosswordPublicAnnotationSchema.extend({
  answer: z.string().min(1),
});

const placementStatsSchema = z.object({
  placedCount: z.number(),
  placedThemeCount: z.number(),
  placedFillCount: z.number(),
  themeRatio: z.number(),
  targetReached: z.boolean(),
  phaseReached: z.enum(["core", "density", "micro-fill", "fill-assist"]),
  attempts: z.number(),
  elapsedMs: z.number(),
  deadlineHit: z.boolean(),
});

const crosswordPowerUpsStateSchema = z.object({
  letter: z.object({
    enabled: z.boolean(),
    remaining: z.number().int().min(0),
  }),
  word: z.object({
    enabled: z.boolean(),
    remaining: z.number().int().min(0),
  }),
});

const generationPowerUpsInputSchema = z.object({
  letter: z.object({
    enabled: z.boolean(),
    remaining: z.number().int().min(0),
  }),
  word: z.object({
    enabled: z.boolean(),
    remaining: z.number().int().min(0),
  }),
});

const triviaPowerUpSchema = z.enum(["bomb", "repeat", "skip"]);

const triviaPowerUpsStateSchema = z.object({
  bomb: z.object({
    enabled: z.boolean(),
    remaining: z.number().int().min(0),
  }),
  repeat: z.object({
    enabled: z.boolean(),
    remaining: z.number().int().min(0),
  }),
  skip: z.object({
    enabled: z.boolean(),
    remaining: z.number().int().min(0),
  }),
});

const triviaGenerationPowerUpsInputSchema = triviaPowerUpsStateSchema;

const countdownTimerConfigSchema = z.object({
  active: z.boolean(),
  mode: z.literal("countdown"),
  seconds: z.number().int().min(0),
});

const stopwatchTimerConfigSchema = z.object({
  active: z.boolean(),
  mode: z.literal("stopwatch"),
});

const checkModeSchema = z.enum(["auto", "manual"]);

const publicPowerUpConfigSchema = z.object({
  type: z.enum(["letter", "word", "bomb", "repeat", "skip"]),
  active: z.boolean(),
  uses: z.number().int().min(0),
});

const publicGameConfigSchema = z.object({
  timer: z.union([countdownTimerConfigSchema, stopwatchTimerConfigSchema]),
  powerUps: z.array(publicPowerUpConfigSchema).max(3),
  checkMode: checkModeSchema.nullable().optional(),
});

const triviaPublicAnswerSchema = z.object({
  id: z.string(),
  answer: z.string().min(1),
});

const triviaQuestionStatusSchema = z.enum(["idle", "answered", "timed_out", "advancing"]);

const triviaPublicQuestionSchema = z.object({
  id: z.string(),
  category: z.nativeEnum(TopicCategory).nullable(),
  question: z.string().min(1),
  answers: z.array(triviaPublicAnswerSchema).length(answerCount),
  userAnswerId: z.string().nullable(),
  userRepeatAnswerId: z.string().nullable(),
  revealedCorrectAnswerId: z.string().nullable(),
  hiddenAnswerIds: z.array(z.string()),
  timeUp: z.boolean(),
  status: triviaQuestionStatusSchema,
  powerUp: triviaPowerUpSchema.nullable(),
  isResolved: z.boolean(),
});

const triviaScoreSnapshotSchema = z.object({
  correctAnswers: z.number().int().min(0),
  totalQuestions: z.number().int().min(0),
  points: z.number().int(),
  result: z.string(),
  medal: z.enum(["star", "gold", "silver", "bronze"]).nullable(),
  powerUpsUsed: z.number().int().min(0),
});

const triviaGameSnapshotSchema = z.object({
  sessionId: z.string(),
  questions: z.array(triviaPublicQuestionSchema).length(questionCount),
  currentQuestionIndex: z.number().int().min(0),
  finishedGame: z.enum(["finished", "gave_up"]).nullable(),
  timer: countdownTimerConfigSchema,
  difficulty: z.nativeEnum(Difficulty).optional(),
  powerUpsState: triviaPowerUpsStateSchema,
  scoreSnapshot: triviaScoreSnapshotSchema,
});

const preparedThemedGameResponseSchema = z.object({
  preparedToken: z.string().min(1),
});

const preparedThemedGameCancelResponseSchema = z.object({
  success: z.boolean(),
});

const dailyTriviaResponseSchema = z.discriminatedUnion("available", [
  z.object({
    available: z.literal(true),
    locale: localeSchema,
    dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    difficulty: z.nativeEnum(Difficulty),
  }),
  z.object({
    available: z.literal(false),
    locale: localeSchema,
    dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
]);

const dailyTriviaStartResponseSchema = triviaGameSnapshotSchema.extend({
  locale: localeSchema,
  dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  difficulty: z.nativeEnum(Difficulty),
});

const triviaProgressResponseSchema = triviaGameSnapshotSchema.extend({
  questionState: triviaPublicQuestionSchema.nullable(),
  nextQuestionIndex: z.number().int().nullable(),
  shouldAdvance: z.boolean(),
});

const persistedGameEventTypeSchema = z.enum([
  "ANSWER_SUBMITTED",
  "POWERUP_USED",
  "QUESTION_TIMEOUT",
  "WORD_CHECKED",
]);

const persistedGameEventSchema = z.object({
  eventType: persistedGameEventTypeSchema,
  eventAt: z.string().datetime().optional(),
  payload: z.unknown(),
});

const persistedGameEventsInputSchema = z.array(persistedGameEventSchema).max(500);

export const crosswordGenerationResponseSchema = z.object({
  sessionId: z.string(),
  gridMask: z.array(z.string()),
  annotations: z.array(crosswordPublicAnnotationSchema),
  timer: stopwatchTimerConfigSchema,
  puzzleDensity: z.number().nullable().optional(),
  placementStats: placementStatsSchema.optional(),
  difficulty: z.nativeEnum(Difficulty).optional(),
  powerUpsState: crosswordPowerUpsStateSchema,
});

const dailyCrosswordResponseSchema = z.discriminatedUnion("available", [
  z.object({
    available: z.literal(true),
    locale: localeSchema,
    dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    difficulty: z.nativeEnum(Difficulty),
  }),
  z.object({
    available: z.literal(false),
    locale: localeSchema,
    dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
]);

const dailyCrosswordStartResponseSchema = crosswordGenerationResponseSchema.extend({
  locale: localeSchema,
  dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  difficulty: z.nativeEnum(Difficulty),
});

const crosswordWordRefSchema = z.object({
  index: z.number().int().positive(),
  vertical: z.boolean(),
});

const crosswordProgressSchema = z.object({
  solvedWordKeys: z.array(z.string()),
  lockedCellKeys: z.array(z.string()),
  allSolved: z.boolean(),
});

const crosswordScoreSnapshotSchema = z.object({
  correctWords: z.number().int().min(0),
  totalWords: z.number().int().min(0),
  points: z.number().int(),
  result: z.string(),
  medal: z.enum(["star", "gold", "silver", "bronze"]).nullable(),
  powerUpsUsed: z.number().int().min(0),
});

const apiErrorPayloadSchema = z.object({
  code: z.enum(API_ERROR_CODES),
  message: z.string().optional(),
});

const starterGameSummarySchema = z.object({
  id: z.string(),
  gameType: starterGameTypeSchema,
  locale: localeSchema,
  slug: z.string().min(1),
  title: z.string().min(1),
  topic: z.string().min(1),
  category: z.nativeEnum(TopicCategory).nullable(),
  difficulty: z.nativeEnum(Difficulty),
  sortOrder: z.number().int(),
  isPublished: z.boolean(),
});

const publicAttemptStatusSchema = z.enum(["not_started", "in_progress", "completed"]);

const publicLeaderboardEntrySchema = z.object({
  id: z.string(),
  playerDisplayName: z.string().min(1),
  isGuest: z.boolean(),
  medal: z.enum(["star", "gold", "silver", "bronze"]).nullable(),
  resultLabel: z.string().nullable(),
  powerUpsUsedCount: z.number().int().min(0),
  durationSec: z.number().int().nullable(),
  status: z.enum(["FINISHED", "GAVE_UP"]),
  endedAt: z.string().datetime().nullable(),
});

const publicGameLinkResponseSchema = z.object({
  id: z.string(),
  path: z.string().min(1),
  isPublic: z.boolean(),
});

const publicGameDetailResponseSchema = z.object({
  id: z.string(),
  gameType: starterGameTypeSchema,
  locale: localeSchema,
  topic: z.string().min(1),
  ownerName: z.string().min(1),
  difficulty: z.nativeEnum(Difficulty),
  config: publicGameConfigSchema,
  canPlay: z.boolean(),
  alreadyPlayed: z.boolean(),
  attemptStatus: publicAttemptStatusSchema,
  runtimeSessionId: z.string().nullable(),
  currentAttemptId: z.string().nullable(),
  leaderboard: z.array(publicLeaderboardEntrySchema),
});

const publicGameAttemptStatusResponseSchema = z.object({
  status: publicAttemptStatusSchema,
  runtimeSessionId: z.string().nullable(),
});

const protectedErrors = {
  UNAUTHORIZED: {
    data: apiErrorPayloadSchema,
  },
  FORBIDDEN: {
    data: apiErrorPayloadSchema,
  },
  NOT_FOUND: {
    data: apiErrorPayloadSchema,
  },
  CONFLICT: {
    data: apiErrorPayloadSchema,
  },
  TOO_MANY_REQUESTS: {
    data: apiErrorPayloadSchema,
  },
};

export const apiContract = {
  starterGames: oc
    .route({
      method: "GET",
      path: "/starter_games",
      tags: ["starter"],
    })
    .input(
      z.object({
        gameType: starterGameTypeSchema,
        locale: localeSchema,
      })
    )
    .output(z.object({
      games: z.array(starterGameSummarySchema),
    }))
    .errors({
      UNAUTHORIZED: {
        data: apiErrorPayloadSchema,
      },
    }),
  starterTrivia: oc
    .route({
      method: "POST",
      path: "/starter_trivia",
      tags: ["starter", "trivia"],
    })
    .input(
      z.object({
        slug: z.string().trim().min(1),
        locale: localeSchema,
        powerUps: triviaGenerationPowerUpsInputSchema,
      })
    )
    .output(triviaGameSnapshotSchema)
    .errors(protectedErrors),
  starterCrossword: oc
    .route({
      method: "POST",
      path: "/starter_crossword",
      tags: ["starter", "crossword"],
    })
    .input(
      z.object({
        slug: z.string().trim().min(1),
        locale: localeSchema,
        isMobile: z.boolean(),
        powerUps: generationPowerUpsInputSchema,
      })
    )
    .output(crosswordGenerationResponseSchema)
    .errors(protectedErrors),
  publishStarterFromSession: oc
    .route({
      method: "POST",
      path: "/publish_starter_from_session",
      tags: ["starter"],
    })
    .input(
      z.object({
        gameType: starterGameTypeSchema,
        sessionId: z.string().min(1),
        slug: z.string().trim().min(1),
        title: z.string().trim().min(1),
        topic: z.string().trim().min(1),
        difficulty: z.nativeEnum(Difficulty),
        sortOrder: z.number().int().optional(),
        isPublished: z.boolean().optional(),
      })
    )
    .output(starterGameSummarySchema)
    .errors(protectedErrors),
  publicGameLinkForSession: oc
    .route({
      method: "POST",
      path: "/public_game_link_for_session",
      tags: ["public-games"],
    })
    .input(
      z.object({
        gameType: starterGameTypeSchema,
        sessionId: z.string().min(1),
      })
    )
    .output(publicGameLinkResponseSchema)
    .errors(protectedErrors),
  publishPublicGameForSession: oc
    .route({
      method: "POST",
      path: "/publish_public_game_for_session",
      tags: ["public-games"],
    })
    .input(
      z.object({
        gameType: starterGameTypeSchema,
        sessionId: z.string().min(1),
      })
    )
    .output(publicGameLinkResponseSchema)
    .errors(protectedErrors),
  publicGameDetail: oc
    .route({
      method: "GET",
      path: "/public_game_detail",
      tags: ["public-games"],
    })
    .input(
      z.object({
        publicGameId: z.string().min(1),
        gameType: starterGameTypeSchema,
        locale: localeSchema,
      })
    )
    .output(publicGameDetailResponseSchema)
    .errors(protectedErrors),
  publicGameAttemptStatus: oc
    .route({
      method: "GET",
      path: "/public_game_attempt_status",
      tags: ["public-games"],
    })
    .input(
      z.object({
        publicGameId: z.string().min(1),
        gameType: starterGameTypeSchema,
        locale: localeSchema,
      })
    )
    .output(publicGameAttemptStatusResponseSchema)
    .errors(protectedErrors),
  publicTriviaStart: oc
    .route({
      method: "POST",
      path: "/public_trivia_start",
      tags: ["public-games", "trivia"],
    })
    .input(
      z.object({
        publicGameId: z.string().min(1),
        locale: localeSchema,
        playerDisplayName: z.string().trim().min(1).optional(),
      })
    )
    .output(triviaGameSnapshotSchema.extend({
      difficulty: z.nativeEnum(Difficulty),
    }))
    .errors(protectedErrors),
  publicCrosswordStart: oc
    .route({
      method: "POST",
      path: "/public_crossword_start",
      tags: ["public-games", "crossword"],
    })
    .input(
      z.object({
        publicGameId: z.string().min(1),
        locale: localeSchema,
        playerDisplayName: z.string().trim().min(1).optional(),
      })
    )
    .output(crosswordGenerationResponseSchema.extend({
      difficulty: z.nativeEnum(Difficulty),
    }))
    .errors(protectedErrors),
  dailyTrivia: oc
    .route({
      method: "POST",
      path: "/daily_trivia",
      tags: ["trivia"],
    })
    .input(
      z.object({
        locale: localeSchema,
        dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      })
    )
    .output(dailyTriviaResponseSchema)
    .errors({
      UNAUTHORIZED: {
        data: apiErrorPayloadSchema,
      },
      CONFLICT: {
        data: apiErrorPayloadSchema,
      },
    }),
  dailyTriviaStart: oc
    .route({
      method: "POST",
      path: "/daily_trivia_start",
      tags: ["trivia"],
    })
    .input(
      z.object({
        locale: localeSchema,
        dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        timer: countdownTimerConfigSchema,
        powerUps: triviaGenerationPowerUpsInputSchema,
      })
    )
    .output(dailyTriviaStartResponseSchema)
    .errors({
      UNAUTHORIZED: {
        data: apiErrorPayloadSchema,
      },
      CONFLICT: {
        data: apiErrorPayloadSchema,
      },
    }),
  themedTrivia: oc
    .route({
      method: "POST",
      path: "/themed_trivia",
      tags: ["trivia"],
    })
    .input(
      z.object({
        topic: z.string().trim().min(1),
        difficulty: z.nativeEnum(Difficulty),
        locale: localeSchema,
      })
    )
    .output(preparedThemedGameResponseSchema)
    .errors({
      UNAUTHORIZED: {
        data: apiErrorPayloadSchema,
      },
      CONFLICT: {
        data: apiErrorPayloadSchema,
      },
    }),
  themedTriviaStart: oc
    .route({
      method: "POST",
      path: "/themed_trivia_start",
      tags: ["trivia"],
    })
    .input(
      z.object({
        preparedToken: z.string().min(1),
        timer: countdownTimerConfigSchema,
        powerUps: triviaGenerationPowerUpsInputSchema,
      })
    )
    .output(triviaGameSnapshotSchema)
    .errors({
      UNAUTHORIZED: {
        data: apiErrorPayloadSchema,
      },
      CONFLICT: {
        data: apiErrorPayloadSchema,
      },
    }),
  themedTriviaCancel: oc
    .route({
      method: "POST",
      path: "/themed_trivia_cancel",
      tags: ["trivia"],
    })
    .input(
      z.object({
        preparedToken: z.string().min(1),
      })
    )
    .output(preparedThemedGameCancelResponseSchema)
    .errors({
      UNAUTHORIZED: {
        data: apiErrorPayloadSchema,
      },
      CONFLICT: {
        data: apiErrorPayloadSchema,
      },
    }),
  triviaSubmitAnswer: oc
    .route({
      method: "POST",
      path: "/trivia_submit_answer",
      tags: ["trivia"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        questionId: z.string().min(1),
        answerId: z.string().min(1),
      })
    )
    .output(
      triviaProgressResponseSchema.extend({
        isCorrect: z.boolean(),
      })
    )
    .errors(protectedErrors),
  triviaApplyPowerup: oc
    .route({
      method: "POST",
      path: "/trivia_apply_powerup",
      tags: ["trivia"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        questionId: z.string().min(1),
        powerUp: triviaPowerUpSchema,
      })
    )
    .output(
      triviaProgressResponseSchema.extend({
        appliedPowerUp: triviaPowerUpSchema,
      })
    )
    .errors(protectedErrors),
  triviaTimeoutQuestion: oc
    .route({
      method: "POST",
      path: "/trivia_timeout_question",
      tags: ["trivia"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        questionId: z.string().min(1),
      })
    )
    .output(triviaProgressResponseSchema)
    .errors(protectedErrors),
  triviaGiveUp: oc
    .route({
      method: "POST",
      path: "/trivia_give_up",
      tags: ["trivia"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        events: persistedGameEventsInputSchema,
      })
    )
    .output(triviaProgressResponseSchema)
    .errors(protectedErrors),
  triviaFinalize: oc
    .route({
      method: "POST",
      path: "/trivia_finalize",
      tags: ["trivia"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        events: persistedGameEventsInputSchema,
      })
    )
    .output(triviaGameSnapshotSchema)
    .errors(protectedErrors),
  triviaSessionState: oc
    .route({
      method: "GET",
      path: "/trivia_session_state",
      tags: ["trivia"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
      })
    )
    .output(triviaGameSnapshotSchema)
    .errors(protectedErrors),
  dailyCrossword: oc
    .route({
      method: "POST",
      path: "/daily_crossword",
      tags: ["crossword"],
    })
    .input(
      z.object({
        locale: localeSchema,
        isMobile: z.boolean(),
        dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      })
    )
    .output(dailyCrosswordResponseSchema)
    .errors({
      ...protectedErrors,
      CONFLICT: {
        data: apiErrorPayloadSchema,
      },
    }),
  dailyCrosswordStart: oc
    .route({
      method: "POST",
      path: "/daily_crossword_start",
      tags: ["crossword"],
    })
    .input(
      z.object({
        locale: localeSchema,
        isMobile: z.boolean(),
        dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        timer: stopwatchTimerConfigSchema,
        checkMode: checkModeSchema,
        powerUps: generationPowerUpsInputSchema,
      })
    )
    .output(dailyCrosswordStartResponseSchema)
    .errors({
      ...protectedErrors,
      CONFLICT: {
        data: apiErrorPayloadSchema,
      },
    }),
  dailyMiniCrossword: oc
    .route({
      method: "POST",
      path: "/daily_mini_crossword",
      tags: ["mini_crossword"],
    })
    .input(
      z.object({
        locale: localeSchema,
        isMobile: z.boolean(),
        dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      })
    )
    .output(dailyCrosswordResponseSchema)
    .errors({
      ...protectedErrors,
      CONFLICT: {
        data: apiErrorPayloadSchema,
      },
    }),
  dailyMiniCrosswordStart: oc
    .route({
      method: "POST",
      path: "/daily_mini_crossword_start",
      tags: ["mini_crossword"],
    })
    .input(
      z.object({
        locale: localeSchema,
        isMobile: z.boolean(),
        dailyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        timer: stopwatchTimerConfigSchema,
        checkMode: checkModeSchema,
        powerUps: generationPowerUpsInputSchema,
      })
    )
    .output(dailyCrosswordStartResponseSchema)
    .errors({
      ...protectedErrors,
      CONFLICT: {
        data: apiErrorPayloadSchema,
      },
    }),
  themedCrossword: oc
    .route({
      method: "POST",
      path: "/themed_crossword",
      tags: ["crossword"],
    })
    .input(
      z.object({
        topic: z.string().trim().min(1),
        difficulty: z.nativeEnum(Difficulty),
        locale: localeSchema,
        isMobile: z.boolean(),
      })
    )
    .output(preparedThemedGameResponseSchema)
    .errors(protectedErrors),
  themedCrosswordStart: oc
    .route({
      method: "POST",
      path: "/themed_crossword_start",
      tags: ["crossword"],
    })
    .input(
      z.object({
        preparedToken: z.string().min(1),
        timer: stopwatchTimerConfigSchema,
        checkMode: checkModeSchema,
        powerUps: generationPowerUpsInputSchema,
      })
    )
    .output(crosswordGenerationResponseSchema)
    .errors(protectedErrors),
  themedCrosswordCancel: oc
    .route({
      method: "POST",
      path: "/themed_crossword_cancel",
      tags: ["crossword"],
    })
    .input(
      z.object({
        preparedToken: z.string().min(1),
      })
    )
    .output(preparedThemedGameCancelResponseSchema)
    .errors(protectedErrors),
  crosswordCheckWord: oc
    .route({
      method: "POST",
      path: "/crossword_check_word",
      tags: ["crossword"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        word: crosswordWordRefSchema.extend({
          value: z.string().min(1),
        }),
      })
    )
    .output(
      crosswordProgressSchema.extend({
        checkedWordKey: z.string(),
        isCorrect: z.boolean(),
        scoreSnapshot: crosswordScoreSnapshotSchema,
      })
    )
    .errors(protectedErrors),
  crosswordCheckManual: oc
    .route({
      method: "POST",
      path: "/crossword_check_manual",
      tags: ["crossword"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        words: z.array(
          crosswordWordRefSchema.extend({
            value: z.string().min(1),
          })
        ),
      })
    )
    .output(
      crosswordProgressSchema.extend({
        scoreSnapshot: crosswordScoreSnapshotSchema,
      })
    )
    .errors(protectedErrors),
  crosswordPowerupLetter: oc
    .route({
      method: "POST",
      path: "/crossword_powerup_letter",
      tags: ["crossword"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        row: z.number().int().min(0),
        col: z.number().int().min(0),
      })
    )
    .output(
      crosswordProgressSchema.extend({
        row: z.number(),
        col: z.number(),
        letter: z.string().min(1).max(1),
        powerUpsState: crosswordPowerUpsStateSchema,
        powerUpLetterCells: z.array(z.string()),
        powerUpWordIndexes: z.array(z.number().int()),
        scoreSnapshot: crosswordScoreSnapshotSchema,
      })
    )
    .errors(protectedErrors),
  crosswordPowerupWord: oc
    .route({
      method: "POST",
      path: "/crossword_powerup_word",
      tags: ["crossword"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        index: z.number().int().positive(),
        vertical: z.boolean(),
      })
    )
    .output(
      crosswordProgressSchema.extend({
        cells: z.array(
          z.object({
            row: z.number(),
            col: z.number(),
            letter: z.string().min(1).max(1),
          })
        ),
        powerUpsState: crosswordPowerUpsStateSchema,
        powerUpLetterCells: z.array(z.string()),
        powerUpWordIndexes: z.array(z.number().int()),
        scoreSnapshot: crosswordScoreSnapshotSchema,
      })
    )
    .errors(protectedErrors),
  crosswordGiveUp: oc
    .route({
      method: "POST",
      path: "/crossword_give_up",
      tags: ["crossword"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        events: persistedGameEventsInputSchema,
      })
    )
    .output(
      z.object({
        solutionGrid: z.array(z.string()),
        annotationsWithAnswer: z.array(crosswordAnswerAnnotationSchema),
        scoreSnapshot: crosswordScoreSnapshotSchema,
      })
    )
    .errors(protectedErrors),
  crosswordFinalize: oc
    .route({
      method: "POST",
      path: "/crossword_finalize",
      tags: ["crossword"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
        events: persistedGameEventsInputSchema,
      })
    )
    .output(
      crosswordProgressSchema.extend({
        scoreSnapshot: crosswordScoreSnapshotSchema,
      })
    )
    .errors(protectedErrors),
  crosswordSessionState: oc
    .route({
      method: "GET",
      path: "/crossword_session_state",
      tags: ["crossword"],
    })
    .input(
      z.object({
        sessionId: z.string().min(1),
      })
    )
    .output(
      crosswordProgressSchema.extend({
        sessionId: z.string(),
        gridMask: z.array(z.string()),
        annotations: z.array(crosswordPublicAnnotationSchema),
        timer: stopwatchTimerConfigSchema,
        userInput: z.array(z.array(z.string())),
        powerUpsState: crosswordPowerUpsStateSchema,
        powerUpLetterCells: z.array(z.string()),
        powerUpWordIndexes: z.array(z.number().int()),
        solutionGrid: z.array(z.string()).nullable(),
        annotationsWithAnswer: z.array(crosswordAnswerAnnotationSchema).nullable(),
        scoreSnapshot: crosswordScoreSnapshotSchema,
      })
    )
    .errors(protectedErrors),
};
