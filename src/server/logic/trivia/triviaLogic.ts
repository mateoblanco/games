import { generateText, Output } from 'ai';
import { Prisma } from '@prisma/client';
import z from 'zod';
import { gamesConfig } from '@/config/games';
import { Difficulty, Language, TopicCategory, TopicCategorySchema } from "../types";
import { createGenerateTextConfig, reasoningProviderOptions } from '../helpers';
import { createAiUsageTracker, createEmptyAiUsageSnapshot, type AiUsageTracker } from '../costs';
import { Config } from './config';
import { DAILY_TRIVIA_SYSTEM_PROMPT } from './prompts/dailyTriviaPrompt';
import { TRIVIA_SYSTEM_PROMPT } from './prompts/themedTriviaPrompt';
import { BRIEF_PROMPT } from '@/server/logic/common/topicBrief/briefPrompt';
import { GeneratedTriviaQuestionsSchema, GeneratedTriviaQuestionsType, TriviaBrief, TriviaBriefSchema, TriviaQuestionsSchema, TriviaQuestionsType } from './types';
import { createTriviaGameLogic } from './triviaGameLogic';
import { SharedGameRepository, TriviaSessionRepository } from '@/server/dataRepository';
import {
    ConflictDomainError,
    DailyAlreadyPlayedDomainError,
    InternalDomainError,
    NotFoundDomainError,
    SessionNotOwnedDomainError,
} from '@/server/domain/errors';
import { toTriviaSnapshot } from './utils';
import { resolveDailyDifficulty } from '@/server/logic/dailyDifficulty';
import { containsBannedWord } from '../common/topicBrief/badWordsChecker';
import { normalizeTopicAlias } from '../common/topicBrief/topicAliases';
import { buildTriviaContentMetadata, readTriviaContentMetadata } from '../contentMetadata';
import { createDailySeed, shuffleWithSeed } from '../seed';
import { isGuestActorId } from '@/server/auth/guest';
import {
    assertGuestThemedPrepareIpLimit,
    clearGuestThemedPreparedGame,
    consumeGuestThemedTrialReservation,
    registerGuestThemedPreparedGame,
    releaseGuestThemedTrialReservation,
    reserveGuestThemedTrial,
    revertConsumedGuestThemedTrial,
    supersedeGuestThemedPreparedGame,
} from '@/server/auth/guestThemedTrial';
import { assertThemedGenerationQuota } from '../common/planQuota';
import { EnvHelper } from '@/utils/EnvHelper';
import { serializeTriviaPublicConfig } from '@/server/logic/publicGameConfig';
import {
    acquirePreparedThemedTriviaGameStartLock,
    deletePreparedThemedTriviaGame,
    readPreparedThemedTriviaGame,
    releasePreparedThemedTriviaGameStartLock,
    storePreparedThemedTriviaGame,
} from '@/server/logic/preparedThemedGameStore';
import {
    buildDailyGenerationGateKey,
    buildThemedGenerationGateKey,
    createThemedGenerationCancellationWatcher,
    registerLatestThemedGenerationRequest,
    withDailyGenerationGate,
    withThemedGenerationGate,
} from '@/server/security/daily-generation-gate';

const DAILY_TRIVIA_GATE_WAIT_TIMEOUT_MS = 45_000;
const THEMED_TRIVIA_GATE_WAIT_TIMEOUT_MS = 45_000;
const DEFAULT_TRIVIA_SESSION_TIMER: TriviaSessionRepository.TriviaSessionTimer = {
    active: false,
    mode: "countdown",
    seconds: 20,
};
const toDateKey = (value: Date): string => value.toISOString().slice(0, 10);
const toGateTopicSegment = (value: string): string =>
    value.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");

const asJsonRecord = (value: Prisma.JsonValue | null | undefined): Prisma.JsonObject =>
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Prisma.JsonObject)
      : {};

const logTriviaGenerationEvent = (
    event: string,
    details: Record<string, unknown>,
): void => {
    console.info("[trivia_generation]", {
        event,
        ...details,
    });
};

