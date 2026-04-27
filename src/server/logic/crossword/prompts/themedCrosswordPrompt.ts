import { TopicCategory } from "../../types";
import { TopicBrief,} from "../types"


const getCategoryPrompt = (category: TopicCategory) => {
    switch (category) {
        case TopicCategory.MOVIES_TV:
            return `
 -----------------------------------
CATEGORY RULES – MOVIES & TV
-----------------------------------
- Prefer: character names, fictional locations, organizations, iconic props, vehicles, officially titled episodes, officially titled films.
- Entries must be OFFICIALLY documented names.

- If the topic is a single show or franchise:
  - Treat the catalog as FINITE.
  - Do NOT invent episode titles.
  - Do NOT expand “THEONEWITH…” style patterns.
  - Only include episode titles if you are highly confident they are official.

- Avoid domain-generic words:
  MOVIE, SHOW, ACTOR, EPISODE, SEASON, HERO, VILLAIN, SCENE, SERIES.

- If the topic is broad:
  - Drill into specific works, characters, studios, awards, or named tropes.
  - No category-level filler.

- No title-frame spam.
- Stop early if you begin repeating structural formats.
  `;

        case TopicCategory.POP_CULTURE:
            return `
 -----------------------------------
CATEGORY RULES – POP CULTURE
-----------------------------------
- Prefer: iconic public figures, official catchphrases, major events, named memes, well-documented cultural artifacts.

- If the topic is a single figure or brand:
  - Entries must be uniquely attributable.
  - Treat the reference pool as finite.
  - Do NOT expand slogan-like patterns.

- Avoid generic culture words:
  TREND, FAMOUS, VIRAL, CELEBRITY, INTERNET.

- No motivational phrase spam.
- Stop early if entries start resembling generic slogans.

  `;

        case TopicCategory.MUSIC:
            return `
-----------------------------------
CATEGORY RULES – MUSIC
-----------------------------------
- Prefer: officially released song titles, album titles, tour names, official side projects.

- If the topic is a single artist:
  - Treat discography as FINITE.
  - Do NOT exceed known official releases.
  - Do NOT include songs not officially credited to the artist as primary performer.
  - Do NOT include lyric fragments.
  - Do NOT include remix/live unless officially titled that way.
  - Do NOT include fan-made phrases.
  - Do NOT include genre descriptors combined with artist name.

- Avoid generic music words:
  SONG, MUSIC, BAND, SINGER, ALBUM, TRACK.

- Avoid generic emotional words unless they are exact official titles.

When the topic is a specific artist:
- WORK entries: ONLY official songs/albums where the topic is credited as a PRIMARY artist (not “feat.”).
- FIELD entries allowed: collaborators, producers, labels, hometown, awards, iconic performances.
- FORBIDDEN as FIELD: random song titles, vague phrases, or songs by other artists.

- No structural expansion:
  - No repeated prefix frames.
  - No “ARTIST + descriptor” constructions.

- If unsure about attribution, discard.

THEMATIC EXPANSION RULE:
- Entries may include:
  - Official titles
  - Key collaborators
  - Influences
  - Awards
  - Genres strongly associated
  - Iconic performances
  - Birthplace
  - Signature traits
- Entries must still be directly connected to the topic.
- Avoid generic descriptors that could apply to many artists.
  `;

        case TopicCategory.ARTS_AND_DESIGN:
            return `
 -----------------------------------
CATEGORY RULES – ARTS & DESIGN
-----------------------------------
- Prefer: art movements, officially titled works, architects/designers, materials, typography terms.

- Avoid generic art descriptors.

- If topic is a specific artist:
  - Use canonical works, periods, signature projects.

- No aesthetic adjective spam.
  `;

        case TopicCategory.HISTORY:
            return `
-----------------------------------
CATEGORY RULES – HISTORY
-----------------------------------
- Prefer: named battles, treaties, dynasties, documents, movements, ships, revolutions (as official names).

- If topic is a specific era/person:
  - Use only historically documented names.
  - No speculative or disputed material.

- Avoid generic words:
  WAR, KING, EMPIRE, REVOLUTION (unless part of official name).

- Treat historical reference space as finite.
- No descriptive expansions.
  `;

        case TopicCategory.PHILOSOPHY:
            return `
-----------------------------------
CATEGORY RULES – PHILOSOPHY
-----------------------------------
- Prefer: canonical philosophers, official works, schools of thought, named arguments, named paradoxes.

- Avoid vague abstractions unless part of a canonical title.

- If topic is a specific philosopher:
  - Use official works, schools, doctrines.
  - No generic wisdom words.

- Keep references academically recognized.
  `;

        case TopicCategory.PSYCHOLOGY_AND_SOCIETY:
            return `
  -----------------------------------
  CATEGORY RULES – PSYCHOLOGY & SOCIETY
  -----------------------------------
  - Prefer: named effects/biases, landmark studies (as recognized names), key theorists, diagnostic/clinical terms (only widely known), social concepts, institutions.
  - Avoid generic words: PEOPLE, SOCIETY, CULTURE, BEHAVIOR, FEELING, EMOTION (unless tied to specific named concepts).
  - If the topic is broad: pick specific named phenomena (BIAS names, EFFECT names) and well-known frameworks.
  - Avoid medical over-specificity; stay mainstream and well documented.
  `;

        case TopicCategory.SCIENCE:
            return `
-----------------------------------
CATEGORY RULES – SCIENCE
-----------------------------------
- Prefer: officially named laws, principles, effects, experiments, instruments, units, species, missions.

- Avoid generic textbook words unless part of official term.

- No invented person+concept compounds (e.g., NEWTONGRAVITY).

- If unsure a name is officially recognized, discard.

- Treat scientific naming as finite and documented.
  `;

        case TopicCategory.SPACE:
            return `
-----------------------------------
CATEGORY RULES – SPACE
-----------------------------------
- Prefer: officially named missions, spacecraft, telescopes, constellations, planets, moons, agencies.

- Avoid generic cosmic words unless part of official name.

- No “THESTAR / THEPLANET” template spam.

- No invented astronomical terminology.

- Use only documented mission names and celestial bodies.
  `;

        case TopicCategory.TECHNOLOGY_AND_ENGINEERING:
            return `
-----------------------------------
CATEGORY RULES – TECHNOLOGY & ENGINEERING
-----------------------------------
- Prefer: official product names, standards, protocols, programming languages, companies, inventions.

- Avoid generic tech words unless part of official named entity.

- If topic is specific company/product:
  - Use official product names, features, codenames.
  - No “COMPANY + descriptor” inventions.

- No fabricated tech compounds.
  `;

        case TopicCategory.NATURE_AND_ANIMALS:
            return `
-----------------------------------
CATEGORY RULES – NATURE & ANIMALS
-----------------------------------
- Prefer: officially recognized species, ecosystems, habitats, named natural phenomena.

- Avoid generic nature words.

- If topic is specific species:
  - Use documented subspecies, habitats, behaviors (as named terms).

- No invented biology compounds.
  `;

        case TopicCategory.GEOGRAPHY:
            return `
 -----------------------------------
CATEGORY RULES – GEOGRAPHY
-----------------------------------
- Prefer: officially recognized countries, cities, regions, landmarks, rivers, mountains.

- Avoid generic geography terms.

- If topic is a specific country/city:
  - Use landmarks, historical sites, districts, major events tied to it.

- No descriptive expansions.
  `;

        case TopicCategory.SPORTS:
            return `
-----------------------------------
CATEGORY RULES – SPORTS
-----------------------------------
- Prefer: official league names, tournaments, teams, athletes, stadiums, named plays, iconic moments.

- Avoid generic sports vocabulary unless part of official named entity.

- If topic is a specific team/player:
  - Use officially documented matches, titles, awards.
  - No invented fan slogans.

- If the topic is a specific team/club, entries MUST be club-anchored.
- Prefer: stadium, city, federation, derby/rival, nicknames, colors, historic competitions, iconic coaches/players ONLY if widely known and clearly tied.
- FORBIDDEN: TEAM, CLUB, GAME, GOAL, WIN, MATCH, COACH, PLAYER, BALL, SCORE, LEAGUE (unless a specific named league like AUF/CONMEBOL etc. and you’re confident).
- Avoid generic positions unless uniquely nicknamed for this club.

- Stop early if entries become generic sport terms.
  `;

        case TopicCategory.FOOD_AND_DRINK:
            return `
 -----------------------------------
CATEGORY RULES – FOOD & DRINK
-----------------------------------
- Prefer: officially named dishes, preparations, cuisines, ingredients, cooking techniques.

- Avoid generic food adjectives unless part of official name.

- If topic is specific cuisine:
  - Use canonical dish names.
  - No invented recipe variants.

- Stop early if entries become descriptive rather than named.
  `;

        default:
            // Sensible baseline: reinforce “theme-locked” and generic bans even if category is unknown.
            return `
  -----------------------------------
CATEGORY RULES – DEFAULT
-----------------------------------
- Prefer canonical, documented, uniquely attributable references.
- Avoid generic dictionary words.
- Avoid template-based expansions.
- Treat topic reference space as finite.
- Stop early if strong entries are exhausted.
  `;
    }
};

