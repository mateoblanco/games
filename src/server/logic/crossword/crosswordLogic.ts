import * as Sentry from "@sentry/nextjs";
import { Prisma } from "@prisma/client";
import z from "zod";
import { CrosswordSessionRepository, SharedGameRepository } from "@/server/dataRepository";
import {
  ConflictDomainError,
  DailyAlreadyPlayedDomainError,
  InternalDomainError,
  NotFoundDomainError,
  SessionNotOwnedDomainError,
} from "@/server/domain/errors";
import { gamesConfig } from "@/config/games";
import { Difficulty, TopicCategory } from "../types";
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
import {
  assertGuestThemedPrepareIpLimit,
  clearGuestThemedPreparedGame,
  consumeGuestThemedTrialReservation,
  registerGuestThemedPreparedGame,
  releaseGuestThemedTrialReservation,
  reserveGuestThemedTrial,
  revertConsumedGuestThemedTrial,
  supersedeGuestThemedPreparedGame,
} from "@/server/auth/guestThemedTrial";
import { assertThemedGenerationQuota } from "../common/planQuota";
import { normalizeTopicAlias } from "../common/topicBrief/topicAliases";
import { EnvHelper } from "@/utils/EnvHelper";
import { serializeCrosswordPublicConfig } from "@/server/logic/publicGameConfig";
import {
  acquirePreparedThemedCrosswordGameStartLock,
  deletePreparedThemedCrosswordGame,
  readPreparedThemedCrosswordGame,
  releasePreparedThemedCrosswordGameStartLock,
  storePreparedThemedCrosswordGame,
} from "@/server/logic/preparedThemedGameStore";
import {
  buildDailyGenerationGateKey,
  buildThemedGenerationGateKey,
  createThemedGenerationCancellationWatcher,
  registerLatestThemedGenerationRequest,
  withDailyGenerationGate,
  withThemedGenerationGate,
} from "@/server/security/daily-generation-gate";

const DAILY_CROSSWORD_GATE_WAIT_TIMEOUT_MS = 95_000;
const DAILY_MINI_CROSSWORD_GATE_WAIT_TIMEOUT_MS = 45_000;
const THEMED_CROSSWORD_GATE_WAIT_TIMEOUT_MS = 95_000;
const DEFAULT_CROSSWORD_SESSION_TIMER: CrosswordSessionRepository.CrosswordSessionTimer = {
  active: false,
  mode: "stopwatch",
};
const toGateTopicSegment = (value: string): string =>
  value.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");

const asJsonRecord = (value: Prisma.JsonValue | null | undefined): Prisma.JsonObject =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Prisma.JsonObject)
    : {};
type DailyGameRecord = NonNullable<Awaited<ReturnType<typeof SharedGameRepository.findDailyGameByKey>>>;
type EnsuredDailyCrosswordGameResult =
  | {
      available: false;
      locale: string;
      dailyDate: string;
      created: false;
    }
  | {
      available: true;
      locale: string;
      dailyDate: string;
      dailyGame: DailyGameRecord;
      aiUsageSnapshot: ReturnType<typeof createEmptyAiUsageSnapshot>;
      difficulty: Difficulty;
      created: boolean;
    };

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

const prepareDailyCrosswordByType = async (
  params: Omit<DailyCrosswordSessionParams, "powerUps"> & {
    gameType: "CROSSWORD" | "MINI_CROSSWORD";
    variant: DailyCrosswordVariant;
    source: "daily_crossword" | "daily_mini_crossword";
  }
) => {
  const isGuest = isGuestActorId(params.userId);
  const gameConfig = params.variant === "mini" ? gamesConfig.miniCrossword : gamesConfig.crossword;
  const ensuredDailyGame = await ensureDailyCrosswordGame({
    gameType: params.gameType,
    variant: params.variant,
    source: params.source,
    locale: params.locale,
    isMobile: params.isMobile,
    dailyDate: params.dailyDate,
    allowGenerateIfMissing: !isGuest || !gameConfig.access.guestDailyUnavailableWhenMissingContent,
  });

  if (!ensuredDailyGame.available) {
    return ensuredDailyGame;
  }

  return {
    available: true as const,
    locale: params.locale,
    dailyDate: ensuredDailyGame.dailyDate,
    difficulty: ensuredDailyGame.difficulty,
  };
};