const toAbortReason = (abortSignal?: AbortSignal): Error | null => {
    if (!abortSignal?.aborted) {
        return null;
    }

    if (abortSignal.reason instanceof Error) {
        return abortSignal.reason;
    }

    return new Error("This operation was aborted");
};

type DailyGameRecord = NonNullable<Awaited<ReturnType<typeof SharedGameRepository.findDailyGameByKey>>>;
type EnsuredDailyTriviaGameResult =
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

const getTopicBrief = async (
    topic: string,
    usageTracker?: AiUsageTracker,
    abortSignal?: AbortSignal,
): Promise<TriviaBrief> => {
    const topicAnalysisModel = gamesConfig.trivia.ai.auxiliaryModels?.topicAnalysis ?? gamesConfig.trivia.ai.model;
    const topicAnalysisTemperature = gamesConfig.trivia.ai.auxiliaryTemperatures?.topicAnalysis ?? 0;
    const startedAt = Date.now();

    try {
        const response = await generateText({
            model: topicAnalysisModel,
            system: BRIEF_PROMPT,
            prompt: `Topic: ${topic}`,
            temperature: topicAnalysisTemperature,
            providerOptions: reasoningProviderOptions(gamesConfig.trivia.ai.auxiliaryReasoningEfforts?.topicAnalysis),
            abortSignal,
            output: Output.object({
                schema: TriviaBriefSchema,
            }),
        });

        usageTracker?.record("TriviaTopicBrief", topicAnalysisModel, response.usage, Date.now() - startedAt);

        logTriviaGenerationEvent("topic_brief_completed", {
            topic,
            model: topicAnalysisModel,
            duration_ms: Date.now() - startedAt,
            is_valid: response.output.isValid,
            normalized_topic: response.output.normalizedTopic,
        });

        return response.output;
    } catch (error) {
        const abortReason = toAbortReason(abortSignal);
        logTriviaGenerationEvent("topic_brief_failed", {
            topic,
            model: topicAnalysisModel,
            duration_ms: Date.now() - startedAt,
            error: abortReason?.message ?? (error instanceof Error ? error.message : "Unknown error"),
        });

        if (abortReason) {
            throw abortReason;
        }

        throw error;
    }
};

const withTriviaIds = (trivia: GeneratedTriviaQuestionsType): TriviaQuestionsType => ({
    questions: trivia.questions.map((question) => ({
        ...question,
        id: crypto.randomUUID(),
        answers: question.answers.map((answer) => ({
            ...answer,
            id: crypto.randomUUID(),
        })),
    })),
});

const ALL_CATEGORIES = TopicCategorySchema.options;
const DAILY_TRIVIA_CATEGORY_COUNT = gamesConfig.trivia.generation.dailyCategoryCount;
const DAILY_TRIVIA_QUESTIONS_PER_CATEGORY = gamesConfig.trivia.generation.dailyQuestionsPerCategory;

export function getRandomCategories(count:number) {

  const shuffled = [...ALL_CATEGORIES];

  // Fisher-Yates shuffle
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, count);
}

const buildTriviaHistoryContext = (params: { history: unknown[] }) => {
  const recentCategorySets = params.history
    .map((item) => readTriviaContentMetadata(item).categories ?? [])
    .filter((categories) => categories.length > 0);

  const recentAnswersToAvoid = Array.from(
    new Set(
      params.history.flatMap((item) => readTriviaContentMetadata(item).correctAnswers ?? [])
    )
  ).slice(0, 36);

  return {
    recentCategorySets,
    recentAnswersToAvoid,
  };
};

const getSeededDailyTriviaCategories = (params: {
  count: number;
  seed: string;
  recentCategorySets: string[][];
}) => {
  const seededOrder = shuffleWithSeed(ALL_CATEGORIES, params.seed);
  const recentCounts = new Map<string, number>();

  params.recentCategorySets.forEach((categories) => {
    categories.forEach((category) => {
      recentCounts.set(category, (recentCounts.get(category) ?? 0) + 1);
    });
  });

  return seededOrder
    .map((category, index) => ({
      category,
      index,
      recentCount: recentCounts.get(category) ?? 0,
    }))
    .sort((a, b) => {
      if (a.recentCount !== b.recentCount) {
        return a.recentCount - b.recentCount;
      }

      return a.index - b.index;
    })
    .slice(0, params.count)
    .map((entry) => entry.category);
};

