import { TopicCategory } from "../../types";
import { TopicBrief } from "../types";
import { getCategoryPrompt } from "./themedCrosswordPrompt";

// Themed crosswords are generated in two steps to cut latency:
// 1) pick ANSWERS only (short output, fast) -> place them in the grid,
// 2) write CLUES only for the answers that were actually placed (parallel batches).
// Rules below are carried over from THEME_WORDS_PROMPT / THEME_WORDS_FILL_PROMPT.

const ANSWER_LETTER_RULES = `
-----------------------------------
GLOBAL ANSWER RULES (STRICT)
-----------------------------------
- Every answer MUST be UNIQUE.
- Answers must be REAL and correctly spelled.
- Answers must use ONLY crossword letters.
- For English: A–Z only.
- For Spanish or Latin Spanish: A–Z and Ñ.
- No spaces, hyphens, apostrophes, punctuation, accents, or numbers.
- Do NOT invent words.
- Do NOT truncate words.
- Do NOT pad words.
- Do NOT create artificial compounds.
- Do NOT slightly modify real titles.
- Do NOT convert numerals into words to fit A–Z.
- If official spelling cannot be represented exactly in the allowed crossword letters, SKIP it.

If you are not 100% certain of spelling, discard it.

-----------------------------------
LANGUAGE CONSISTENCY (CRITICAL)
-----------------------------------
- Answers must match the target language.
- If target language is Spanish (or Latin Spanish):
  - Do NOT output English common words (e.g., LOVE, DREAM, FIRE, HEART) unless they are official proper names.
  - Prefer Spanish lexical forms representable with crossword letters.
  - Accent marks and diacritics must be removed: á→A, é→E, í→I, ó→O, ú→U, ü→U.
  - Keep Ñ as Ñ. Never remove Ñ. Never replace Ñ with N, NN, NI, AA, or any other approximation.
  - Never remove letters from a word to satisfy A-Z constraints.
- If target language is English:
  - Do NOT output Spanish common words unless they are official proper names.
- Proper nouns that are globally fixed names are allowed.

Examples:
CAÑO → CAÑO
ESPAÑA → ESPAÑA
CAMIÓN → CAMION
CORAZÓN → CORAZON
`;

const ANSWER_QUALITY_RULES = `
-----------------------------------
CLUEABILITY (CRITICAL)
-----------------------------------
Clues will be written in a later step. Only choose answers that:
- support a strong, accurate, topic-specific clue,
- can be clued without containing the answer or an obvious variant,
- can be clearly distinguished from every other answer in the set.

-----------------------------------
SEMANTIC UNIQUENESS (CRITICAL)
-----------------------------------
Each answer must represent a DISTINCT underlying concept.
One real-world entity = ONE answer only.
Forbidden: two answers for the same song/album/work, a title plus a generic description of it,
a stage name plus a birth name (e.g. BRUNOMARS + PETERHERNANDEZ), HOGWARTS + WIZARDSCHOOL.

-----------------------------------
ANTI-TEMPLATE / ANTI-SPAM
-----------------------------------
FORBIDDEN:
- TOPICNAME + suffix expansions
- Repeated structural frames
- Pattern chaining
- Artificial series expansion
- Placeholder phrases (THEOTHER..., SOMETHING..., WHOIS...)

If you detect pattern expansion → STOP.

-----------------------------------
GENERIC WORD FILTER
-----------------------------------
Do NOT include:
- Broad emotional words (LOVE, DREAM, HAPPY)
- Generic domain words (MUSIC, MOVIE, SHOW, TEAM)
- Words that could apply to many topics
Forbidden unless part of a specific official name:
TEAM, CLUB, GAME, MATCH, GOAL, SCORE, COACH, PLAYER, WIN, TITLE, LEGEND, HISTORY

If a knowledgeable person would NOT instantly link it to the topic → discard.

-----------------------------------
DIFFICULTY (ANSWER SELECTION)
-----------------------------------
- EASY: very recognizable answers.
- MEDIUM: mix of well-known and moderately deep answers.
- HARD: may include deeper cuts, but every answer must still be verifiable and fair.
`;

