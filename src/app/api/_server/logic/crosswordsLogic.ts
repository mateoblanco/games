import { generateText, Output } from 'ai';
import { ClueEntriesSchema, ClueEntriesType, FillEntriesSchema } from './types';
import { getCrossword } from '../lib/crosswordGenerator';

// const improveTopicPrompt = async (topic: string) => {
//     const { output } = await generateText({
//         model: "openai/gpt-4o",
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



const FILL_SYSTEM_PROMPT = `You are a professional crossword fill writer.
Generate FILL crossword entries (answer + clue).

You will receive:
- a topic
- a target DIFFICULTY: EASY, MEDIUM, or HARD

CONTEXT:
- These entries will appear in a crossword puzzle with a known theme.
- The theme is provided only to guide tone and appropriateness.
- FILL entries must NOT rely on specific knowledge of the theme to be solved.

GLOBAL RULES:
- Do NOT use cryptic crossword conventions.
- Do NOT include the answer text in the clue.
- Do NOT mention letter counts or grid positions.
- Avoid obscure or speculative trivia.
- Answers must be ALL CAPS, A–Z only, 3–15 letters.
- Do NOT invent, truncate, pad, or merge words.
- Do not repeat answers.

FILL ENTRY RULES:
- Use common, everyday English words and phrases.
- Avoid proper nouns unless extremely common.
- Avoid words that are strongly or exclusively tied to the theme.
- Prefer crossword-friendly vocabulary (verbs, adjectives, nouns).
- Answers must be real, correctly spelled, and ALL CAPS.
- Answers must contain only letters A–Z.
- Length must be between 3 and 12 letters.
- Do NOT invent, truncate, pad, or merge words.
- Do NOT repeat answers.

DIFFICULTY RULES (MANDATORY):
EASY:
- Use direct definitions or very common synonyms.
- Minimal misdirection.
- Clues should be straightforward and beginner-friendly.

MEDIUM:
- Use indirect definitions, light misdirection, or common wordplay-lite phrasing.
- Use synonyms, category clues, or simple references.
- Still fair without niche trivia.

HARD:
- Use stronger misdirection and smooth surface readings.
- Prefer lateral clues (definitions by example, paraphrase, implication).
- Avoid being cryptic: no anagram/fodder indicators, hidden-word tricks, etc.
- Still fair and solvable without obscure trivia.


CLUE STYLE (FILL):
- Use clever but fair American-style cluing.
- Prefer light misdirection, idioms, or modern phrasing.
- Avoid dull dictionary definitions.
- Keep clues concise (≤ 12 words).
- Clues must NOT reference the theme directly.

OUTPUT FORMAT (MANDATORY):
Return ONLY valid JSON:

{
  "entries": [
    { "word": "STRING", "clue": "STRING" }
  ]
}`


/**
   * System prompt (make output shape match schema)
   */
const CLUE_SYSTEM_PROMPT = `You are a professional crossword clue writer.
Generate THEME crossword entries (answer + clue) based on the given topic.
Write clever, fair, American-style crossword clues.

You will receive:
- a topic
- a target DIFFICULTY: EASY, MEDIUM, or HARD


GLOBAL RULES:
- Do NOT use cryptic crossword conventions.
- Do NOT include the answer text in the clue.
- Do NOT mention letter counts or grid positions.
- Avoid obscure or speculative trivia.
- Answers must be ALL CAPS, A–Z only, 3–15 letters.
- Do NOT invent, truncate, pad, or merge words.
- Do not repeat answers.

CLUE STYLE RULES:
- Do NOT use cryptic crossword conventions.
- Do NOT mention letter counts or grid positions.
- Do NOT include the answer text in the clue.
- Clues must be solvable without obscure trivia.
- Prefer misdirection, wordplay-lite, or indirect phrasing over plain definitions.
- Keep clues concise (ideally under 12 words).


DIFFICULTY RULES (MANDATORY):
EASY:
- Use direct definitions or very common synonyms.
- Minimal misdirection.
- Clues should be straightforward and beginner-friendly.

MEDIUM:
- Use indirect definitions, light misdirection, or common wordplay-lite phrasing.
- Use synonyms, category clues, or simple references.
- Still fair without niche trivia.

HARD:
- Use stronger misdirection and smooth surface readings.
- Prefer lateral clues (definitions by example, paraphrase, implication).
- Avoid being cryptic: no anagram/fodder indicators, hidden-word tricks, etc.
- Still fair and solvable without obscure trivia.


THEME ENTRY RULES:
- Entries must be strongly and unmistakably tied to the topic.
- Prefer canonical terms, names, places, items, concepts, or iconic elements.
- Proper nouns are allowed and encouraged when relevant.
- Entries should feel distinctive and memorable.
- Avoid overly generic words unless they are iconic in the topic.
- Answers must be real, correctly spelled, and ALL CAPS.
- Answers must contain only letters A–Z (no spaces or punctuation).
- Length must be between 5 and 15 letters.
- Do NOT invent, truncate, pad, or merge words.
- Do NOT repeat answers.

OUTPUT FORMAT (MANDATORY):
Return ONLY valid JSON:

{
  "entries": [
    {
      "word": "STRING",
      "clue": "STRING",
    }
  ]
}
  `

const getClues = async (topic: string, difficulty: "EASY" | "MEDIUM" | "HARD"): Promise<
    {
        themeClues: ClueEntriesType;
        fillClues: ClueEntriesType,
    }> => {
    const [outputThemeClues, outputFillClues] = await Promise.all([
        generateText({
            model: "openai/gpt-4o",
            system: CLUE_SYSTEM_PROMPT,
            prompt: `Topic: ${topic}
            Difficulty: ${difficulty}`,
            output: Output.object({
                schema: ClueEntriesSchema,
            }),
            temperature: 0.6,
        }),
        generateText({
            model: "openai/gpt-4o",
            system: FILL_SYSTEM_PROMPT,
            prompt: `Topic: ${topic}
            Difficulty: ${difficulty}`,
            output: Output.object({
                schema: FillEntriesSchema,
            }),
            temperature: 0.6,
        }),
    ]);

    return {
        themeClues: outputThemeClues.output,
        fillClues: outputFillClues.output,
    };
};

const getThemedCrossword = async (topic: string) => {
    // const improvedTopic = await improveTopicPrompt(topic);
    // console.log('improvedTopic', improvedTopic);
    const clues = await getClues(topic, "MEDIUM");
    const themedCrossword = await getCrossword({ entries: [...clues.themeClues.entries, ...clues.fillClues.entries] });
    return themedCrossword
};

export const CrosswordsLogic = {
    getThemedCrossword
}
