import { generateText, Output } from 'ai';
import { Difficulty, Language } from "../types";
import { createGenerateTextConfig } from '../helpers';
import { logUsage } from '../costs';
import { Config } from './config';
import { DAILY_TRIVIA_SYSTEM_PROMPT } from './prompts/dailyTriviaPrompt';
import { TRIVIA_SYSTEM_PROMPT } from './prompts/themedTriviaPrompt';
import { TRIVIA_BRIEF_PROMPT } from './prompts/briefPrompt';
import { GeneratedTriviaQuestionsSchema, GeneratedTriviaQuestionsType, TriviaBrief, TriviaBriefSchema, TriviaQuestionsType } from './types';


const getTopicBrief = async (topic: string): Promise<TriviaBrief> => {
    const { output } = await generateText({
      model: 'openai/gpt-4o-mini',
      system: TRIVIA_BRIEF_PROMPT,
      prompt: `Topic: ${topic}`,
      temperature: 0,
      output: Output.object({
        schema: TriviaBriefSchema,
      }),
    });
    console.log("topic brief: ", output);
    return output;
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

const getDailyTriviaQuestions = async (params: {
    difficulty: Difficulty,
    language: Language,
}): Promise<TriviaQuestionsType> => {

    const prompt = `Difficulty: ${params.difficulty}\nLanguage: ${params.language}`

    try {
        const triviaResponse = await generateText(createGenerateTextConfig({
            systemPrompt: DAILY_TRIVIA_SYSTEM_PROMPT,
            prompt: prompt,
            schema: GeneratedTriviaQuestionsSchema,
            options: Config.aiConfig,
        }))

        logUsage("DailyTrivia", Config.aiConfig.model, triviaResponse.usage);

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
}): Promise<TriviaQuestionsType> => {

    const prompt = `Topic: ${params.topic}\nDifficulty: ${params.difficulty}\nLanguage: ${params.language}\nTopic Brief: ${JSON.stringify(params.brief)}`

    try {
        const triviaResponse = await generateText(createGenerateTextConfig({
            systemPrompt: TRIVIA_SYSTEM_PROMPT({ brief: params.brief }),
            prompt: prompt,
            schema: GeneratedTriviaQuestionsSchema,
            options: Config.aiConfig,
        }))

        logUsage("Trivia", Config.aiConfig.model, triviaResponse.usage);

        return withTriviaIds(triviaResponse.output)

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(error)
        throw new Error(`Failed to generate trivia questions: ${errorMessage}`);
    }
};


const getThemedTrivia = async (topic: string, difficulty: Difficulty, locale: string) => {
    const language = locale === 'es' ? Language.Spanish : Language.English;
    const brief = await getTopicBrief(topic);

    const trivia = await getTriviaQuestions({
        topic,
        difficulty: difficulty,
        language: language,
        brief: brief,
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