const getDailyTriviaQuestions = async (params: {
    difficulty: Difficulty,
    language: Language,
    seed: string,
    categories: string[],
    recentCategorySets?: string[][],
    recentAnswersToAvoid?: string[],
    usageTracker?: AiUsageTracker,
}): Promise<TriviaQuestionsType> => {
    const prompt = [
      `Difficulty: ${params.difficulty}`,
      `Language: ${params.language}`,
      `Seed: ${params.seed}`,
      `Categories: ${params.categories.join(', ')}`,
      `Questions Per Category: ${DAILY_TRIVIA_QUESTIONS_PER_CATEGORY}`,
      params.recentCategorySets && params.recentCategorySets.length > 0
        ? `Recent Category Sets To Avoid Repeating Too Closely: ${JSON.stringify(params.recentCategorySets)}`
        : undefined,
      params.recentAnswersToAvoid && params.recentAnswersToAvoid.length > 0
        ? `Recent Correct Answers To Avoid Reusing If Possible: ${JSON.stringify(params.recentAnswersToAvoid)}`
        : undefined,
    ].filter(Boolean).join('\n');

    try {
        const triviaResponse = await generateText(createGenerateTextConfig({
            systemPrompt: DAILY_TRIVIA_SYSTEM_PROMPT,
            prompt: prompt,
            schema: GeneratedTriviaQuestionsSchema,
            options: Config.aiConfig,
        }))

        params.usageTracker?.record("DailyTrivia", Config.aiConfig.model, triviaResponse.usage);

        return withTriviaIds(triviaResponse.output)

    } catch (error) {
        console.error(error)
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        throw new Error(`Failed to generate daily trivia questions: ${errorMessage}`);
    }
};

const getTriviaQuestions = async (params: {
    topic: string,
    difficulty: Difficulty,
    language: Language,
    brief: TriviaBrief,
    recentAnswersToAvoid?: string[],
    usageTracker?: AiUsageTracker,
    abortSignal?: AbortSignal,
}): Promise<TriviaQuestionsType> => {

    const prompt = [
      `Topic: ${params.topic}`,
      `Difficulty: ${params.difficulty}`,
      `Language: ${params.language}`,
      `Topic Brief: ${JSON.stringify(params.brief)}`,
      params.recentAnswersToAvoid && params.recentAnswersToAvoid.length > 0
        ? `Prior Same-Topic Correct Answers To Avoid Reusing If Possible: ${JSON.stringify(params.recentAnswersToAvoid)}`
        : undefined,
    ].filter(Boolean).join('\n');

    const startedAt = Date.now();

    try {
        const triviaResponse = await generateText(createGenerateTextConfig({
            systemPrompt: TRIVIA_SYSTEM_PROMPT({ brief: params.brief }),
            prompt: prompt,
            schema: GeneratedTriviaQuestionsSchema,
            options: Config.aiConfig,
            abortSignal: params.abortSignal,
        }))

        params.usageTracker?.record("Trivia", Config.aiConfig.model, triviaResponse.usage, Date.now() - startedAt);

        logTriviaGenerationEvent("trivia_questions_completed", {
            topic: params.topic,
            difficulty: params.difficulty,
            language: params.language,
            model: String(Config.aiConfig.model),
            duration_ms: Date.now() - startedAt,
            question_count: triviaResponse.output.questions.length,
        });

        return withTriviaIds(triviaResponse.output)

    } catch (error) {
        const abortReason = toAbortReason(params.abortSignal);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        logTriviaGenerationEvent("trivia_questions_failed", {
            topic: params.topic,
            difficulty: params.difficulty,
            language: params.language,
            model: String(Config.aiConfig.model),
            duration_ms: Date.now() - startedAt,
            error: abortReason?.message ?? errorMessage,
        });

        if (abortReason) {
            throw abortReason;
        }

        console.error(error)
        throw new Error(`Failed to generate trivia questions: ${errorMessage}`);
    }
};