const startDailyCrosswordByType = async (
  params: DailyCrosswordSessionParams & {
    timer: CrosswordSessionRepository.CrosswordSessionTimer;
    checkMode: "auto" | "manual";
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
  const gameConfig = params.variant === "mini" ? gamesConfig.miniCrossword : gamesConfig.crossword;
  const ensuredDailyGame = await ensureDailyCrosswordGame({
    gameType: params.gameType,
    variant: params.variant,
    source: params.source,
    locale: params.locale,
    isMobile: params.isMobile,
    dailyDate: params.dailyDate,
    allowGenerateIfMissing: !isGuest || !gameConfig.access.guestDailyUnavailableWhenMissingContent,
  });

  if (!ensuredDailyGame.available) {
    throw new ConflictDomainError("Daily crossword is not available");
  }

  if (persistentUser) {
    const alreadyPlayed = await SharedGameRepository.hasUserPlayedDaily({
      userId: persistentUser.id,
      dailyGameId: ensuredDailyGame.dailyGame.id,
    });

    if (alreadyPlayed) {
      throw new DailyAlreadyPlayedDomainError();
    }
  }

  const parsedCrossword = dailyCrosswordPayloadSchema.safeParse(ensuredDailyGame.dailyGame.payloadJson);
  if (!parsedCrossword.success) {
    throw new InternalDomainError("Invalid persisted daily crossword payload");
  }

  const annotations = toSessionAnnotations(params.locale, parsedCrossword.data.annotations ?? []);

  const { sessionId, session } = await CrosswordSessionRepository.createSession({
    userId: params.userId,
    locale: params.locale,
    mode: "daily",
    timer: params.timer,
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
      dailyGameId: ensuredDailyGame.dailyGame.id,
      contentMetadataJson: {
        ...asJsonRecord(ensuredDailyGame.dailyGame.metadataJson),
        sessionConfig: serializeCrosswordPublicConfig({
          timer: params.timer,
          checkMode: params.checkMode,
          powerUps: params.powerUps,
        }),
      },
      aiUsageSnapshot: ensuredDailyGame.aiUsageSnapshot,
    });
  }

  return {
    locale: params.locale,
    dailyDate: ensuredDailyGame.dailyDate,
    sessionId,
    gridMask: session.gridMask,
    annotations: CrosswordSessionRepository.toPublicSessionAnnotations(session.annotations),
    timer: session.timer,
    puzzleDensity: parsedCrossword.data.puzzleDensity,
    placementStats: parsedCrossword.data.placementStats,
    difficulty: ensuredDailyGame.difficulty,
    powerUpsState: toPowerUpsState(session.powerUps),
  };
};

const ensureDailyCrosswordGame = async (params: {
  gameType: "CROSSWORD" | "MINI_CROSSWORD";
  variant: DailyCrosswordVariant;
  source: "daily_crossword" | "daily_mini_crossword";
  locale: string;
  isMobile: boolean;
  dailyDate?: string;
  allowGenerateIfMissing: boolean;
}): Promise<EnsuredDailyCrosswordGameResult> => {
  const selectedDailyDate = parseDailyDate(params.dailyDate);
  if (params.dailyDate && !selectedDailyDate) {
    throw new InternalDomainError("Invalid daily crossword date");
  }

  const dailyDate = selectedDailyDate ?? SharedGameRepository.getTodayUtcDate();
  const dailyDateKey = toDateKey(dailyDate);
  const seed = createDailySeed({
    gameType: params.gameType,
    locale: params.locale,
    dailyDate,
  });
  const difficulty = resolveDailyDifficulty({
    gameType: params.gameType,
    dailyDate,
  });

  let dailyGame = await SharedGameRepository.findDailyGameByKey({
    gameType: params.gameType,
    locale: params.locale,
    dailyDate,
  });
  let aiUsageSnapshot = createEmptyAiUsageSnapshot();

  if (!dailyGame) {
    if (!params.allowGenerateIfMissing) {
      return {
        available: false as const,
        locale: params.locale,
        dailyDate: dailyDateKey,
        created: false as const,
      };
    }

    let created = false;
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
        created = true;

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
                difficulty,
                locale: params.locale,
                isMobile: params.isMobile,
                seed,
                recentAvoidWords,
                usageTracker,
              })
            : await generateDailyClassicCrossword({
                difficulty,
                locale: params.locale,
                isMobile: params.isMobile,
                seed,
                recentAvoidWords,
                usageTracker,
              });
        } catch (error) {
          if (params.variant === "mini") {
            Sentry.captureException(error);
            console.error("Mini daily generation failed", { error });
            throw new ConflictDomainError("MINI_DAILY_UNAVAILABLE");
          }

          throw error;
        }

        aiUsageSnapshot = usageTracker.summary();
        const contentMetadata = buildCrosswordContentMetadata({
          model: String(Config.aiConfig.model),
          difficulty,
          grid: generatedCrossword.grid ?? [],
          annotations: generatedCrossword.annotations ?? [],
          puzzleDensity: generatedCrossword.puzzleDensity,
          generationDurationMs: generatedCrossword.placementStats?.elapsedMs,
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

    return {
      available: true as const,
      locale: params.locale,
      dailyDate: dailyDateKey,
      dailyGame,
      aiUsageSnapshot,
      difficulty,
      created,
    };
  }

  return {
    available: true as const,
    locale: params.locale,
    dailyDate: dailyDateKey,
    dailyGame,
    aiUsageSnapshot,
    difficulty,
    created: false,
  };
};

