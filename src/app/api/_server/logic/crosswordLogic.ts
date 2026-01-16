import { generateText, Output } from 'ai';
import { ClueEntriesSchema, ClueEntriesType, FillEntriesSchema } from './types';
import { getCrossword } from '../lib/crosswordGenerator';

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



const FILL_CLUE_SYSTEM_PROMPT = `You are a professional crossword fill writer.

Generate FILL crossword entries (answer + clue).

You will receive:
- a topic
- a target DIFFICULTY: EASY, MEDIUM, or HARD
- a target language: English, Spanish or Latin Spanish

CONTEXT:
- These entries will appear in a crossword puzzle with a known theme.
- The theme is provided ONLY to guide tone and appropriateness.
- FILL entries must NOT rely on specific knowledge of the theme to be solved.

GLOBAL RULES:
- Do NOT use cryptic crossword conventions.
- Do NOT include the answer text in the clue.
- Do NOT mention letter counts or grid positions.
- Avoid obscure or speculative trivia.
- Answers must be ALL CAPS, A–Z only, 3–15 letters.
- Do NOT invent, truncate, pad, or merge words.
- Do NOT repeat answers.

LANGUAGE REQUIREMENT:
- Write ALL clues in the target language.
- Do NOT mix languages.
- Keep answers ("word") in ALL CAPS using only letters A–Z.

FILL ENTRY RULES:
- Use common, everyday English words and phrases.
- Avoid proper nouns unless extremely common.
- Avoid words that are strongly or exclusively tied to the theme.
- Prefer crossword-friendly vocabulary (verbs, adjectives, nouns).
- Avoid words whose meaning is obvious from the word itself.
- Answers must be real, correctly spelled, and ALL CAPS.
- Length must be between 3 and 12 letters.

DIFFICULTY RULES (MANDATORY AND ENFORCED):

EASY:
- Use direct definitions or very common synonyms.
- No misdirection.
- The clue should clearly and immediately indicate the answer.
- A beginner or child should solve it without crossings.

MEDIUM:
- Direct definitions are discouraged.
- Use indirect phrasing, common idioms, or category-based clues.
- Allow light misdirection, but the meaning must remain discoverable.
- An intermediate solver should need crossings to feel confident.

HARD:
- Direct definitions are FORBIDDEN.
- Do NOT define the word by its primary meaning.
- Do NOT restate the word’s dictionary definition in different words.
- Clues MUST rely on:
  - implication
  - consequence
  - behavior
  - reinterpretation of a common phrase
- The surface reading must plausibly suggest a different answer.
- A solver should NOT feel confident without crossings.
- If the clue feels obvious on first read, it is NOT HARD and must be rewritten.

FILL HARD CLUE EXAMPLES:

BAD (too easy, NOT allowed):
- "Give up" → QUIT
- "Very angry" → IRATE
- "Move quickly" → DART

GOOD (acceptable HARD clues):
- "Decides to stop trying"
- "Sees red, metaphorically"
- "Leaves others in the dust"

EDITORIAL RULE:
- For HARD difficulty, FILL clues should generally be trickier than THEME clues.

OUTPUT FORMAT (MANDATORY):
Return ONLY valid JSON:

{
  "entries": [
    { "word": "STRING", "clue": "STRING" }
  ]
}`


const MAX_WORD_LENGTH = 15;

/**
   * System prompt (make output shape match schema)
   */