const prepareThemedTrivia = async (params: {
    actorId: string;
    clerkUserId: string | null;
    ip: string | null;
    topic: string;
    difficulty: Difficulty;
    locale: string;
  }) => {
    const normalizedTopic = normalizeTopicAlias(params.topic);

    if (!normalizedTopic) {
        throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
    }

    if (containsBannedWord(normalizedTopic)) {
        throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
    }

    const language = params.locale === 'es' ? Language.Spanish : Language.English;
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
      gameType: "TRIVIA",
    });

    return withThemedGenerationGate({
      gateKey: buildThemedGenerationGateKey({
        userId: persistentUser?.id ?? params.actorId,
        gameType: 'TRIVIA',
        dateKey: toDateKey(quotaDate),
        requestFingerprint: JSON.stringify({
          topic: toGateTopicSegment(normalizedTopic),
          difficulty: params.difficulty,
          locale: params.locale,
        }),
      }),
      waitTimeoutMs: THEMED_TRIVIA_GATE_WAIT_TIMEOUT_MS,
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
              gameType: "TRIVIA",
            });
            reservedGuestTrial = true;
          } else if (persistentUser) {
            await assertThemedGenerationQuota({
              userId: persistentUser.id,
              planTier: persistentUser.planTier,
              gameType: 'TRIVIA',
              now: quotaDate,
            });
          }

          await cancellationWatcher.failIfSuperseded();

          const usageTracker = createAiUsageTracker();
          const generationStartedAt = Date.now();
          const brief = await getTopicBrief(normalizedTopic, usageTracker, cancellationWatcher.abortSignal);

          if (!brief.isValid) {
              throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
          }

          await cancellationWatcher.failIfSuperseded();

          const recentSessions = persistentUser
            ? await SharedGameRepository.findRecentThemedSessionMetadata({
                userId: persistentUser.id,
                gameType: 'TRIVIA',
                locale: params.locale,
                topic: normalizedTopic,
                limit: 5,
              })
            : [];
          const recentAnswersToAvoid = buildTriviaHistoryContext({
            history: recentSessions.map((session) => session.contentMetadataJson),
          }).recentAnswersToAvoid;

          await cancellationWatcher.failIfSuperseded();

          const trivia = await getTriviaQuestions({
              topic: normalizedTopic,
              difficulty: params.difficulty,
              language: language,
              brief: brief,
              recentAnswersToAvoid,
              usageTracker,
              abortSignal: cancellationWatcher.abortSignal,
          });
          const contentMetadata = buildTriviaContentMetadata({
            model: String(Config.aiConfig.model),
            difficulty: params.difficulty,
            category: brief.category as TopicCategory,
            questions: trivia.questions,
            generationDurationMs: Date.now() - generationStartedAt,
          });

          await cancellationWatcher.failIfSuperseded();

          const preparedToken = await storePreparedThemedTriviaGame({
            actorId: params.actorId,
            locale: params.locale,
            topic: normalizedTopic,
            difficulty: params.difficulty,
            aiUsageSnapshot: usageTracker.summary(),
            contentMetadataJson: contentMetadata,
            questions: trivia.questions,
          });
          await registerGuestThemedPreparedGame({
            actorId: params.actorId,
            gameType: "TRIVIA",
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

const startPreparedThemedTrivia = async (params: {
    actorId: string;
    clerkUserId: string | null;
    preparedToken: string;
    timer: {
      active: boolean;
      mode: "countdown";
      seconds: number;
    };
    powerUps: TriviaSessionRepository.TriviaSessionPowerUpsState;
}) => {
    const isGuest = !params.clerkUserId || isGuestActorId(params.actorId);
    const preparedGame = await readPreparedThemedTriviaGame(params.preparedToken);
    if (!preparedGame || preparedGame.actorId !== params.actorId) {
      throw new ConflictDomainError("Prepared themed trivia is no longer available", "PREPARED_GAME_EXPIRED");
    }

    const startLockToken = await acquirePreparedThemedTriviaGameStartLock(params.preparedToken);
    if (!startLockToken) {
      throw new ConflictDomainError("Prepared themed trivia is no longer available", "PREPARED_GAME_EXPIRED");
    }

    try {
      const lockedPreparedGame = await readPreparedThemedTriviaGame(params.preparedToken);
      if (!lockedPreparedGame || lockedPreparedGame.actorId !== params.actorId) {
        throw new ConflictDomainError("Prepared themed trivia is no longer available", "PREPARED_GAME_EXPIRED");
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
          gameType: "TRIVIA",
        });
        guestTrialConsumed = true;
      }

      try {
        const { sessionId, session } = await TriviaSessionRepository.createSession({
          userId: params.actorId,
          locale: lockedPreparedGame.locale,
          mode: "themed",
          timer: params.timer,
          questions: lockedPreparedGame.questions,
          powerUps: params.powerUps,
        });

        if (persistentUser) {
          await SharedGameRepository.createPersistentSession({
            sessionId,
            userId: persistentUser.id,
            gameType: "TRIVIA",
            mode: "THEMED",
            locale: lockedPreparedGame.locale,
            topic: lockedPreparedGame.topic,
            contentMetadataJson: {
              ...lockedPreparedGame.contentMetadataJson,
              sessionConfig: serializeTriviaPublicConfig({
                timer: params.timer,
                powerUps: params.powerUps,
              }),
            },
            aiUsageSnapshot: lockedPreparedGame.aiUsageSnapshot,
          });
        }

        await deletePreparedThemedTriviaGame(params.preparedToken);

        return toTriviaSnapshot(sessionId, session);
      } catch (error) {
        if (guestTrialConsumed) {
          await revertConsumedGuestThemedTrial(params.actorId);
        }

        throw error;
      }
    } finally {
      await releasePreparedThemedTriviaGameStartLock(params.preparedToken, startLockToken);
    }
};