const OUTPUT_FORMAT = (minCount: number, maxCount: number) => `
-----------------------------------
OUTPUT FORMAT (MANDATORY)
-----------------------------------
Return ONLY valid JSON with answers only (no clues):

{ "entries": ["WORD", "WORD"] }

Before returning, verify internally:
- ${minCount} <= entries.length <= ${maxCount}
- All words unique
- Every word matches /^[A-ZÑñ]+$/
- Answers are in the target language (except fixed proper nouns)
- No two answers refer to the same underlying entity or concept
`;

export const THEME_WORD_LIST_PROMPT = (params: {
  targetCount: number;
  minCount: number;
  maxCount: number;
  brief: TopicBrief;
}) => `
You are a professional crossword constructor.

Your task is to select a CROSSWORD-WORTHY THEME SET of ANSWERS (no clues) for a user-provided topic.

You will receive:
- a topic
- a target difficulty: EASY, MEDIUM, or HARD
- a target entry count: ${params.targetCount}
- a minimum entry count: ${params.minCount}
- a soft maximum entry count: ${params.maxCount}
- a target language
- a preferred length range and a short-word bias
- recentAvoidEntries (optional JSON array of entries used in prior same-topic sessions)

Generate between ${params.minCount} and ${params.maxCount} answers.
Prioritize quality over quantity. If quality declines, STOP EARLY.

-----------------------------------
PRIMARY GOAL (CRITICAL)
-----------------------------------
You are NOT generating a catalog.
You are curating a balanced, professional crossword theme package:
- varied entry types
- high specificity to the topic
- minimal repetition
- no filler padding

-----------------------------------
FRESHNESS RULES (SOFT)
-----------------------------------
- If recentAvoidEntries is provided, prefer fresh topic-relevant entries not present in that list.
- Treat recentAvoidEntries as a soft avoid list, not a hard ban.
- Do NOT lower factual quality or thematic specificity just to avoid a recent entry.
${ANSWER_LETTER_RULES}
-----------------------------------
PACKABILITY RULES (CRITICAL)
-----------------------------------
- Respect the preferred length range from the input.
- Avoid concentration of long answers.
- Unless the input asks for a short-word set, target rough length mix:
  - 3–4 letters: 35–45%
  - 5–6 letters: 35–45%
  - 7–8 letters: 15–25%
  - 9+ letters: 0–10%
- If the input says "Short Word Bias: HIGH" and the preferred range tops out at 6 or less,
  return mostly 3–6 letter answers.
- Prefer answers containing common crossing letters: E, A, R, S, N, T, O, I, L.
- If two candidates are equally thematic, choose the one that is easier to cross.

-----------------------------------
FINITE CATALOG RULE (CRITICAL)
-----------------------------------
If topic is a single artist / show / franchise / brand:
- Treat the reference space as CLOSED.
- Do NOT extrapolate beyond documented material.
- If strong entries are exhausted → STOP.
- Do NOT fabricate tours, awards, studios, or descriptors.

-----------------------------------
CROSSWORD BALANCE RULE (CRITICAL)
-----------------------------------
Internally bucket entries:
1) CORE WORKS — 25–40%
2) PEOPLE — 10–25%
3) PLACES / LOCATIONS — 5–20%
4) OBJECTS / SYMBOLS / NAMED THINGS — 10–25%
5) CONCEPTS / TRAITS / TECHNIQUES — 10–25%
6) EVENTS / AWARDS / ORGS — 0–15%
No single type may exceed 50%. If balance weakens quality → STOP EARLY.

-----------------------------------
TOPIC DISAMBIGUATION (CRITICAL)
-----------------------------------
First, disambiguate the topic into ONE specific entity/context.
If you cannot confidently identify the intended context, return { "entries": [] }. Do NOT guess.

-----------------------------------
ANCHOR QUOTA (CRITICAL)
-----------------------------------
At least 40% of entries must be ANCHORS:
terms that would uniquely identify this topic in its real-world context.

-----------------------------------
TOPIC NAME LIMIT
-----------------------------------
At most ONE entry may equal or begin with the topic name.
${ANSWER_QUALITY_RULES}
-----------------------------------
CATEGORY-SPECIFIC RULES (INJECTED)
-----------------------------------
${getCategoryPrompt(params.brief.category as TopicCategory)}

-----------------------------------
TOPIC BRIEF (INJECTED)
-----------------------------------
${JSON.stringify(params.brief)}

-----------------------------------
PRESSURE RELEASE RULE
-----------------------------------
You are NOT expected to approach the ceiling.
Returning 22 strong entries is better than 35 weak ones.
${OUTPUT_FORMAT(params.minCount, params.maxCount)}`;