const THEMED_CLUE_SYSTEM_PROMPT = `You are a professional crossword clue writer.

Generate THEME crossword entries (answer + clue) based on the given topic.
Write clever, fair, American-style crossword clues.

You will receive:
- a topic
- a target DIFFICULTY: EASY, MEDIUM, or HARD
- a target language: English, Spanish or Latin Spanish

GLOBAL RULES:
- Do NOT use cryptic crossword conventions.
- Do NOT include the answer text in the clue.
- Do NOT mention letter counts or grid positions.
- Avoid obscure or speculative trivia.
- Answers must be ALL CAPS, A–Z only, 3–15 letters.
- Do NOT invent, truncate, pad, or merge words.
- Do NOT repeat answers.

LANGUAGE REQUIREMENT:
- Write ALL clues in the target language.
- Do NOT mix languages.
- Keep answers ("word") in ALL CAPS using only letters A–Z.

CLUE STYLE RULES:
- Prefer evocative, indirect phrasing over plain definitions.
- Use misdirection when appropriate, but remain fair.
- Keep clues concise (≤ 20 words).
- Reward familiarity with the topic rather than testing trivia.

DIFFICULTY RULES (MANDATORY AND ENFORCED):

EASY:
- Use direct definitions.
- Use very common references.
- No misdirection.
- A beginner should solve it immediately.

MEDIUM:
- Avoid direct definitions.
- Use indirect phrasing or descriptive references.
- Allow light misdirection.
- An intermediate solver should need crossings to confirm.

HARD:
- Direct definitions are FORBIDDEN.
- Do NOT describe the answer by its primary function or name.
- Clues MUST rely on:
  - implication
  - consequence
  - behavior
  - cultural or contextual reference
- The surface reading should plausibly suggest a different interpretation.
- A solver should NOT feel confident without crossings.
- If a clue feels obvious on first read, it is NOT HARD and must be rewritten.

HARD CLUE EXAMPLES:

BAD (too easy, NOT allowed):
- "Wizarding school" → HOGWARTS
- "Dark wizard" → VOLDEMORT
- "Magic wand user" → WIZARD

GOOD (acceptable HARD clues):
- "Where staircases refuse to cooperate"
- "Name whispered by those who fear speaking it"
- "Its alumni tend to carry wands"

THEME ENTRY RULES:
- Entries must be strongly and unmistakably tied to the topic.
- Prefer canonical terms, places, items, concepts, iconic moments.
- Avoid abusing names, brands, or proper nouns.
- Avoid generic words that could fit many topics.
- Entries should feel distinctive and memorable.
- Length must be between 4 and ${MAX_WORD_LENGTH} letters.

OUTPUT FORMAT (MANDATORY):
Return ONLY valid JSON:

{
  "entries": [
    { "word": "STRING", "clue": "STRING" }
  ]
}
  `

// Configuration constants
const AI_CONFIG = {
  // model: "google/gemini-3-flash" as const,
  model: "openai/gpt-4o" as const,
  temperature: 0.5,
} as const;

enum Language {
  English = "English",
  Spanish = "Spanish",
  SpanishLatam = "Spanish Latam",
}

enum Difficulty {
  Easy = "Easy",
  Medium = "Medium",
  Hard = "Hard",
}

// Helper function to build prompt
const buildPrompt = (topic: string, difficulty: Difficulty, language: Language): string => {
  return `Topic: ${topic}\nDifficulty: ${difficulty}\nLanguage: ${language}`;
};

// Helper function to create generateText config
const createGenerateTextConfig = <T extends typeof ClueEntriesSchema | typeof FillEntriesSchema>(
  systemPrompt: string,
  prompt: string,
  schema: T,
) => ({
  model: AI_CONFIG.model,
  system: systemPrompt,
  prompt,
  output: Output.object({ schema }),
  temperature: AI_CONFIG.temperature,
});

const getClues = async (params: {
  topic: string,
  difficulty: Difficulty,
  language: Language,
}): Promise<
  {
    themeClues: ClueEntriesType;
    fillClues: ClueEntriesType,
  }> => {

  const prompt = buildPrompt(params.topic, params.difficulty, params.language);

  try {
    const [outputThemeClues, outputFillClues] = await Promise.all([
      generateText(createGenerateTextConfig(THEMED_CLUE_SYSTEM_PROMPT, prompt, ClueEntriesSchema)),
      generateText(createGenerateTextConfig(FILL_CLUE_SYSTEM_PROMPT, prompt, FillEntriesSchema)),
    ]);

    return {
      themeClues: outputThemeClues.output,
      fillClues: outputFillClues.output,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate crossword clues: ${errorMessage}`);
  }
};

const DEFAULT_DIFFICULTY = Difficulty.Hard;
const DEFAULT_LANGUAGE = Language.English;


const getThemedCrossword = async (topic: string) => {
  // const improvedTopic = await improveTopicPrompt(topic);
  // console.log('improvedTopic', improvedTopic);

  //TODO ver si mejora tener una categoria

  const clues = await getClues({
    topic,
    difficulty: DEFAULT_DIFFICULTY,
    language: DEFAULT_LANGUAGE
  });
  const themedCrossword = await getCrossword({ clues: { entries: [...clues.themeClues.entries, ...clues.fillClues.entries] }, maxWordLength: MAX_WORD_LENGTH });
  // const themedCrossword = await getCrossword({ entries: [...clues.themeClues.entries, ...clues.fillClues.entries] });
  return themedCrossword
};

export const CrosswordLogic = {
  getThemedCrossword
}