const prepareDailyCrossword = async (params: Omit<DailyCrosswordSessionParams, "powerUps">) => {
  return prepareDailyCrosswordByType({
    ...params,
    isMobile: false,
    gameType: "CROSSWORD",
    variant: "classic",
    source: "daily_crossword",
  });
};

const startDailyCrossword = async (
  params: DailyCrosswordSessionParams & {
    timer: CrosswordSessionRepository.CrosswordSessionTimer;
    checkMode: "auto" | "manual";
  }
) => {
  return startDailyCrosswordByType({
    ...params,
    isMobile: false,
    gameType: "CROSSWORD",
    variant: "classic",
    source: "daily_crossword",
  });
};

const prepareDailyMiniCrossword = async (params: Omit<DailyCrosswordSessionParams, "powerUps">) => {
  return prepareDailyCrosswordByType({
    ...params,
    gameType: "MINI_CROSSWORD",
    variant: "mini",
    source: "daily_mini_crossword",
  });
};

const startDailyMiniCrossword = async (
  params: DailyCrosswordSessionParams & {
    timer: CrosswordSessionRepository.CrosswordSessionTimer;
    checkMode: "auto" | "manual";
  }
) => {
  return startDailyCrosswordByType({
    ...params,
    gameType: "MINI_CROSSWORD",
    variant: "mini",
    source: "daily_mini_crossword",
  });
};