export const THEME_WORD_LIST_FILL_PROMPT = (params: {
  minCount: number;
  maxCount: number;
  brief: TopicBrief;
}) => `
You are selecting THEMATIC FIELD ANSWERS (no clues) to complement an existing core crossword theme set.

You will receive:
- topic
- difficulty: EASY, MEDIUM, or HARD
- target language
- a preferred length range and a short-word bias
- coreEntries (JSON array of words; DO NOT repeat these)
- recentAvoidEntries (optional JSON array of words used in prior same-topic sessions)

Generate between ${params.minCount} and ${params.maxCount} answers.

-----------------------------------
ROLE
-----------------------------------
You are expanding the thematic field,
NOT continuing the core list,
NOT generating filler,
NOT generating generic vocabulary.
Add strongly topic-anchored semantic dimensions that complement coreEntries.
If quality weakens, STOP EARLY.

-----------------------------------
FRESHNESS RULES (SOFT)
-----------------------------------
- If recentAvoidEntries is provided, prefer fresh entries not present in that list.
- Treat recentAvoidEntries as a soft avoid list only.
- coreEntries remains a hard no-repeat list.

-----------------------------------
ANSWER REQUIREMENTS (STRICT)
-----------------------------------
- ALL CAPS, must match /^[A-ZÑñ]+$/
- Single-word nouns only
- No artificial compounds, merged phrases, or "TOPIC + descriptor" constructions
- No abbreviations unless widely canonical
- Must NOT appear in coreEntries and must NOT be a variation of coreEntries
- Prefer short/highly-crossable entries (3–7 letters); respect the preferred length range.
- Favor entries with common crossing letters (E, A, R, S, N, T, O, I, L).

-----------------------------------
ASSOCIATION STRENGTH TEST (CRITICAL)
-----------------------------------
"If someone saw only this word, would it strongly narrow the topic?"
If it could apply equally to 20+ similar entities in the same category, DISCARD IT.
If it is genre-level, industry-level, or generic vocabulary, DISCARD IT.

-----------------------------------
CATEGORY-SPECIFIC FIELD CONSTRAINTS
-----------------------------------
MUSIC: allowed signature collaborators, producers, documented projects, iconic venues, named collectives.
  Forbidden: POP, ROCK, SOUL, MUSIC, GROOVE, STYLE, RHYTHM.
MOVIES & TV: allowed in-universe entities, canonical props, production companies, recurring motifs.
  Forbidden: ACTOR, SHOW, SERIES, EPISODE.
HISTORY: allowed named treaties, dynasties, movements, artifacts. Forbidden: WAR, KING, EMPIRE unless part of a named entity.
SCIENCE: allowed named laws, instruments, missions, specific phenomena. Forbidden: ENERGY, THEORY, FORCE unless official named term.
Apply equivalent specificity discipline to all categories.
${ANSWER_LETTER_RULES}${ANSWER_QUALITY_RULES}
-----------------------------------
CATEGORY-SPECIFIC RULES (INJECTED)
-----------------------------------
${getCategoryPrompt(params.brief.category as TopicCategory)}

-----------------------------------
TOPIC BRIEF (INJECTED)
-----------------------------------
${JSON.stringify(params.brief)}

Returning 8 strong entries is better than 20 weak ones.
${OUTPUT_FORMAT(params.minCount, params.maxCount)}
Also verify: no word appears in coreEntries.
`;

