import { generateText } from 'ai';
import { ClueEntriesSchema, ClueEntriesType, FillEntriesSchema } from './types';
import { getCrossword } from '../../lib/crosswordGenerator';
import { DAILY_CLUE_SYSTEM_PROMPT, FILL_CLUE_SYSTEM_PROMPT, THEMED_CLUE_SYSTEM_PROMPT } from './prompts';
import { Difficulty, Language } from '../types';
import { createGenerateTextConfig } from '../helpers';
import { logUsage } from '../costs';
import { Config } from './config';

// const improveTopicPrompt = async (topic: string) => {
//     const { output } = await generateText({
//         model: "google/gemini-3-flash",
//         system: `You are a professional crossword constructor and clue writer.

// Your task is to improve the topic prompt for a given topic.
// This is the topic that later will be used to generate crossword entries.
// `,
//         prompt: `User's Topic: ${topic}`,
//         output: Output.object({
//             schema: z.object({
//                 improved_topic: z.string(),
//             }),
//         }),
//     });

//     return output.improved_topic;
// }





const getThemedClues = async (params: {
  topic: string,
  difficulty: Difficulty,
  language: Language,
  maxWordLength: number,
}): Promise<
  {
    themeClues: ClueEntriesType;
    fillClues: ClueEntriesType,
  }> => {

  const prompt = `Topic: ${params.topic}\nDifficulty: ${params.difficulty}\nLanguage: ${params.language}`

  try {
    const [outputThemeClues, outputFillClues] = await Promise.all([
      generateText(createGenerateTextConfig({
        systemPrompt: THEMED_CLUE_SYSTEM_PROMPT(params.maxWordLength),
        prompt: prompt,
        schema: ClueEntriesSchema,
        options: Config.aiConfig,
      })),
      generateText(createGenerateTextConfig({
        systemPrompt: FILL_CLUE_SYSTEM_PROMPT(params.maxWordLength),
        prompt: prompt,
        schema: FillEntriesSchema,
        options: Config.aiConfig,
      })),
    ]);

    logUsage("CrosswordThemeClues", Config.aiConfig.model, outputThemeClues.usage);
    logUsage("CrosswordFillClues", Config.aiConfig.model, outputFillClues.usage);

    return {
      themeClues: outputThemeClues.output,
      fillClues: outputFillClues.output,
    };
  } catch (error) {
    console.error(error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate crossword clues: ${errorMessage}`);
  }
};

const getDailyClues = async (params: {
  difficulty: Difficulty,
  language: Language,
  maxWordLength: number,
}): Promise<
  {
    dailyClues: ClueEntriesType;
  }> => {

  const prompt = `Difficulty: ${params.difficulty}\nLanguage: ${params.language}`

  try {
    const outputThemeClues = await generateText(createGenerateTextConfig({
      systemPrompt: DAILY_CLUE_SYSTEM_PROMPT(params.maxWordLength),
      prompt: prompt,
      schema: ClueEntriesSchema,
      options: Config.aiConfig,
    }))

    logUsage("CrosswordDailyClues", Config.aiConfig.model, outputThemeClues.usage);

    return {
      dailyClues: outputThemeClues.output,
    };
  } catch (error) {
    console.error(error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate crossword clues: ${errorMessage}`);
  }
};




const getThemedCrossword = async (topic: string, difficulty: Difficulty, locale: string,isMobile:boolean) => {

  const language = locale === 'es' ? Language.Spanish : Language.English;

  const maxWordLength = isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength;

  const clues = await getThemedClues({
    topic,
    difficulty: difficulty,
    language: language,
    maxWordLength: maxWordLength
  });
  
  const themedCrossword = await getCrossword({
    clues: {
      entries: clues.themeClues.entries
    },
    fillClues: {
      entries: clues.fillClues.entries
    },
    maxWordLength: maxWordLength
  });
  return themedCrossword
};


const getDailyCrossword = async (locale: string,isMobile:boolean) => {
  const language = locale === 'es' ? Language.Spanish : Language.English;

  const maxWordLength = isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength;

  const clues = await getDailyClues({
    difficulty: Config.defaultDifficulty,
    language: language,
    maxWordLength: maxWordLength
  });
  const themedCrossword = await getCrossword({
    clues: {
      entries: clues.dailyClues.entries
    },
    maxWordLength: maxWordLength
  });
  return themedCrossword
};

export const CrosswordLogic = {
  getThemedCrossword,
  getDailyCrossword
}
