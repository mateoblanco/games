import { generateText } from 'ai';
import { Difficulty, Language } from "../types";
import { TriviaQuestionsSchema, TriviaQuestionsType } from '@/types/trivia';
import { createGenerateTextConfig } from '../helpers';
import { logUsage } from '../costs';
import { Config } from './config';
import { DAILY_TRIVIA_SYSTEM_PROMPT, TRIVIA_SYSTEM_PROMPT } from './prompts';

const getDailyTriviaQuestions = async (params: {
    difficulty: Difficulty,
    language: Language,
}): Promise<TriviaQuestionsType> => {

    const prompt = `Difficulty: ${params.difficulty}\nLanguage: ${params.language}`

    try {
        const triviaResponse = await generateText(createGenerateTextConfig({
            systemPrompt: DAILY_TRIVIA_SYSTEM_PROMPT,
            prompt: prompt,
            schema: TriviaQuestionsSchema,
            options: Config.aiConfig,
        }))

        logUsage("DailyTrivia", Config.aiConfig.model, triviaResponse.usage);

        return triviaResponse.output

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
}): Promise<TriviaQuestionsType> => {

    const prompt = `Topic: ${params.topic}\nDifficulty: ${params.difficulty}\nLanguage: ${params.language}`

    try {
        const triviaResponse = await generateText(createGenerateTextConfig({
            systemPrompt: TRIVIA_SYSTEM_PROMPT,
            prompt: prompt,
            schema: TriviaQuestionsSchema,
            options: Config.aiConfig,
        }))

        logUsage("Trivia", Config.aiConfig.model, triviaResponse.usage);

        return triviaResponse.output

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(error)
        throw new Error(`Failed to generate trivia questions: ${errorMessage}`);
    }
};


const getThemedTrivia = async (topic: string, difficulty: Difficulty, locale: string) => {
    const language = locale === 'es' ? Language.Spanish : Language.English;

    const trivia = await getTriviaQuestions({
        topic,
        difficulty: difficulty,
        language: language,
    });
    return trivia;
}

const getDailyTrivia = async (locale: string) => {
    const language = locale === 'es' ? Language.Spanish : Language.English;

    const trivia = await getDailyTriviaQuestions({
        difficulty: Config.defaultDifficulty,
        language: language,
    });
    return trivia;
}

export const TriviaLogic = {
    getThemedTrivia,
    getDailyTrivia,
}