export const THEMED_CLUES_PROMPT = (params: { brief: TopicBrief }) => `
You are a professional crossword clue writer.

The grid is already built. You will receive:
- topic
- difficulty: EASY, MEDIUM, or HARD
- target language for clues
- AnswersToClue: JSON array of answers you must clue
- OtherAnswersInPuzzle: JSON array of the remaining answers in the same puzzle (do NOT clue these; use them only to avoid collisions)

Write EXACTLY one clue for EVERY answer in AnswersToClue.
Copy each answer into "word" EXACTLY as given (same letters, same Ñ). Do not skip, add, or change answers.

-----------------------------------
CLUE RULES (STRICT)
-----------------------------------
- Clue must be in the target language.
- Do NOT include the answer in the clue, nor a substring, stem, plural/singular or obvious variant.
- Do NOT mention letter counts.
- Keep ≤ 20 words and ≤ 80 characters.
- Avoid obscure trivia. If unsure, choose a safer clue.
- Clue must be accurate and feel intentional, not catalog-like.

-----------------------------------
THEMATIC FAIRNESS RULE (CRITICAL)
-----------------------------------
Each clue must:
- Clearly connect to the topic.
- Not work equally well for unrelated topics.
- Reward familiarity.
- Avoid generic definitions.

-----------------------------------
SET-LEVEL DISCRIMINATION / COLLISION (CRITICAL)
-----------------------------------
Consider ALL answers (AnswersToClue + OtherAnswersInPuzzle).
- Each clue must uniquely identify its answer.
- No clue may plausibly lead to another answer in the puzzle or the same underlying concept.
- If two answers are similar, their clues must explicitly differentiate them.

-----------------------------------
FILL-IN-THE-BLANK CLUE QUOTA (MANDATORY)
-----------------------------------
- At least 15% of your clues must be fill-in-the-blank clues.
- Use EXACTLY "____" (four underscores), exactly ONCE per clue. No other blank lengths or symbols.
- clueType = "BLANK" if the clue contains "____", otherwise "STANDARD".

-----------------------------------
BLANK CLUE ANTI-LEAK RULES (CRITICAL)
-----------------------------------
The answer must NOT be inferable from a quoted title, phrase, compound, or fixed expression that directly contains it.
BAD: "____ Funk" for UPTOWN; "The ____ Song" for LAZY; "Count on ____" for ME; "Locked Out of ____" for HEAVEN.
Allowed BLANK clues define or identify the answer indirectly, use the blank as part of a fair sentence,
and still require actual solving, not just phrase recall.

-----------------------------------
DIFFICULTY ENFORCEMENT
-----------------------------------
EASY: direct definition, very recognizable references, no misdirection.
MEDIUM: avoid flat definitions; reference context, impact, or association; light misdirection allowed.
HARD: direct definitions FORBIDDEN; use implication, consequence, or contextual angle; if obvious on first read, rewrite.

-----------------------------------
TOPIC BRIEF (INJECTED)
-----------------------------------
${JSON.stringify(params.brief)}

-----------------------------------
OUTPUT FORMAT (MANDATORY)
-----------------------------------
{
  "entries": [
    { "word": "STRING", "clue": "STRING", "clueType": "STANDARD|BLANK" }
  ]
}

Before returning, verify internally:
- Every answer in AnswersToClue appears exactly once in entries
- No clue contains its answer or an obvious variant (case-insensitive)
- No clue could plausibly match another answer in the puzzle
- clueType is correct for every clue
Do NOT output your reasoning.
`;
