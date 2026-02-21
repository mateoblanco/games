import { generateText, Output } from 'ai';
import { ClueEntriesSchema, ClueEntriesType, TopicCapacity, TopicCapacitySchema, TopicCategory, TopicClassifierSchema, WordsSchema, WordsType } from './types';


import { annotatePuzzle, getCrossword } from '../../lib/crosswordGenerator';
import { DAILY_CLUE_SYSTEM_PROMPT, FILL_CLUE_SYSTEM_PROMPT, THEMED_CLUE_SYSTEM_PROMPT } from './prompts';
import { Difficulty, Language } from '../types';
import { createGenerateTextConfig } from '../helpers';
import { logUsage } from '../costs';
import { Config } from './config';
import { THEME_WORDS_FILL_PROMPT, THEME_WORDS_PROMPT } from './prompts/wordsPrompt';
import { THEME_CLUES_PROMPT } from './prompts/cluesPrompt';
import { TOPIC_CLASSIFIER_SYSTEM_PROMPT } from './prompts/categoryPrompt';
import { TOPIC_CAPACITY_PROMPT } from './prompts/topicCapacity';

const deduplicateWords = (words: string[]): string[] => {
  const seen = new Set<string>();
  return words.filter((word) => {
    const key = word.toUpperCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const deduplicateEntries = (entries: { word: string; clue: string }[]): { word: string; clue: string }[] => {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const key = entry.word.toUpperCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};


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

const getTopicCapacity = async (topic: string): Promise<TopicCapacity> => {
  const { output } = await generateText({
    model: "openai/gpt-4o-mini",
    system: TOPIC_CAPACITY_PROMPT,
    prompt: `Topic: ${topic}`,
    temperature: 0,
    output: Output.object({
      schema: TopicCapacitySchema,
    }),
  });

  return output.capacity as TopicCapacity;
}

const getTopicCategory = async (topic: string): Promise<TopicCategory> => {

  const { output } = await generateText({
    model: "openai/gpt-4o-mini",
    system: TOPIC_CLASSIFIER_SYSTEM_PROMPT,
    prompt: `Topic: ${topic}`,
    temperature: 0,
    output: Output.object({
      schema: TopicClassifierSchema,
    }),
  });
  return output.category as TopicCategory;
}


const countMap = {
  [TopicCapacity.LOW]: 30,
  [TopicCapacity.MEDIUM]: 50,
  [TopicCapacity.HIGH]: 70,
};

const getThemedClues = async (params: {
  topic: string,
  category: TopicCategory,
  difficulty: Difficulty,
  language: Language,
  capacity: TopicCapacity,
}): Promise<ClueEntriesType> => {

  
  try {
    const count = countMap[params.capacity];
    const prompt = `Topic: ${params.topic}\nDifficulty: ${params.difficulty}\nLanguage: ${params.language} \nSoft Maximum Entries: ${count}`

    console.log({
      topic: params.topic,
      count: count,
      category: params.category,
      capacity: params.capacity,
      difficulty: params.difficulty,
      language: params.language,
    });
    
    const cluesResponse = await generateText(createGenerateTextConfig({
      systemPrompt: THEME_WORDS_PROMPT({ count: count, category: params.category }),
      prompt: prompt,
      schema: ClueEntriesSchema(count),
      options: Config.aiConfig,
    }))

    console.log("theme words count: ", cluesResponse.output.entries.length);
    console.log("theme words: ", cluesResponse.output.entries.map((entry) => entry.word).join(', '));
    
    logUsage("words", Config.aiConfig.model, cluesResponse.usage);
    
    let fillClues
    if(cluesResponse.output.entries.length < count || params.capacity === TopicCapacity.LOW){
      const differentCount = count - cluesResponse.output.entries.length;

      const fillWordsPrompt = `Topic: ${params.topic}. \nDifficulty: ${params.difficulty}.\nLanguage: ${params.language}. \nCore Entries: ${cluesResponse.output.entries.map((entry) => entry.word).join(', ')}.`
      fillClues = await generateText(createGenerateTextConfig({
        systemPrompt: THEME_WORDS_FILL_PROMPT({ category: params.category }),
        prompt: fillWordsPrompt,
        schema: ClueEntriesSchema(Math.max(differentCount, 30)),
        options: Config.aiConfig,
      }));
        logUsage("fillClues", Config.aiConfig.model, fillClues.usage);
      console.log("fill clues count: ", fillClues.output.entries.length);
      console.log("fill clues: ", fillClues.output.entries.map((entry) => entry.word).join(', '));
    }


    const allClues = [...cluesResponse.output.entries, ...(fillClues?.output.entries ?? [])];
    const dedupedClues = deduplicateEntries(allClues);

    console.log("all clues count (deduped): ", dedupedClues.length);

    return {
      entries: dedupedClues,
    };

  } catch (error) {
    console.error(error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate crossword clues+words: ${errorMessage}`);
  }
};


// const getThemedClues = async (params: {
//   topic: string,
//   difficulty: Difficulty,
//   language: Language,
//   words: WordsType,
// }): Promise<
//   {
//     themeClues: ClueEntriesType;
//   }> => {

//   const prompt = `Topic: ${params.topic}\nDifficulty: ${params.difficulty}\nLanguage: ${params.language}\nWords: ${params.words.entries.join(', ')}`

//   try {
//     const cluesEntries = await generateText(createGenerateTextConfig({
//       systemPrompt: THEME_CLUES_PROMPT(),
//       prompt: prompt,
//       schema: ClueEntriesSchema(params.words.entries.length, 4, 14),
//       options: Config.aiConfig,
//     }));

//     logUsage("CluesEntries", Config.aiConfig.model, cluesEntries.usage);

//     return {
//       themeClues: cluesEntries.output,
//     };
//   } catch (error) {
//     console.error(error)
//     const errorMessage = error instanceof Error ? error.message : 'Unknown error';
//     throw new Error(`Failed to generate crossword words: ${errorMessage}`);
//   }
// };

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
      schema: ClueEntriesSchema(30),
      options: Config.aiConfig,
    }))

    logUsage("CrosswordDailyClues", Config.aiConfig.model, outputThemeClues.usage);

    // const dedupedDaily = deduplicateEntries(outputThemeClues.output.entries);

    return {
      dailyClues: { entries: [] },
    };
  } catch (error) {
    console.error(error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate crossword clues: ${errorMessage}`);
  }
};




const getThemedCrossword = async (topic: string, difficulty: Difficulty, locale: string, isMobile: boolean) => {

  const language = locale === 'es' ? Language.Spanish : Language.English;

  const gridSize = isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength;

  const category = await getTopicCategory(topic);
  const capacity = await getTopicCapacity(topic);

  const clues = await getThemedClues({
    topic,
    difficulty: difficulty,
    language: language,
    category: category,
    capacity: capacity,
  });

  const crossword = await getCrossword({
    words: { entries: clues.entries.map((entry) => entry.word) },
    gridSize: gridSize
  });


  // const clues = await getThemedClues({
  //   topic,
  //   difficulty: difficulty,
  //   language: language,
  //   words: { entries: Array.from(crossword.puzzle!.words) },
  // });

  //Deberia comparar las words vs las words de las clues?

  const clueMap = new Map<string, string>();
  clues.entries.forEach((entry: { word: string; clue: string }) => {
    clueMap.set(entry.word.toUpperCase(), entry.clue);
  });

  const annotations = annotatePuzzle(crossword.puzzle!, clueMap);

  return {
    grid: crossword.grid,
    annotations: annotations,
    puzzleDensity: crossword.puzzleDensity,
  }
};


const getDailyCrossword = async (locale: string, isMobile: boolean) => {
  const language = locale === 'es' ? Language.Spanish : Language.English;

  const maxWordLength = isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength;

  const clues = await getDailyClues({
    difficulty: Config.defaultDifficulty,
    language: language,
    maxWordLength: maxWordLength
  });
  // const themedCrossword = await getCrossword({
  //   clues: {
  //     entries: clues.dailyClues.entries
  //   },
  //   maxWordLength: maxWordLength
  // });
  return null
};

export const CrosswordLogic = {
  getThemedCrossword,
  getDailyCrossword
}