const cancelPreparedThemedTrivia = async (params: {
    actorId: string;
    preparedToken: string;
}) => {
    const preparedGame = await readPreparedThemedTriviaGame(params.preparedToken);

    if (!preparedGame || preparedGame.actorId !== params.actorId) {
      return { success: false };
    }

    await deletePreparedThemedTriviaGame(params.preparedToken);

    if (isGuestActorId(params.actorId)) {
      await clearGuestThemedPreparedGame({
        actorId: params.actorId,
        preparedToken: params.preparedToken,
      });
      await releaseGuestThemedTrialReservation(params.actorId);
    }

    return { success: true };
};

const getStarterTrivia = async (params: {
    userId: string;
    slug: string;
    locale: string;
    powerUps: TriviaSessionRepository.TriviaSessionPowerUpsState;
}) => {
    const starterGame = await SharedGameRepository.findStarterGameBySlug({
      gameType: "TRIVIA",
      locale: params.locale,
      slug: params.slug,
    });

    if (!starterGame) {
      throw new NotFoundDomainError("Starter trivia game not found");
    }

    const parsedDifficulty = z.nativeEnum(Difficulty).safeParse(starterGame.difficulty);
    if (!parsedDifficulty.success) {
      throw new InternalDomainError("Invalid starter trivia difficulty");
    }

    const parsedTrivia = TriviaQuestionsSchema.safeParse(starterGame.payloadJson);
    if (!parsedTrivia.success) {
      throw new InternalDomainError("Invalid starter trivia payload");
    }

    const { sessionId, session } = await TriviaSessionRepository.createSession({
      userId: params.userId,
      locale: params.locale,
      mode: "starter",
      timer: DEFAULT_TRIVIA_SESSION_TIMER,
      questions: parsedTrivia.data.questions,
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
        gameType: "TRIVIA",
        mode: "STARTER",
        locale: params.locale,
        starterGameId: starterGame.id,
        topic: starterGame.topic,
        contentMetadataJson: starterGame.metadataJson as Prisma.InputJsonValue,
      });
    }

    return {
      ...toTriviaSnapshot(sessionId, session),
      difficulty: parsedDifficulty.data,
    };
};