const prepareThemedCrossword = async (params: {
  actorId: string;
  clerkUserId: string | null;
  ip: string | null;
  topic: string;
  difficulty: Difficulty;
  locale: string;
  isMobile: boolean;
}) => {
  const normalizedTopic = normalizeTopicAlias(params.topic);

  if (!normalizedTopic) {
    throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
  }

  const isGuest = !params.clerkUserId || isGuestActorId(params.actorId);
  const persistentUser = isGuest
    ? null
    : await SharedGameRepository.upsertUser({
        clerkUserId: params.clerkUserId!,
        preferredLocale: params.locale,
      });
  const quotaDate = SharedGameRepository.getTodayUtcDate();
  const latestRequest = await registerLatestThemedGenerationRequest({
    userId: persistentUser?.id ?? params.actorId,
    gameType: "CROSSWORD",
  });

  return withThemedGenerationGate({
    gateKey: buildThemedGenerationGateKey({
      userId: persistentUser?.id ?? params.actorId,
      gameType: "CROSSWORD",
      dateKey: toDateKey(quotaDate),
      requestFingerprint: JSON.stringify({
        topic: toGateTopicSegment(normalizedTopic),
        difficulty: params.difficulty,
        locale: params.locale,
        isMobile: params.isMobile,
      }),
    }),
    waitTimeoutMs: THEMED_CROSSWORD_GATE_WAIT_TIMEOUT_MS,
    execute: async () => {
      const cancellationWatcher = createThemedGenerationCancellationWatcher(latestRequest);
      let reservedGuestTrial = false;

      try {
        await cancellationWatcher.failIfSuperseded();

        if (isGuest) {
          await assertGuestThemedPrepareIpLimit(params.ip);
          await supersedeGuestThemedPreparedGame(params.actorId);
          await reserveGuestThemedTrial({
            actorId: params.actorId,
            gameType: "CROSSWORD",
          });
          reservedGuestTrial = true;
        } else if (persistentUser) {
          await assertThemedGenerationQuota({
            userId: persistentUser.id,
            planTier: persistentUser.planTier,
            gameType: "CROSSWORD",
            now: quotaDate,
          });
        }

        await cancellationWatcher.failIfSuperseded();

        const recentSessions = persistentUser
          ? await SharedGameRepository.findRecentThemedSessionMetadata({
              userId: persistentUser.id,
              gameType: "CROSSWORD",
              locale: params.locale,
              topic: normalizedTopic,
              limit: 5,
            })
          : [];
        const recentAvoidWords = buildCrosswordHistoryContext(
          recentSessions.map((session) => session.contentMetadataJson)
        );
        const usageTracker = createAiUsageTracker();

        await cancellationWatcher.failIfSuperseded();

        const crossword = await generateThemedCrossword(
          normalizedTopic,
          params.difficulty,
          params.locale,
          params.isMobile,
          recentAvoidWords,
          usageTracker,
          cancellationWatcher.abortSignal
        );
        const contentMetadata = buildCrosswordContentMetadata({
          // Themed flow: words and clues come from separate models.
          model: `${gamesConfig.crossword.generation.themed.wordModel}+${gamesConfig.crossword.generation.themed.clueModel}`,
          difficulty: params.difficulty,
          category: crossword.category as TopicCategory,
          grid: crossword.grid ?? [],
          annotations: crossword.annotations ?? [],
          puzzleDensity: crossword.puzzleDensity,
          generationDurationMs: crossword.placementStats?.elapsedMs,
        });
        await cancellationWatcher.failIfSuperseded();

        const preparedToken = await storePreparedThemedCrosswordGame({
          actorId: params.actorId,
          locale: params.locale,
          topic: normalizedTopic,
          difficulty: params.difficulty,
          aiUsageSnapshot: usageTracker.summary(),
          contentMetadataJson: contentMetadata,
          grid: crossword.grid ?? [],
          annotations: crossword.annotations ?? [],
          puzzleDensity: crossword.puzzleDensity,
          placementStats: crossword.placementStats,
        });
        await registerGuestThemedPreparedGame({
          actorId: params.actorId,
          gameType: "CROSSWORD",
          preparedToken,
        });
        reservedGuestTrial = false;

        return {
          preparedToken,
        };
      } catch (error) {
        if (reservedGuestTrial) {
          await releaseGuestThemedTrialReservation(params.actorId);
        }

        throw error;
      } finally {
        cancellationWatcher.dispose();
      }
    },
  });
};