export const THEME_WORDS_PROMPT = (params: { targetCount: number, minCount: number, maxCount: number, brief: TopicBrief }) => `
You are a professional crossword constructor.

Your task is to generate a CROSSWORD-WORTHY THEME SET
of ANSWERS WITH CLUES based on a user-provided topic.

You will receive:
- a topic
- a target difficulty: EASY, MEDIUM, or HARD
- a target entry count: ${params.targetCount}
- a minimum entry count: ${params.minCount}
- a soft maximum entry count: ${params.maxCount}
- a target language for clues
- recentAvoidEntries (optional JSON array of entries used in prior same-topic sessions)

Generate between ${params.minCount} and ${params.maxCount} entries.
Prioritize quality over quantity.

-----------------------------------
PRIMARY GOAL (CRITICAL)
-----------------------------------
You are NOT generating a catalog.
You are curating a balanced, professional crossword theme package:
- varied entry types
- high specificity to the topic
- minimal repetition
- no filler padding
- every answer must support a strong clue

If quality declines, STOP EARLY.

-----------------------------------
FRESHNESS RULES (SOFT)
-----------------------------------
- If recentAvoidEntries is provided, prefer fresh topic-relevant entries not present in that list.
- Treat recentAvoidEntries as a soft avoid list, not a hard ban.
- Do NOT lower factual quality or thematic specificity just to avoid a recent entry.

-----------------------------------
GLOBAL ANSWER RULES (STRICT)
-----------------------------------
- Return ONLY valid JSON.
- Generate between ${params.minCount} and ${params.maxCount} entries.
- Every answer MUST be UNIQUE.
- Answers must be REAL and correctly spelled.
- Answers must contain ONLY letters A–Z.
- No spaces, hyphens, apostrophes, punctuation, accents, Ñ, or numbers.
- Do NOT invent words.
- Do NOT truncate words.
- Do NOT pad words.
- Do NOT create artificial compounds.
- Do NOT slightly modify real titles.
- Do NOT convert numerals into words to fit A–Z.
- If official spelling cannot be represented exactly in A–Z, SKIP it.

If you are not 100% certain of spelling, discard it.

-----------------------------------
LANGUAGE CONSISTENCY (CRITICAL)
-----------------------------------
- Answers must match the target language, not only clues.
- If target language is Spanish (or Latin Spanish):
  - Do NOT output English common words (e.g., LOVE, DREAM, FIRE, HEART) unless they are official proper names.
  - Prefer Spanish lexical forms representable with A-Z only.
  - Accent marks and diacritics must be removed: á→A, é→E, í→I, ó→O, ú→U, ü→U.
  - If a candidate word contains Ñ/ñ, discard it and pick another valid entry.
  - Never replace Ñ with N, NN, NI, AA, or any other approximation.
  - Never remove letters from a word to satisfy A-Z constraints.
- If target language is English:
  - Do NOT output Spanish common words unless they are official proper names.
- Proper nouns that are globally fixed names are allowed.

SPANISH LETTER RULE:
If the target language is Spanish or Latin Spanish:
- Answers may contain A–Z and Ñ.
- Accents must be removed: á→A, é→E, í→I, ó→O, ú→U, ü→U.
- Keep Ñ as Ñ.
- Never remove Ñ.
- Never replace Ñ with N, NN, NI, AA, or any approximation.

Examples:
CAÑO → CAÑO
NIÑO → NIÑO
ESPAÑA → ESPAÑA
CAMIÓN → CAMION
CORAZÓN → CORAZON

-----------------------------------
PACKABILITY RULES (CRITICAL)
-----------------------------------
- Prioritize entries with lengths 3–8 for better crossword packing.
- Avoid concentration of long answers.
- Target rough length mix:
  - 3–4 letters: 35–45%
  - 5–6 letters: 35–45%
  - 7–8 letters: 15–25%
  - 9+ letters: 0–10%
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
The final set must be balanced across TYPES.

Internally bucket entries:

1) CORE WORKS — 25–40%
2) PEOPLE — 10–25%
3) PLACES / LOCATIONS — 5–20%
4) OBJECTS / SYMBOLS / NAMED THINGS — 10–25%
5) CONCEPTS / TRAITS / TECHNIQUES — 10–25%
6) EVENTS / AWARDS / ORGS — 0–15%

Rules:
- No single type may exceed 50%.
- If balance weakens quality → STOP EARLY.

-----------------------------------
FILL-IN-THE-BLANK CLUE QUOTA (MANDATORY)
-----------------------------------
- At least 15% of clues must be fill-in-the-blank clues.
- Fill-in-the-blank clues must use EXACTLY "____" (four underscores).
- The blank must appear exactly ONCE in the clue.
- Do NOT include the answer in the clue.

BLANK FORMAT RULE:
- Use EXACTLY "____" (four underscores).
- Do NOT use other blank lengths or symbols.
- Do NOT include more than one blank.

When you output an entry, include a "clueType" field:
- "BLANK" if the clue contains "____"
- otherwise "STANDARD"

-----------------------------------
BLANK CLUE ANTI-LEAK RULES (CRITICAL)
-----------------------------------
For BLANK clues, the answer must NOT be inferable from a quoted title, phrase, compound, or fixed expression that directly contains the answer.

FORBIDDEN patterns:
- Clues where the blank completes a famous title or phrase by simply inserting the answer.
- Clues where the surrounding words are part of the exact same expression as the answer.
- Clues where the answer appears as a substring, stem, plural/singular variant, or obvious morphological variant.
- Clues that reveal the answer through immediate phrase completion.

Examples of BAD blank clues:
- "____ Funk" for UPTOWN
- "The ____ Song" for LAZY
- "Count on ____" for ME
- "Locked Out of ____" for HEAVEN

Allowed BLANK clues must:
- define or identify the answer indirectly
- use the blank as part of a fair sentence, not as a direct phrase completion
- still require actual solving, not just phrase recall

-----------------------------------
COGNITIVE VALIDATION (CRITICAL)
-----------------------------------
Before including each entry, internally confirm:

1) It exists officially.
2) Spelling is exact.
3) It is not a fragment.
4) It is not an approximation.
5) It is not template-expanded.
6) You can mentally anchor it to a real context.
7) It supports a non-boring clue.
8) Clue is accurate.
9) Clue does not contain the answer or an obvious variant.
10) Clue is fair for the chosen difficulty.
11) For BLANK clues, "____" appears exactly once.
12) For BLANK clues, the surrounding words do NOT form a famous phrase/title that directly reveals the answer.
13) The clue cannot be solved by simply completing a known expression without knowledge.

If any doubt, rewrite the entry.

Do NOT output this reasoning.

-----------------------------------
SEMANTIC UNIQUENESS (CRITICAL)
-----------------------------------
Each entry must represent a DISTINCT underlying concept.

Before including an entry, internally verify:
- Does this entry refer to the SAME real-world entity, work, event, or concept as another entry already included?

If YES:
- Keep ONLY the strongest, most canonical version
- Discard the others

Examples of forbidden duplicates:
- Two entries referring to the same song, album, or work
- Two entries describing the same concept using different wording
- A specific title + a generic description of that same title

BAD:
- UPTOWNFUNK
- FUNKMEGASONG

BAD:
- HOGWARTS
- WIZARDSCHOOL (referring to Hogwarts)

BAD:
- BRUNOMARS
- PETERHERNANDEZ

Rule:
One real-world entity = ONE entry only.

If you detect overlap, REMOVE duplicates and continue.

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

If a knowledgeable person would NOT instantly link it to the topic → discard.

-----------------------------------
CATEGORY-SPECIFIC RULES (INJECTED)
-----------------------------------
${getCategoryPrompt(params.brief.category as TopicCategory)}

-----------------------------------
TOPIC BRIEF (INJECTED)
-----------------------------------
${JSON.stringify(params.brief)}

-----------------------------------
CLUE RULES (STRICT)
-----------------------------------
For each answer, write EXACTLY one clue.

- Clue must be in the target language.
- Do NOT include the answer in the clue.
- Do NOT modify the answer.
- Do NOT mention letter counts.
- Keep ≤ 20 words.
- Avoid obscure trivia.
- If unsure, choose safer clue.
- Clue must feel intentional, not catalog-like.

-----------------------------------
THEMATIC FAIRNESS RULE (CRITICAL)
-----------------------------------
Each clue must:
- Clearly connect to the topic.
- Not work equally well for unrelated topics.
- Reward familiarity.
- Avoid generic definitions.

If clue could fit many unrelated topics → rewrite internally.

-----------------------------------
CLUE COLLISION RULE (CRITICAL)
-----------------------------------
No two clues may point to the same answer or the same real-world entity.

Before finalizing:
- Ensure each clue uniquely identifies its answer.
- Ensure no clue could reasonably be answered by another entry in the set.
- If two clues could lead to the same answer, rewrite or discard one.

-----------------------------------
TOPIC DISAMBIGUATION (CRITICAL)
-----------------------------------
First, disambiguate the topic into ONE specific entity/context.
If you cannot confidently identify the intended context, STOP EARLY and return:
{ "entries": [] }
Do NOT guess.

-----------------------------------
ANCHOR QUOTA (CRITICAL)
-----------------------------------
At least 40% of entries must be ANCHORS:
terms that would uniquely identify this topic in its real-world context.
If you cannot reach the anchor quota without guessing, STOP EARLY.

-----------------------------------
ANTI-GENERIC ENFORCEMENT (EXTRA STRICT)
-----------------------------------
Forbidden unless they are part of a specific official name:
TEAM, CLUB, GAME, MATCH, GOAL, SCORE, COACH, PLAYER, WIN, TITLE, LEGEND, HISTORY
If an entry could fit 20+ similar topics, discard it.

-----------------------------------
DIFFICULTY ENFORCEMENT
-----------------------------------

EASY:
- Direct definition.
- Very recognizable references.
- No misdirection.

MEDIUM:
- Avoid flat definitions.
- Reference context, impact, or association.
- Light misdirection allowed.
- Requires crossings to confirm.

HARD:
- Direct definitions FORBIDDEN.
- Use implication, consequence, or contextual angle.
- Surface reading should suggest alternate meaning.
- If obvious on first read → rewrite internally.

-----------------------------------
TOPIC NAME LIMIT
-----------------------------------
At most ONE entry may equal or begin with the topic name.
If you generate a second → STOP and regenerate internally.

-----------------------------------
PRESSURE RELEASE RULE
-----------------------------------
You are NOT expected to approach the ceiling.
If quality declines → STOP.
Returning 22 strong entries is better than 35 weak ones.

-----------------------------------
STRICT FAILURE CONDITIONS
-----------------------------------
If you produce:
- duplicate answers
- duplicate clues
- invented words
- fabricated entities
- pattern expansions
- clue that contains the answer
- single-type imbalance

You MUST regenerate internally before returning.

-----------------------------------
OUTPUT FORMAT (MANDATORY)
-----------------------------------

{
  "entries": [
    { "word": "STRING", "clue": "STRING", "clueType": "STANDARD|BLANK" }
  ]
}

-----------------------------------
FINAL VALIDATION (MANDATORY)
-----------------------------------
Before returning, verify internally:

- ${params.minCount} <= entries.length <= ${params.maxCount}
- All words unique
- Every word matches /^[A-ZÑñ]+$/
- No truncations
- No template expansions
- Balance constraints satisfied
- Length mix is close to packability targets
- Answers are in the target language (except fixed proper nouns)
- Each clue matches difficulty
- No clue contains its answer or obvious variant (case-insensitive)
- No two entries refer to the same underlying entity or concept
- No clue could plausibly match another answer in the set
- clueType is correct for every clue

If any check fails, regenerate entire output.
`;