const publishStarterTriviaFromSession = async (params: {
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

    const session = await TriviaSessionRepository.getSession(params.sessionId);
    if (!session) {
      throw new NotFoundDomainError("Trivia session not found");
    }

    if (!TriviaSessionRepository.isSessionOwnedByUser(session, params.userId)) {
      throw new SessionNotOwnedDomainError("This trivia session does not belong to the current user");
    }

    const payload = {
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
    };

    const parsedPayload = TriviaQuestionsSchema.safeParse(payload);
    if (!parsedPayload.success) {
      throw new InternalDomainError("Unable to publish starter trivia from the current session");
    }

    const persistedSession = await SharedGameRepository.findPersistedSessionMetadata(params.sessionId);
    const persistedMetadata = readTriviaContentMetadata(persistedSession?.contentMetadataJson);
    const starterCategory = persistedMetadata.category ?? null;

    const metadata = buildTriviaContentMetadata({
      model: "starter_session_publish",
      difficulty: params.difficulty,
      category: starterCategory,
      questions: parsedPayload.data.questions,
      generationDurationMs: persistedMetadata.generationDurationMs,
    });

    const starterGame = await SharedGameRepository.createOrUpdateStarterGame({
      gameType: "TRIVIA",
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
      gameType: "TRIVIA" as const,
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



const ensureDailyTriviaGame = async (params: {
    locale: string;
    dailyDate?: string;
    allowGenerateIfMissing: boolean;
}): Promise<EnsuredDailyTriviaGameResult> => {
    const language = params.locale === 'es' ? Language.Spanish : Language.English;
    const selectedDailyDate = parseDailyDate(params.dailyDate);
    if (params.dailyDate && !selectedDailyDate) {
        throw new InternalDomainError("Invalid daily trivia date");
    }

    const dailyDate = selectedDailyDate ?? SharedGameRepository.getTodayUtcDate();
    const seed = createDailySeed({
      gameType: 'TRIVIA',
      locale: params.locale,
      dailyDate,
    });

    let dailyGame = await SharedGameRepository.findDailyGameByKey({
        gameType: 'TRIVIA',
        locale: params.locale,
        dailyDate,
    });
    let aiUsageSnapshot = createEmptyAiUsageSnapshot();
    const dailyDifficulty = resolveDailyDifficulty({
        gameType: 'TRIVIA',
        dailyDate,
    });

    if (!dailyGame) {
        if (!params.allowGenerateIfMissing) {
          return {
            available: false as const,
            locale: params.locale,
            dailyDate: toDateKey(dailyDate),
            created: false as const,
          };
        }
        let created = false;
        dailyGame = await withDailyGenerationGate({
          gateKey: buildDailyGenerationGateKey({
            gameType: 'TRIVIA',
            locale: params.locale,
            dateKey: toDateKey(dailyDate),
          }),
          waitTimeoutMs: DAILY_TRIVIA_GATE_WAIT_TIMEOUT_MS,
          findExisting: () => SharedGameRepository.findDailyGameByKey({
            gameType: 'TRIVIA',
            locale: params.locale,
            dailyDate,
          }),
          generate: async () => {
            const existingDailyGame = await SharedGameRepository.findDailyGameByKey({
              gameType: 'TRIVIA',
              locale: params.locale,
              dailyDate,
            });
            if (existingDailyGame) {
              return existingDailyGame;
            }
            created = true;

            const recentDailyGames = await SharedGameRepository.findRecentDailyGameMetadata({
              gameType: 'TRIVIA',
              locale: params.locale,
              beforeDailyDate: dailyDate,
              limit: 7,
            });
            const historyContext = buildTriviaHistoryContext({
              history: recentDailyGames.map((dailyGameRow) => dailyGameRow.metadataJson),
            });
            const seededCategories = getSeededDailyTriviaCategories({
              count: DAILY_TRIVIA_CATEGORY_COUNT,
              seed,
              recentCategorySets: historyContext.recentCategorySets,
            });
            const usageTracker = createAiUsageTracker();
            const generationStartedAt = Date.now();
            const trivia = await getDailyTriviaQuestions({
                difficulty: dailyDifficulty,
                language: language,
                seed,
                categories: seededCategories,
                recentCategorySets: historyContext.recentCategorySets,
                recentAnswersToAvoid: historyContext.recentAnswersToAvoid,
                usageTracker,
            });
            const contentMetadata = buildTriviaContentMetadata({
              model: String(Config.aiConfig.model),
              difficulty: dailyDifficulty,
              questions: trivia.questions,
              generationDurationMs: Date.now() - generationStartedAt,
            });
            aiUsageSnapshot = usageTracker.summary();
            return SharedGameRepository.createDailyGame({
                gameType: 'TRIVIA',
                locale: params.locale,
                dailyDate,
                payloadJson: trivia,
                metadataJson: {
                    source: 'daily_trivia',
                    locale: params.locale,
                    seed,
                    generatedAt: new Date().toISOString(),
                    aiUsage: aiUsageSnapshot,
                    ...contentMetadata,
                },
            });
          },
        });

        return {
            available: true as const,
            locale: params.locale,
            dailyDate: toDateKey(dailyDate),
            dailyGame,
            aiUsageSnapshot,
            difficulty: dailyDifficulty,
            created,
        };
    }

    return {
        available: true as const,
        locale: params.locale,
        dailyDate: toDateKey(dailyDate),
        dailyGame,
        aiUsageSnapshot,
        difficulty: dailyDifficulty,
        created: false,
    };
};

const prepareDailyTrivia = async (params: {
    userId: string;
    locale: string;
    dailyDate?: string;
}) => {
    const isGuest = isGuestActorId(params.userId);

    const ensuredDailyGame = await ensureDailyTriviaGame({
        locale: params.locale,
        dailyDate: params.dailyDate,
        allowGenerateIfMissing: !isGuest || !gamesConfig.trivia.access.guestDailyUnavailableWhenMissingContent,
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

const startDailyTrivia = async (params: {
    userId: string;
    locale: string;
    timer: {
      active: boolean;
      mode: "countdown";
      seconds: number;
    };
    powerUps: TriviaSessionRepository.TriviaSessionPowerUpsState;
    dailyDate?: string;
}) => {
    const isGuest = isGuestActorId(params.userId);

    const persistentUser = isGuest
      ? null
      : await SharedGameRepository.upsertUser({
          clerkUserId: params.userId,
          preferredLocale: params.locale,
        });

    const ensuredDailyGame = await ensureDailyTriviaGame({
        locale: params.locale,
        dailyDate: params.dailyDate,
        allowGenerateIfMissing: !isGuest || !gamesConfig.trivia.access.guestDailyUnavailableWhenMissingContent,
    });

    if (!ensuredDailyGame.available) {
        throw new ConflictDomainError("Daily trivia is not available");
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

    const parsedTrivia = TriviaQuestionsSchema.safeParse(ensuredDailyGame.dailyGame.payloadJson);
    if (!parsedTrivia.success) {
        throw new InternalDomainError('Invalid persisted daily trivia payload');
    }

    const { sessionId, session } = await TriviaSessionRepository.createSession({
        userId: params.userId,
        locale: params.locale,
        mode: 'daily',
        timer: params.timer,
        questions: parsedTrivia.data.questions,
        powerUps: params.powerUps,
    });

    if (persistentUser) {
      await SharedGameRepository.createPersistentSession({
          sessionId,
          userId: persistentUser.id,
          gameType: 'TRIVIA',
          mode: 'DAILY',
          locale: params.locale,
          dailyGameId: ensuredDailyGame.dailyGame.id,
          contentMetadataJson: {
            ...asJsonRecord(ensuredDailyGame.dailyGame.metadataJson),
            sessionConfig: serializeTriviaPublicConfig({
              timer: params.timer,
              powerUps: params.powerUps,
            }),
          },
          aiUsageSnapshot: ensuredDailyGame.aiUsageSnapshot,
      });
    }

    return {
        locale: params.locale,
        dailyDate: ensuredDailyGame.dailyDate,
        ...toTriviaSnapshot(sessionId, session),
        difficulty: ensuredDailyGame.difficulty,
    };
};

const TriviaGameLogic = createTriviaGameLogic();

export const TriviaLogic = {
    ensureDailyTriviaGame,
    prepareDailyTrivia,
    startDailyTrivia,
    prepareThemedTrivia,
    startPreparedThemedTrivia,
    cancelPreparedThemedTrivia,
    getStarterTrivia,
    publishStarterTriviaFromSession,
    ...TriviaGameLogic,
}