const startPreparedThemedCrossword = async (params: {
  actorId: string;
  clerkUserId: string | null;
  preparedToken: string;
  timer: {
    active: boolean;
    mode: "stopwatch";
  };
  checkMode: "auto" | "manual";
  powerUps: CrosswordSessionRepository.CrosswordPowerUpsState;
}) => {
  const isGuest = !params.clerkUserId || isGuestActorId(params.actorId);
  const preparedGame = await readPreparedThemedCrosswordGame(params.preparedToken);
  if (!preparedGame || preparedGame.actorId !== params.actorId) {
    throw new ConflictDomainError("Prepared themed crossword is no longer available", "PREPARED_GAME_EXPIRED");
  }

  const startLockToken = await acquirePreparedThemedCrosswordGameStartLock(params.preparedToken);
  if (!startLockToken) {
    throw new ConflictDomainError("Prepared themed crossword is no longer available", "PREPARED_GAME_EXPIRED");
  }

  try {
    const lockedPreparedGame = await readPreparedThemedCrosswordGame(params.preparedToken);
    if (!lockedPreparedGame || lockedPreparedGame.actorId !== params.actorId) {
      throw new ConflictDomainError("Prepared themed crossword is no longer available", "PREPARED_GAME_EXPIRED");
    }

    let guestTrialConsumed = false;
    const persistentUser = isGuest
      ? null
      : await SharedGameRepository.upsertUser({
          clerkUserId: params.clerkUserId!,
          preferredLocale: lockedPreparedGame.locale,
        });

    if (isGuest) {
      await consumeGuestThemedTrialReservation({
        actorId: params.actorId,
        gameType: "CROSSWORD",
      });
      guestTrialConsumed = true;
    }

    try {
      const annotations = toSessionAnnotations(lockedPreparedGame.locale, lockedPreparedGame.annotations);
      const { sessionId, session } = await CrosswordSessionRepository.createSession({
        userId: params.actorId,
        locale: lockedPreparedGame.locale,
        mode: "themed",
        timer: params.timer,
        gridSolution: lockedPreparedGame.grid,
        annotations,
        powerUps: params.powerUps,
      });

      if (persistentUser) {
        await SharedGameRepository.createPersistentSession({
          sessionId,
          userId: persistentUser.id,
          gameType: "CROSSWORD",
          mode: "THEMED",
          locale: lockedPreparedGame.locale,
          topic: lockedPreparedGame.topic,
          contentMetadataJson: {
            ...lockedPreparedGame.contentMetadataJson,
            sessionConfig: serializeCrosswordPublicConfig({
              timer: params.timer,
              checkMode: params.checkMode,
              powerUps: params.powerUps,
            }),
          },
          aiUsageSnapshot: lockedPreparedGame.aiUsageSnapshot,
        });
      }

      await deletePreparedThemedCrosswordGame(params.preparedToken);

      return {
        sessionId,
        gridMask: session.gridMask,
        annotations: CrosswordSessionRepository.toPublicSessionAnnotations(session.annotations),
        timer: session.timer,
        puzzleDensity: lockedPreparedGame.puzzleDensity,
        placementStats: lockedPreparedGame.placementStats,
        powerUpsState: toPowerUpsState(session.powerUps),
      };
    } catch (error) {
      if (guestTrialConsumed) {
        await revertConsumedGuestThemedTrial(params.actorId);
      }

      throw error;
    }
  } finally {
    await releasePreparedThemedCrosswordGameStartLock(params.preparedToken, startLockToken);
  }
};

const cancelPreparedThemedCrossword = async (params: {
  actorId: string;
  preparedToken: string;
}) => {
  const preparedGame = await readPreparedThemedCrosswordGame(params.preparedToken);

  if (!preparedGame || preparedGame.actorId !== params.actorId) {
    return { success: false };
  }

  await deletePreparedThemedCrosswordGame(params.preparedToken);

  if (isGuestActorId(params.actorId)) {
    await clearGuestThemedPreparedGame({
      actorId: params.actorId,
      preparedToken: params.preparedToken,
    });
    await releaseGuestThemedTrialReservation(params.actorId);
  }

  return { success: true };
};

const getStarterCrossword = async (params: {
  userId: string;
  slug: string;
  locale: string;
  isMobile: boolean;
  powerUps: CrosswordSessionRepository.CrosswordPowerUpsState;
}) => {
  void params.isMobile;

  const starterGame = await SharedGameRepository.findStarterGameBySlug({
    gameType: "CROSSWORD",
    locale: params.locale,
    slug: params.slug,
  });

  if (!starterGame) {
    throw new NotFoundDomainError("Starter crossword game not found");
  }

  const parsedDifficulty = z.nativeEnum(Difficulty).safeParse(starterGame.difficulty);
  if (!parsedDifficulty.success) {
    throw new InternalDomainError("Invalid starter crossword difficulty");
  }

  const parsedCrossword = dailyCrosswordPayloadSchema.safeParse(starterGame.payloadJson);
  if (!parsedCrossword.success) {
    throw new InternalDomainError("Invalid starter crossword payload");
  }

  const annotations = toSessionAnnotations(params.locale, parsedCrossword.data.annotations ?? []);
  const { sessionId, session } = await CrosswordSessionRepository.createSession({
    userId: params.userId,
    locale: params.locale,
    mode: "starter",
    timer: DEFAULT_CROSSWORD_SESSION_TIMER,
    gridSolution: parsedCrossword.data.grid ?? [],
    annotations,
    powerUps: params.powerUps,
  });

  if (!isGuestActorId(params.userId)) {
    const persistentUser = await SharedGameRepository.upsertUser({
      clerkUserId: params.userId,
      preferredLocale: params.locale,
    });

    await SharedGameRepository.createPersistentSession({
      sessionId,
      userId: persistentUser.id,
      gameType: "CROSSWORD",
      mode: "STARTER",
      locale: params.locale,
      starterGameId: starterGame.id,
      topic: starterGame.topic,
      contentMetadataJson: starterGame.metadataJson as Prisma.InputJsonValue,
    });
  }

  return {
    sessionId,
    gridMask: session.gridMask,
    annotations: CrosswordSessionRepository.toPublicSessionAnnotations(session.annotations),
    timer: session.timer,
    puzzleDensity: parsedCrossword.data.puzzleDensity,
    placementStats: parsedCrossword.data.placementStats,
    difficulty: parsedDifficulty.data,
    powerUpsState: toPowerUpsState(session.powerUps),
  };
};