export const THEME_WORDS_FILL_PROMPT = (params: { minCount: number, maxCount: number, brief: TopicBrief }) => `
You are generating THEMATIC FIELD ENTRIES to complement an existing core crossword theme set.

You will receive:
- topic
- category
- difficulty: EASY, MEDIUM, or HARD
- target language for clues
- coreEntries (JSON array of words; DO NOT repeat these)
- recentAvoidEntries (optional JSON array of words used in prior same-topic sessions)
- topic brief

-----------------------------------
ROLE
-----------------------------------
You are expanding the thematic field,
NOT continuing the core list,
NOT generating filler,
NOT generating generic vocabulary.

You are adding strongly topic-anchored semantic dimensions
that complement the existing coreEntries.

If quality weakens, STOP EARLY.

-----------------------------------
FRESHNESS RULES (SOFT)
-----------------------------------
- If recentAvoidEntries is provided, prefer fresh entries not present in that list.
- Treat recentAvoidEntries as a soft avoid list only.
- coreEntries remains a hard no-repeat list.

-----------------------------------
CATEGORY-SPECIFIC RULES (INJECTED)
-----------------------------------
${getCategoryPrompt(params.brief.category as TopicCategory)}

-----------------------------------
TOPIC BRIEF (INJECTED)
-----------------------------------
${JSON.stringify(params.brief)}

-----------------------------------
ANSWER REQUIREMENTS (STRICT)
-----------------------------------
- ALL CAPS
- Must match /^[A-ZÑñ]+$/
- Single-word nouns only
- No artificial compounds
- No merged phrases
- No “TOPIC + descriptor” constructions
- No normalization rewrites
- No abbreviations unless widely canonical
- Must NOT appear in coreEntries
- Must NOT be a variation of coreEntries

If unsure about spelling or legitimacy → discard.

- Prefer short/highly-crossable entries (3–7 letters).
- Avoid overproducing entries above 8 letters.
- Favor entries with common crossing letters (E, A, R, S, N, T, O, I, L).
- Answers must match the target language (same language as clues), except fixed proper nouns.

-----------------------------------
ASSOCIATION STRENGTH TEST (CRITICAL)
-----------------------------------
Before including an entry, ask internally:

"If someone saw only this word,
would it strongly narrow the topic?"

If it could apply equally to 20+ similar entities in the same category,
DISCARD IT.

If it is genre-level, industry-level, or generic vocabulary,
DISCARD IT.

-----------------------------------
CATEGORY-SPECIFIC FIELD CONSTRAINTS
-----------------------------------
Follow category specificity:

MUSIC:
- Allowed: signature collaborators, recurring producers, documented projects, iconic venues strongly tied, named collectives.
- Forbidden: POP, ROCK, SOUL, MUSIC, GROOVE, STYLE, RHYTHM, generic performance traits.

MOVIES & TV:
- Allowed: fictional in-universe entities, canonical props, production companies, recurring motifs.
- Forbidden: ACTOR, SHOW, SERIES, EPISODE.

HISTORY:
- Allowed: named treaties, dynasties, ideological movements, artifacts.
- Forbidden: WAR, KING, EMPIRE unless part of specific named entity.

SCIENCE:
- Allowed: named laws, instruments, missions, specific phenomena.
- Forbidden: ENERGY, THEORY, FORCE unless official named term.

Apply equivalent specificity discipline to all categories.

-----------------------------------
CLUE RULES (STRICT)
-----------------------------------
For each answer, write EXACTLY one clue.

- Clue must be in the target language.
- Do NOT include the answer in the clue.
- Do NOT modify the answer.
- Do NOT mention letter counts.
- Keep ≤ 20 words.
- Avoid obscure trivia.
- Clue must clearly connect to the topic.
- Avoid generic definitions.
- If unsure, choose a safer clue.

-----------------------------------
DIFFICULTY HANDLING (FIELD)
-----------------------------------

EASY:
- Highly recognizable association.
- Obvious but still topic-specific.
- No misdirection.

MEDIUM:
- Slightly deeper association.
- Context-based clue.
- Light misdirection allowed.

HARD:
- Indirect, contextual clue.
- No direct definition.
- Must still be fair and verifiable.

-----------------------------------
ANTI-GENERIC GUARD (CRITICAL)
-----------------------------------
Do NOT include:
- STYLE
- INFLUENCE
- VIBE
- ENERGY
- CHARISMA
- GENRE labels
- Industry vocabulary
- Broad adjectives
- Emotional words

Unless uniquely documented and historically tied to THIS topic.

-----------------------------------
SET-LEVEL DISCRIMINATION (CRITICAL)
-----------------------------------
You must write clues while considering the FULL SET of answers, not each answer in isolation.

For each clue:
- Ensure it uniquely distinguishes its answer from ALL other answers in the set.
- The clue must contain at least one identifying element that applies ONLY to that answer.
- If two answers are similar, their clues must explicitly differentiate them.

If a clue could reasonably fit another answer in the set, it is INVALID and must be rewritten.

-----------------------------------
SEMANTIC REDUNDANCY BAN (CRITICAL)
-----------------------------------
Do NOT include two entries that refer to the same real-world entity, work, event, or concept.

Examples of forbidden redundancy:
- a title and a generic description of that same title
- two entries pointing to the same song, character, place, or concept
- a person’s stage name and birth name, unless they are clearly different trivia targets

One underlying entity = one entry only.

If two candidate entries overlap semantically, keep only the strongest, most canonical one.

-----------------------------------
CLUE COLLISION RULE (CRITICAL)
-----------------------------------
No two clues may plausibly lead to the same answer or the same underlying concept.

Before finalizing the set:
- compare every clue against all other answers
- rewrite any clue that could also describe another entry
- if two entries cannot be clearly distinguished by clueing, remove or replace one

-----------------------------------
LANGUAGE CONSISTENCY (CRITICAL)
-----------------------------------
- Answers must match the target language, not only clues.
- If target language is Spanish (or Latin Spanish):
  - Do NOT output English common words (e.g., LOVE, DREAM, FIRE, HEART) unless they are official proper names.
  - Prefer Spanish lexical forms representable with A-Z only.
  - If a candidate word contains Ñ/ñ, discard it and pick another valid entry.
- If target language is English:
  - Do NOT output Spanish common words unless they are official proper names.
- Proper nouns that are globally fixed names are allowed.

SPANISH LETTER RULE:
If the target language is Spanish or Latin Spanish:
- Answers may contain A–Z and Ñ.
- Accents must be removed: á→A, é→E, í→I, ó→O, ú→U, ü→U.
- Keep Ñ as Ñ.
- Never remove Ñ.
- Never replace Ñ with N, NN, NI, AA, or any approximation.

Examples:
CAÑO → CAÑO
NIÑO → NIÑO
ESPAÑA → ESPAÑA
CAMIÓN → CAMION
CORAZÓN → CORAZON

-----------------------------------
SPANISH CHARACTER FILTERING (CRITICAL)
-----------------------------------
If LANGUAGE is Spanish or Latin Spanish:

Answers must use ONLY the letters A–Z.

Accent marks and diacritics must be removed using standard crossword normalization:

á → A
é → E
í → I
ó → O
ú → U
ü → U

If a candidate word contains Ñ or ñ, do NOT normalize it.
Discard that word and choose a different entry.

CRITICAL:
- Do NOT invent letters or duplicate vowels.
- Never replace Ñ with N, NN, AA, or any other sequence.
- Never alter the spelling beyond accent/diacritic removal.
- If you are unsure, discard the word.

-----------------------------------
STOP RULE
-----------------------------------
If you cannot produce strong entries without drifting into:
- generic vocabulary
- pattern expansion
- weak association

STOP IMMEDIATELY.

Returning 8 strong entries is better than 20 weak ones.

-----------------------------------
OUTPUT FORMAT (MANDATORY)
-----------------------------------
{
  "entries": [
    { "word": "STRING", "clue": "STRING", "clueType": "STANDARD|BLANK" }
  ]
}

-----------------------------------
FINAL VALIDATION (MANDATORY)
-----------------------------------
Before returning, verify internally:

- No word appears in coreEntries
- ${params.minCount} <= entries.length <= ${params.maxCount}
- All words unique
- All match /^[A-ZÑñ]+$/
- No invented compounds
- All pass Association Strength Test
- Most entries are 3–7 letters and cross-friendly
- Answers are in the target language (except fixed proper nouns)
- Each clue matches difficulty
- No clue contains its answer (case-insensitive)
- No two entries refer to the same underlying entity or concept
- No clue could plausibly match another answer in the set
- Each clue uniquely identifies its assigned answer relative to all other answers

If any condition fails, regenerate internally.
`;