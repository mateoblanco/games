import { generateText, Output } from 'ai';
import { Difficulty, Language, TopicCategorySchema } from "../types";
import { createGenerateTextConfig } from '../helpers';
import { createAiUsageTracker, createEmptyAiUsageSnapshot, type AiUsageTracker } from '../costs';
import { Config } from './config';
import { DAILY_TRIVIA_SYSTEM_PROMPT } from './prompts/dailyTriviaPrompt';
import { TRIVIA_SYSTEM_PROMPT } from './prompts/themedTriviaPrompt';
import { BRIEF_PROMPT } from '@/server/logic/common/topicBrief/briefPrompt';
import { GeneratedTriviaQuestionsSchema, GeneratedTriviaQuestionsType, TriviaBrief, TriviaBriefSchema, TriviaQuestionsSchema, TriviaQuestionsType } from './types';
import { createTriviaGameLogic } from './triviaGameLogic';
import { SharedGameRepository, TriviaSessionRepository } from '@/server/dataRepository';
import { ConflictDomainError, DailyAlreadyPlayedDomainError, InternalDomainError } from '@/server/domain/errors';
import { toTriviaSnapshot } from './utils';
import { resolveDailyDifficulty } from '@/server/logic/dailyDifficulty';
import { containsBannedWord } from '../common/topicBrief/badWordsChecker';


const getTopicBrief = async (topic: string, usageTracker?: AiUsageTracker): Promise<TriviaBrief> => {
    const response = await generateText({
        model: 'openai/gpt-4o-mini',
        system: BRIEF_PROMPT,
        prompt: `Topic: ${topic}`,
        temperature: 0,
        output: Output.object({
            schema: TriviaBriefSchema,
        }),
    });

    usageTracker?.record("TriviaTopicBrief", 'openai/gpt-4o-mini', response.usage);

    return response.output;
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

export function getRandomCategories(count:number) {

  const shuffled = [...ALL_CATEGORIES];

  // Fisher-Yates shuffle
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled.slice(0, count);
}

const getDailyTriviaQuestions = async (params: {
    difficulty: Difficulty,
    language: Language,
    usageTracker?: AiUsageTracker,
}): Promise<TriviaQuestionsType> => {
    const categories = getRandomCategories(6);
    const prompt = `Difficulty: ${params.difficulty}\nLanguage: ${params.language}\nCategories: ${categories.join(', ')}`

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
    usageTracker?: AiUsageTracker,
}): Promise<TriviaQuestionsType> => {

    const prompt = `Topic: ${params.topic}\nDifficulty: ${params.difficulty}\nLanguage: ${params.language}\nTopic Brief: ${JSON.stringify(params.brief)}`

    try {
        const triviaResponse = await generateText(createGenerateTextConfig({
            systemPrompt: TRIVIA_SYSTEM_PROMPT({ brief: params.brief }),
            prompt: prompt,
            schema: GeneratedTriviaQuestionsSchema,
            options: Config.aiConfig,
        }))

        params.usageTracker?.record("Trivia", Config.aiConfig.model, triviaResponse.usage);

        return withTriviaIds(triviaResponse.output)

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(error)
        throw new Error(`Failed to generate trivia questions: ${errorMessage}`);
    }
};

const getThemedTrivia = async (params: {
    userId: string;
    topic: string;
    difficulty: Difficulty;
    locale: string;
    powerUps: TriviaSessionRepository.TriviaSessionPowerUpsState;
  }) => {
    const normalizedTopic = params.topic.trim();

    if (!normalizedTopic) {
        throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
    }

    if (containsBannedWord(normalizedTopic)) {
        throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
    }

    const language = params.locale === 'es' ? Language.Spanish : Language.English;
    const usageTracker = createAiUsageTracker();
    const brief = await getTopicBrief(normalizedTopic, usageTracker);

    if (!brief.isValid) {
        throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
    }


    const trivia = await getTriviaQuestions({
        topic: normalizedTopic,
        difficulty: params.difficulty,
        language: language,
        brief: brief,
        usageTracker,
    });

    const { sessionId, session } = await TriviaSessionRepository.createSession({
      userId: params.userId,
      locale: params.locale,
      mode: 'themed',
      questions: trivia.questions,
      powerUps: params.powerUps,
    });

    const persistentUser = await SharedGameRepository.upsertUser({
      clerkUserId: params.userId,
      preferredLocale: params.locale,
    });

    await SharedGameRepository.createPersistentSession({
      sessionId,
      userId: persistentUser.id,
      gameType: 'TRIVIA',
      mode: 'THEMED',
      locale: params.locale,
      topic: normalizedTopic,
      aiUsageSnapshot: usageTracker.summary(),
    });

    return toTriviaSnapshot(sessionId, session);
  };



const getDailyTrivia = async (params: {
    userId: string;
    locale: string;
    powerUps: TriviaSessionRepository.TriviaSessionPowerUpsState;
    dailyDate?: string;
}) => {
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

    const language = params.locale === 'es' ? Language.Spanish : Language.English;

    const persistentUser = await SharedGameRepository.upsertUser({
        clerkUserId: params.userId,
        preferredLocale: params.locale,
    });
    const selectedDailyDate = parseDailyDate(params.dailyDate);
    if (params.dailyDate && !selectedDailyDate) {
        throw new InternalDomainError("Invalid daily trivia date");
    }

    const dailyDate = selectedDailyDate ?? SharedGameRepository.getTodayUtcDate();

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
        const usageTracker = createAiUsageTracker();
        const trivia = await getDailyTriviaQuestions({
            difficulty: dailyDifficulty,
            language: language,
            usageTracker,
        });
        aiUsageSnapshot = usageTracker.summary();
        dailyGame = await SharedGameRepository.createDailyGame({
            gameType: 'TRIVIA',
            locale: params.locale,
            dailyDate,
            payloadJson: trivia,
            metadataJson: {
                source: 'daily_trivia',
                locale: params.locale,
                difficulty: dailyDifficulty,
                generatedAt: new Date().toISOString(),
                aiUsage: aiUsageSnapshot,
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

    const parsedTrivia = TriviaQuestionsSchema.safeParse(dailyGame.payloadJson);
    if (!parsedTrivia.success) {
        throw new InternalDomainError('Invalid persisted daily trivia payload');
    }

    const { sessionId, session } = await TriviaSessionRepository.createSession({
        userId: params.userId,
        locale: params.locale,
        mode: 'daily',
        questions: parsedTrivia.data.questions,
        powerUps: params.powerUps,
    });

    await SharedGameRepository.createPersistentSession({
        sessionId,
        userId: persistentUser.id,
        gameType: 'TRIVIA',
        mode: 'DAILY',
        locale: params.locale,
        dailyGameId: dailyGame.id,
        aiUsageSnapshot,
    });

    return {
        ...toTriviaSnapshot(sessionId, session),
        difficulty: dailyDifficulty,
    };
};

const TriviaGameLogic = createTriviaGameLogic();

export const TriviaLogic = {
    getDailyTrivia,
    getThemedTrivia,
    ...TriviaGameLogic,
}