const publishStarterCrosswordFromSession = async (params: {
  userId: string;
  sessionId: string;
  slug: string;
  title: string;
  topic: string;
  difficulty: Difficulty;
  sortOrder?: number;
  isPublished?: boolean;
}) => {
  if (!EnvHelper.flags.enableStarterPublishing) {
    throw new NotFoundDomainError("Starter publishing is disabled");
  }

  const session = await CrosswordSessionRepository.getSession(params.sessionId);
  if (!session) {
    throw new NotFoundDomainError("Crossword session not found");
  }

  if (!CrosswordSessionRepository.isOwnedByUser(session, params.userId)) {
    throw new SessionNotOwnedDomainError("This crossword session does not belong to the current user");
  }

  const payload = {
    grid: session.gridSolution,
    annotations: session.annotations.map((annotation) => ({
      index: annotation.index,
      vertical: annotation.vertical,
      word: annotation.answer,
      start: annotation.start,
      clue: annotation.clue,
    })),
    puzzleDensity: null,
  };

  const parsedPayload = dailyCrosswordPayloadSchema.safeParse(payload);
  if (!parsedPayload.success) {
    throw new InternalDomainError("Unable to publish starter crossword from the current session");
  }

  const persistedSession = await SharedGameRepository.findPersistedSessionMetadata(params.sessionId);
  const persistedMetadata = readCrosswordContentMetadata(persistedSession?.contentMetadataJson);
  const starterCategory = persistedMetadata.category ?? null;

  const metadata = buildCrosswordContentMetadata({
    model: "starter_session_publish",
    difficulty: params.difficulty,
    category: starterCategory,
    grid: parsedPayload.data.grid,
    annotations: parsedPayload.data.annotations,
    puzzleDensity: parsedPayload.data.puzzleDensity,
    generationDurationMs: persistedMetadata.generationDurationMs,
  });

  const starterGame = await SharedGameRepository.createOrUpdateStarterGame({
    gameType: "CROSSWORD",
    locale: session.locale,
    slug: params.slug,
    title: params.title,
    topic: params.topic,
    category: starterCategory,
    difficulty: params.difficulty,
    payloadJson: parsedPayload.data,
    metadataJson: {
      source: "session_publish",
      publishedFromSessionId: params.sessionId,
      publishedAt: new Date().toISOString(),
      ...metadata,
    },
    sortOrder: params.sortOrder,
    isPublished: params.isPublished ?? true,
  });

  return {
    id: starterGame.id,
    gameType: "CROSSWORD" as const,
    locale: starterGame.locale,
    slug: starterGame.slug,
    title: starterGame.title,
    topic: starterGame.topic,
    category: starterCategory,
    difficulty: params.difficulty,
    sortOrder: starterGame.sortOrder,
    isPublished: starterGame.isPublished,
  };
};

const CrosswordGameLogic = createCrosswordGameLogic();

export const CrosswordLogic = {
  ensureDailyCrosswordGame,
  prepareDailyCrossword,
  startDailyCrossword,
  prepareDailyMiniCrossword,
  startDailyMiniCrossword,
  prepareThemedCrossword,
  startPreparedThemedCrossword,
  cancelPreparedThemedCrossword,
  getStarterCrossword,
  publishStarterCrosswordFromSession,
  ...CrosswordGameLogic,
};
