import { generateText, Output } from 'ai';
import {
  ClueEntriesRangeSchema,
  TopicBrief,
  TopicBriefSchema,
  TopicCapacity,
  TopicCapacitySchema,
} from './types';
import { annotatePuzzle, getCrossword } from '../../lib/crosswordGenerator';
import { Difficulty, Language } from '../types';
import { createGenerateTextConfig } from '../helpers';
import { logUsage } from '../costs';
import { Config } from './config';
import { THEME_WORDS_FILL_PROMPT, THEME_WORDS_PROMPT } from './prompts/themedCrosswordPrompt';
import { DAILY_CROSSWORD_PROMPT } from './prompts/dailyCrosswordPrompt';
import { TOPIC_CAPACITY_PROMPT } from './prompts/topicCapacity';
import { BRIEF_PROMPT } from './prompts/briefPrompt';

const MIN_PLACED_THEMED_ENTRIES = 24;
const TARGET_MAX_PLACED_ENTRIES = 30;
const MIN_GRID_WORD_LENGTH = 3;
// Hard deadline for the full themed generation pipeline (all phases combined).
const TOTAL_DENSITY_BUDGET_MS = 30000;
const LAYOUT_ATTEMPTS_CORE = 6;
const LAYOUT_ATTEMPTS_DENSITY = 7;
const LAYOUT_ATTEMPTS_MICRO = 8;
const BASE_LAYOUT_ITERATIONS = 300;
const LAYOUT_ITERATION_STEP = 150;

type EntrySource = 'theme' | 'fill';
type ClueEntry = { word: string; clue: string; source?: EntrySource };
type DensityPhase = 'core' | 'density' | 'micro-fill' | 'fill-assist';
type PlacementStats = {
  placedCount: number;
  placedThemeCount: number;
  placedFillCount: number;
  themeRatio: number;
  targetReached: boolean;
  phaseReached: DensityPhase;
  attempts: number;
  elapsedMs: number;
  deadlineHit: boolean;
};

type PlacementRunResult = {
  crossword: Awaited<ReturnType<typeof getCrossword>>;
  attemptsUsed: number;
};

const deduplicateWords = (words: string[]): string[] => {
  const seen = new Set<string>();
  return words.filter((word) => {
    const key = word.toUpperCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const deduplicateEntries = (entries: ClueEntry[]): ClueEntry[] => {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const key = entry.word.toUpperCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const normalizeWords = (words: string[]): string[] =>
  deduplicateWords(
    words
      .map((word) => word.toUpperCase().trim())
      .filter((word) => /^[A-Z]+$/.test(word))
  );

const normalizeEntries = (entries: ClueEntry[]): ClueEntry[] =>
  deduplicateEntries(
    entries
      .map((entry) => ({
        word: entry.word.toUpperCase().trim(),
        clue: entry.clue.trim(),
        source: entry.source ?? 'theme',
      }))
      .filter((entry) => /^[A-Z]+$/.test(entry.word) && entry.clue.length > 0)
  );

// Short proxy for cross potential: these letters are common and usually improve intersections.
const hasCommonCrossLetters = (word: string) => /[EARSNTOIL]/.test(word);

const filterEntriesForGrid = (
  entries: ClueEntry[],
  gridSize: number,
  maxWordLength = gridSize
): ClueEntry[] =>
  deduplicateEntries(
    entries.filter(
      (entry) =>
        entry.word.length >= MIN_GRID_WORD_LENGTH &&
        entry.word.length <= Math.min(gridSize, maxWordLength)
    )
  );

const rebalanceEntriesForPacking = (
  entries: ClueEntry[],
  gridSize: number,
  maxCandidates = 260
): ClueEntry[] => {
  // Keep a candidate mix that is placeable on the current grid, especially on 11x11.
  const eligible = filterEntriesForGrid(entries, gridSize);
  if (eligible.length === 0) return [];

  const uniqueByWord = new Map<string, ClueEntry>();
  eligible.forEach((entry) => {
    uniqueByWord.set(entry.word, entry);
  });

  const all = Array.from(uniqueByWord.values());
  const target = Math.min(maxCandidates, all.length);

  const scoreForPacking = (entry: ClueEntry) => {
    // Favor shorter words, crossable letter composition, and themed entries over fill entries.
    const len = entry.word.length;
    const crossBonus = hasCommonCrossLetters(entry.word) ? 3 : 0;
    const sourceBonus = entry.source === 'theme' ? 2 : 0;
    const lenScore =
      len <= 4 ? 10 :
        len <= 6 ? 8 :
          len <= 8 ? 5 : 2;
    return lenScore + crossBonus + sourceBonus;
  };

  const byScore = (a: ClueEntry, b: ClueEntry) => {
    const diff = scoreForPacking(b) - scoreForPacking(a);
    if (diff !== 0) return diff;
    return a.word.length - b.word.length;
  };

  const bucket34 = all.filter((e) => e.word.length <= 4).sort(byScore);
  const bucket56 = all.filter((e) => e.word.length >= 5 && e.word.length <= 6).sort(byScore);
  const bucket78 = all.filter((e) => e.word.length >= 7 && e.word.length <= 8).sort(byScore);
  const bucket9p = all.filter((e) => e.word.length >= 9).sort(byScore);

  const isMobileTight = gridSize <= 11;
  // Length bucket quotas: tighter grids need more short words to increase total placements.
  const min34 = Math.floor(target * (isMobileTight ? 0.4 : 0.35));
  const min56 = Math.floor(target * (isMobileTight ? 0.3 : 0.35));
  const min78 = Math.floor(target * (isMobileTight ? 0.1 : 0.15));
  const max9p = Math.max(1, Math.floor(target * (isMobileTight ? 0.05 : 0.1)));

  const selected: ClueEntry[] = [];
  const seen = new Set<string>();
  const takeFrom = (bucket: ClueEntry[], n: number) => {
    for (const entry of bucket) {
      if (n <= 0) break;
      if (seen.has(entry.word)) continue;
      selected.push(entry);
      seen.add(entry.word);
      n -= 1;
    }
  };

  takeFrom(bucket34, min34);
  takeFrom(bucket56, min56);
  takeFrom(bucket78, min78);
  takeFrom(bucket9p, max9p);

  const mergedByPriority = [...bucket34, ...bucket56, ...bucket78, ...bucket9p];
  for (const entry of mergedByPriority) {
    if (selected.length >= target) break;
    if (seen.has(entry.word)) continue;
    if (entry.word.length >= 9) {
      const currentLong = selected.filter((e) => e.word.length >= 9).length;
      if (currentLong >= max9p) continue;
    }
    selected.push(entry);
    seen.add(entry.word);
  }

  return selected;
};

const getLengthBucketSplit = (entries: ClueEntry[]) => {
  const split = { b34: 0, b56: 0, b78: 0, b9p: 0 };
  entries.forEach((entry) => {
    const len = entry.word.length;
    if (len <= 4) split.b34 += 1;
    else if (len <= 6) split.b56 += 1;
    else if (len <= 8) split.b78 += 1;
    else split.b9p += 1;
  });
  return split;
};

const prepareDailyEntries = (
  entries: ClueEntry[],
  gridSize: number,
  maxCandidates = 300
): ClueEntry[] =>
  deduplicateEntries(filterEntriesForGrid(normalizeEntries(entries), gridSize)).slice(0, maxCandidates);

const getBestCrosswordPlacement = async (params: {
  words: string[];
  gridSize: number;
  attempts: number;
  baseIterations: number;
  deadlineAt: number;
}): Promise<PlacementRunResult> => {
  if (params.words.length === 0) {
    throw new Error('No candidate words available for crossword placement.');
  }

  let best: Awaited<ReturnType<typeof getCrossword>> | null = null;
  let bestPlacedCount = -1;
  let attemptsUsed = 0;

  // Always run at least one layout attempt, even if deadline is already reached.
  // We increase max iterations per attempt to spend search budget progressively.
  for (let i = 0; i < Math.max(1, params.attempts); i += 1) {
    if (i > 0 && Date.now() >= params.deadlineAt) break;

    attemptsUsed += 1;
    const candidate = await getCrossword(
      {
        words: { entries: params.words },
        gridSize: params.gridSize,
      },
      { maxIterations: params.baseIterations + i * LAYOUT_ITERATION_STEP }
    );

    const placedCount = candidate.puzzle ? candidate.puzzle.words.size : 0;
    if (placedCount > bestPlacedCount) {
      best = candidate;
      bestPlacedCount = placedCount;
    }
  }

  if (!best || !best.puzzle) {
    throw new Error(
      `Failed to generate themed crossword puzzle from candidate words. attemptsUsed=${attemptsUsed}`
    );
  }

  return { crossword: best, attemptsUsed };
};

const getTopicCapacity = async (topic: string): Promise<TopicCapacity> => {
  const { output } = await generateText({
    model: 'openai/gpt-4o-mini',
    system: TOPIC_CAPACITY_PROMPT,
    prompt: `Topic: ${topic}`,
    temperature: 0,
    output: Output.object({
      schema: TopicCapacitySchema,
    }),
  });

  return output.capacity as TopicCapacity;
};


const getTopicBrief = async (topic: string): Promise<TopicBrief> => {
  const { output } = await generateText({
    model: 'openai/gpt-4o-mini',
    system: BRIEF_PROMPT,
    prompt: `Topic: ${topic}`,
    temperature: 0,
    output: Output.object({
      schema: TopicBriefSchema,
    }),
  });
  console.log("topic brief: ", output);
  return output;
};

const capacityProfileMap: Record<TopicCapacity, { target: number; min: number; max: number }> = {
  [TopicCapacity.LOW]: { target: 30, min: 18, max: 40 },
  [TopicCapacity.MEDIUM]: { target: 50, min: 24, max: 70 },
  [TopicCapacity.HIGH]: { target: 70, min: 30, max: 100 },
};

const dailyProfile = { target: 70, min: 30, max: 100 };

const getThemeWordCandidates = async (params: {
  topic: string;
  brief: TopicBrief;
  difficulty: Difficulty;
  language: Language;
  capacity: TopicCapacity;
  minCount?: number;
  maxCount?: number;
  coreEntries?: string[];
  maxWordLength?: number;
  preferredMaxLength?: number;
  shortWordBias?: boolean;
  phase?: DensityPhase;
}): Promise<{ entries: ClueEntry[] }> => {
  try {
    // Capacity profile defines soft target/range; we then top up incrementally when needed.
    const profile = capacityProfileMap[params.capacity];
    const minCount = params.minCount ?? profile.min;
    const maxCount = params.maxCount ?? profile.max;
    const coreEntries = normalizeWords(params.coreEntries ?? []);

    const preferredMaxLength = params.preferredMaxLength ?? Math.min(8, params.maxWordLength ?? 8);

    const prompt = [
      `Topic: ${params.topic}`,
      `Difficulty: ${params.difficulty}`,
      `Language: ${params.language}`,
      `Answer Language: ${params.language}`,
      `Generation Phase: ${params.phase ?? 'core'}`,
      `Target Entries: ${profile.target}`,
      `Minimum Entries: ${minCount}`,
      `Soft Maximum Entries: ${maxCount}`,
      params.maxWordLength ? `Maximum Word Length: ${params.maxWordLength}` : undefined,
      `Preferred Length Range: ${MIN_GRID_WORD_LENGTH}-${preferredMaxLength}`,
      `Short Word Bias: ${params.shortWordBias ? 'HIGH' : 'NORMAL'}`,
      coreEntries.length > 0 ? `CoreEntries: ${JSON.stringify(coreEntries)}` : undefined,
    ]
      .filter(Boolean)
      .join('\n');

    const systemPrompt =
      coreEntries.length > 0
        ? THEME_WORDS_FILL_PROMPT({ minCount, maxCount, brief: params.brief })
        : THEME_WORDS_PROMPT({
          targetCount: profile.target,
          minCount,
          maxCount,
          brief: params.brief,
        });

    const requestCandidates = async (requestMin: number, requestMax: number, usageTag: string) => {
      try {
        const response = await generateText(
          createGenerateTextConfig({
            systemPrompt,
            prompt,
            schema: ClueEntriesRangeSchema(requestMin, requestMax),
            options: Config.aiConfig,
          })
        );
        logUsage(usageTag, Config.aiConfig.model, response.usage);
        return normalizeEntries(
          response.output.entries.map((entry) => ({ ...entry, source: 'theme' as EntrySource }))
        );
      } catch (error) {
        // Best-effort strategy: caller can continue with partial pool and request top-ups.
        console.warn({
          event: 'theme_candidates_request_failed',
          phase: params.phase ?? 'core',
          requestMin,
          requestMax,
          error: error instanceof Error ? error.message : String(error),
        });
        return [] as ClueEntry[];
      }
    };

    let mergedEntries = await requestCandidates(
      minCount,
      maxCount,
      coreEntries.length > 0 ? 'themeWordCandidatesFill' : 'themeWordCandidates'
    );

    // If strict schema fails or dedupe drops below minimum, retry with relaxed request.
    if (mergedEntries.length === 0) {
      mergedEntries = await requestCandidates(
        1,
        maxCount,
        coreEntries.length > 0 ? 'themeWordCandidatesFillRelaxed' : 'themeWordCandidatesRelaxed'
      );
    }

    for (let round = 0; round < 3 && mergedEntries.length < minCount; round += 1) {
      // Top-up rounds ask only for the current deficit to avoid regenerating the whole list.
      const deficit = minCount - mergedEntries.length;
      const topUpMin = Math.max(1, Math.min(deficit + 2, 12));
      const topUpMax = Math.max(topUpMin, Math.min(maxCount - mergedEntries.length, topUpMin + 10));
      if (topUpMax < 1) break;

      const topUpPrompt = [
        `Topic: ${params.topic}`,
        `Difficulty: ${params.difficulty}`,
        `Language: ${params.language}`,
        `Answer Language: ${params.language}`,
        `Generation Phase: ${(params.phase ?? 'core')}-top-up-${round + 1}`,
        `Minimum Entries: ${topUpMin}`,
        `Soft Maximum Entries: ${topUpMax}`,
        params.maxWordLength ? `Maximum Word Length: ${params.maxWordLength}` : undefined,
        `Preferred Length Range: ${MIN_GRID_WORD_LENGTH}-${preferredMaxLength}`,
        `Short Word Bias: HIGH`,
        `CoreEntries: ${JSON.stringify([...coreEntries, ...mergedEntries.map((entry) => entry.word)])}`,
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const topUpResponse = await generateText(
          createGenerateTextConfig({
            systemPrompt: THEME_WORDS_FILL_PROMPT({ minCount: topUpMin, maxCount: topUpMax, brief: params.brief }),
            prompt: topUpPrompt,
            schema: ClueEntriesRangeSchema(1, topUpMax),
            options: Config.aiConfig,
          })
        );
        logUsage('themeWordCandidatesTopUp', Config.aiConfig.model, topUpResponse.usage);
        mergedEntries = normalizeEntries([
          ...mergedEntries,
          ...topUpResponse.output.entries.map((entry) => ({ ...entry, source: 'theme' as EntrySource })),
        ]);
      } catch (error) {
        console.warn({
          event: 'theme_candidates_topup_failed',
          phase: params.phase ?? 'core',
          round: round + 1,
          topUpMin,
          topUpMax,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    const boundedEntries = mergedEntries.slice(0, maxCount);

    if (boundedEntries.length < minCount) {
      console.warn({
        event: 'theme_candidates_below_minimum',
        phase: params.phase ?? 'core',
        requestedMin: minCount,
        requestedMax: maxCount,
        returnedCount: boundedEntries.length,
      });
    }

    console.log({
      event: coreEntries.length > 0 ? 'theme_candidates_fill' : 'theme_candidates_initial',
      phase: params.phase ?? 'core',
      topic: params.topic,
      category: params.brief.category,
      capacity: params.capacity,
      minCount,
      maxCount,
      candidateCount: boundedEntries.length,
    });

    return { entries: boundedEntries };
  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate themed crossword word candidates: ${errorMessage}`);
  }
};

// const getCluesForPlacedWords = async (params: {
//   topic: string;
//   difficulty: Difficulty;
//   language: Language;
//   words: string[];
// }): Promise<ClueEntriesType> => {
//   // Clue generation is puzzle-last: only words actually placed in the final grid.
//   const words = normalizeWords(params.words);

//   if (words.length === 0) {
//     return { entries: [] };
//   }

//   const prompt = [
//     `Topic: ${params.topic}`,
//     `Difficulty: ${params.difficulty}`,
//     `Language: ${params.language}`,
//     `Words: ${JSON.stringify(words)}`,
//   ].join('\n');

//   try {
//     const cluesResponse = await generateText(
//       createGenerateTextConfig({
//         systemPrompt: THEME_CLUES_PROMPT(),
//         prompt,
//         schema: ClueEntriesSchema(words.length),
//         options: Config.aiConfig,
//       })
//     );

//     logUsage('placedWordCluesFallback', Config.aiConfig.model, cluesResponse.usage);

//     return cluesResponse.output;
//   } catch (error) {
//     console.error(error);
//     const errorMessage = error instanceof Error ? error.message : 'Unknown error';
//     throw new Error(`Failed to generate clues for placed words: ${errorMessage}`);
//   }
// };

const getFillAssistEntries = async (params: {
  topic: string;
  difficulty: Difficulty;
  language: Language;
  minCount: number;
  maxCount: number;
  gridSize: number;
  excludedWords: string[];
  brief?: TopicBrief;
  maxFillLength?: number;
}): Promise<{ entries: ClueEntry[] }> => {
  const excludedWords = normalizeWords(params.excludedWords);
  const maxFillLength = Math.min(params.maxFillLength ?? 6, params.gridSize);

  const prompt = [
    `Topic: ${params.topic}`,
    `Difficulty: ${params.difficulty}`,
    `Language: ${params.language}`,
    `Answer Language: ${params.language}`,
    `Minimum Entries: ${params.minCount}`,
    `Soft Maximum Entries: ${params.maxCount}`,
    `Allowed Length Range: ${MIN_GRID_WORD_LENGTH}-${maxFillLength}`,
    `ExcludedWords: ${JSON.stringify(excludedWords)}`,
  ].join('\n');

  try {
    const requestFill = async (min: number, max: number, usageTag: string) => {
      try {
        const output =  await generateText(
          createGenerateTextConfig({
            systemPrompt: params.brief
              ? THEME_WORDS_FILL_PROMPT({ minCount: min, maxCount: max, brief: params.brief })
              : DAILY_CROSSWORD_PROMPT({
                targetCount: dailyProfile.target,
                minCount: min,
                maxCount: max,
              }),
            prompt,
            schema: ClueEntriesRangeSchema(min, max),
            options: Config.aiConfig,
          })
        );
        logUsage(usageTag, Config.aiConfig.model, output.usage);
        return normalizeEntries(
          output.output.entries.map((entry) => ({ ...entry, source: 'fill' as EntrySource }))
        ).filter(
          (entry) =>
            entry.word.length >= MIN_GRID_WORD_LENGTH &&
            entry.word.length <= maxFillLength &&
            !excludedWords.includes(entry.word)
        );
      } catch (error) {
        console.warn({
          event: 'fill_assist_request_failed',
          min,
          max,
          error: error instanceof Error ? error.message : String(error),
        });
        return [] as ClueEntry[];
      }
    };

    let normalized = await requestFill(params.minCount, params.maxCount, 'fillAssistEntries');

    if (normalized.length === 0) {
      normalized = await requestFill(1, params.maxCount, 'fillAssistEntriesRelaxed');
    }

    for (let round = 0; round < 3 && normalized.length < params.minCount; round += 1) {
      const deficit = params.minCount - normalized.length;
      const topUpMin = Math.max(1, Math.min(deficit + 2, 10));
      const topUpMax = Math.max(topUpMin, Math.min(params.maxCount - normalized.length, topUpMin + 8));
      if (topUpMax < 1) break;

      const topUp = await requestFill(topUpMin, topUpMax, 'fillAssistEntriesTopUp');
      normalized = normalizeEntries([...normalized, ...topUp]);
    }

    if (normalized.length < params.minCount) {
      console.warn({
        event: 'fill_assist_below_minimum',
        requestedMin: params.minCount,
        requestedMax: params.maxCount,
        returnedCount: normalized.length,
      });
    }

    const bounded = normalized.slice(0, params.maxCount);

    console.log({
      event: 'fill_assist_candidates',
      minCount: params.minCount,
      maxCount: params.maxCount,
      candidateCount: bounded.length,
      maxFillLength,
    });

    return { entries: bounded };
  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate fill assist entries: ${errorMessage}`);
  }
};

const getDailyWordCandidates = async (params: {
  difficulty: Difficulty;
  language: Language;
  minCount?: number;
  maxCount?: number;
  coreEntries?: string[];
  phase?: DensityPhase;
}): Promise<{ entries: ClueEntry[] }> => {
  try {
    const minCount = params.minCount ?? dailyProfile.min;
    const maxCount = params.maxCount ?? dailyProfile.max;
    const coreEntries = normalizeWords(params.coreEntries ?? []);

    const prompt = [
      'Topic: Daily General Crossword',
      `Difficulty: ${params.difficulty}`,
      `Language: ${params.language}`,
      `Answer Language: ${params.language}`,
      `Generation Phase: ${params.phase ?? 'core'}`,
      `Target Entries: ${dailyProfile.target}`,
      `Minimum Entries: ${minCount}`,
      `Soft Maximum Entries: ${maxCount}`,
      coreEntries.length > 0 ? `CoreEntries: ${JSON.stringify(coreEntries)}` : undefined,
    ]
      .filter(Boolean)
      .join('\n');

    const requestCandidates = async (requestMin: number, requestMax: number, usageTag: string) => {
      try {
        const response = await generateText(
          createGenerateTextConfig({
            systemPrompt: DAILY_CROSSWORD_PROMPT({
              targetCount: dailyProfile.target,
              minCount: requestMin,
              maxCount: requestMax,
            }),
            prompt,
            schema: ClueEntriesRangeSchema(requestMin, requestMax),
            options: Config.aiConfig,
          })
        );
        logUsage(usageTag, Config.aiConfig.model, response.usage);
        return normalizeEntries(
          response.output.entries.map((entry) => ({ ...entry, source: 'theme' as EntrySource }))
        );
      } catch (error) {
        console.warn({
          event: 'daily_candidates_request_failed',
          phase: params.phase ?? 'core',
          requestMin,
          requestMax,
          error: error instanceof Error ? error.message : String(error),
        });
        return [] as ClueEntry[];
      }
    };

    let mergedEntries = await requestCandidates(
      minCount,
      maxCount,
      coreEntries.length > 0 ? 'dailyWordCandidatesFill' : 'dailyWordCandidates'
    );

    if (mergedEntries.length === 0) {
      mergedEntries = await requestCandidates(
        1,
        maxCount,
        coreEntries.length > 0 ? 'dailyWordCandidatesFillRelaxed' : 'dailyWordCandidatesRelaxed'
      );
    }

    for (let round = 0; round < 3 && mergedEntries.length < minCount; round += 1) {
      const deficit = minCount - mergedEntries.length;
      const topUpMin = Math.max(1, Math.min(deficit + 2, 12));
      const topUpMax = Math.max(topUpMin, Math.min(maxCount - mergedEntries.length, topUpMin + 10));
      if (topUpMax < 1) break;

      const topUpPrompt = [
        'Topic: Daily General Crossword',
        `Difficulty: ${params.difficulty}`,
        `Language: ${params.language}`,
        `Answer Language: ${params.language}`,
        `Generation Phase: ${(params.phase ?? 'core')}-top-up-${round + 1}`,
        `Minimum Entries: ${topUpMin}`,
        `Soft Maximum Entries: ${topUpMax}`,
        `CoreEntries: ${JSON.stringify([...coreEntries, ...mergedEntries.map((entry) => entry.word)])}`,
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const topUpResponse = await generateText(
          createGenerateTextConfig({
            systemPrompt: DAILY_CROSSWORD_PROMPT({
              targetCount: dailyProfile.target,
              minCount: topUpMin,
              maxCount: topUpMax,
            }),
            prompt: topUpPrompt,
            schema: ClueEntriesRangeSchema(1, topUpMax),
            options: Config.aiConfig,
          })
        );
        logUsage('dailyWordCandidatesTopUp', Config.aiConfig.model, topUpResponse.usage);
        mergedEntries = normalizeEntries([
          ...mergedEntries,
          ...topUpResponse.output.entries.map((entry) => ({ ...entry, source: 'theme' as EntrySource })),
        ]);
      } catch (error) {
        console.warn({
          event: 'daily_candidates_topup_failed',
          phase: params.phase ?? 'core',
          round: round + 1,
          topUpMin,
          topUpMax,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    const boundedEntries = mergedEntries.slice(0, maxCount);

    if (boundedEntries.length < minCount) {
      console.warn({
        event: 'daily_candidates_below_minimum',
        phase: params.phase ?? 'core',
        requestedMin: minCount,
        requestedMax: maxCount,
        returnedCount: boundedEntries.length,
      });
    }

    console.log({
      event: coreEntries.length > 0 ? 'daily_candidates_fill' : 'daily_candidates_initial',
      phase: params.phase ?? 'core',
      minCount,
      maxCount,
      candidateCount: boundedEntries.length,
      lengthSplit: getLengthBucketSplit(boundedEntries),
    });

    return { entries: boundedEntries };
  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate daily crossword word candidates: ${errorMessage}`);
  }
};

const getThemedCrossword = async (topic: string, difficulty: Difficulty, locale: string, isMobile: boolean) => {
  // Four-phase pipeline:
  // core themed pool -> density top-up -> micro-fill top-up -> capped fill-assist.
  const startedAt = Date.now();
  const deadlineAt = startedAt + TOTAL_DENSITY_BUDGET_MS;

  const language = locale === 'es' ? Language.Spanish : Language.English;
  // Grid size is device-dependent (mobile 11x11, desktop 15x15 in current config).
  const gridSize = isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength;

  const [brief, capacity] = await Promise.all([getTopicBrief(topic), getTopicCapacity(topic)]);

  let phaseReached: DensityPhase = 'core';
  let layoutAttemptsTotal = 0;

  const initialCandidates = await getThemeWordCandidates({
    topic,
    difficulty,
    language,
    brief,
    capacity,
    maxWordLength: gridSize,
    preferredMaxLength: Math.min(8, gridSize),
    shortWordBias: true,
    phase: 'core',
  });

  let candidateEntries = prepareDailyEntries(initialCandidates.entries, gridSize);

  console.log({
    event: 'candidate_bucket_split',
    phase: 'core',
    split: getLengthBucketSplit(candidateEntries),
    candidateCount: candidateEntries.length,
  });

  const bestRun = await getBestCrosswordPlacement({
    words: candidateEntries.map((entry) => entry.word),
    gridSize,
    attempts: LAYOUT_ATTEMPTS_CORE,
    baseIterations: BASE_LAYOUT_ITERATIONS,
    deadlineAt,
  });
  layoutAttemptsTotal += bestRun.attemptsUsed;

  let bestCrossword = bestRun.crossword;
  let bestPlacedWords = Array.from(bestCrossword.puzzle!.words);

  const phases: Array<{
    phase: DensityPhase;
    attempts: number;
    preferredMaxLength: number;
    minCountFn: (needed: number) => number;
    maxCountFn: (minCount: number) => number;
    shortWordBias: boolean;
  }> = [
      {
        phase: 'density',
        attempts: LAYOUT_ATTEMPTS_DENSITY,
        preferredMaxLength: Math.min(8, gridSize),
        minCountFn: (needed) => Math.max(needed + 8, 14),
        maxCountFn: (minCount) => Math.min(minCount + 20, 45),
        shortWordBias: true,
      },
      {
        phase: 'micro-fill',
        attempts: LAYOUT_ATTEMPTS_MICRO,
        preferredMaxLength: Math.min(6, gridSize),
        minCountFn: (needed) => Math.max(needed + 6, 12),
        maxCountFn: (minCount) => Math.min(minCount + 20, 40),
        shortWordBias: true,
      },
    ];

  for (const phaseConfig of phases) {
    // Stop conditions: deadline reached, or already at target max.
    if (Date.now() >= deadlineAt) break;
    if (bestPlacedWords.length >= TARGET_MAX_PLACED_ENTRIES) break;

    const previousBestCount = bestPlacedWords.length;
    const needed = Math.max(MIN_PLACED_THEMED_ENTRIES - previousBestCount, 0);
    const minCount = phaseConfig.minCountFn(needed);
    const maxCount = phaseConfig.maxCountFn(minCount);

    const phaseCandidates = await getThemeWordCandidates({
      topic,
      difficulty,
      language,
      brief,
      capacity,
      coreEntries: candidateEntries.map((entry) => entry.word),
      minCount,
      maxCount,
      maxWordLength: gridSize,
      preferredMaxLength: phaseConfig.preferredMaxLength,
      shortWordBias: phaseConfig.shortWordBias,
      phase: phaseConfig.phase,
    });

    const filteredNewEntries = filterEntriesForGrid(
      normalizeEntries(phaseCandidates.entries),
      gridSize,
      phaseConfig.preferredMaxLength
    );

    candidateEntries = prepareDailyEntries([...candidateEntries, ...filteredNewEntries], gridSize);

    console.log({
      event: 'candidate_bucket_split',
      phase: phaseConfig.phase,
      split: getLengthBucketSplit(candidateEntries),
      candidateCount: candidateEntries.length,
    });

    const phaseRun = await getBestCrosswordPlacement({
      words: candidateEntries.map((entry) => entry.word),
      gridSize,
      attempts: phaseConfig.attempts,
      baseIterations: BASE_LAYOUT_ITERATIONS + (phaseConfig.phase === 'density' ? 150 : 300),
      deadlineAt,
    });
    layoutAttemptsTotal += phaseRun.attemptsUsed;

    const phasePlacedWords = Array.from(phaseRun.crossword.puzzle!.words);
    const improvement = phasePlacedWords.length - previousBestCount;

    if (phasePlacedWords.length > bestPlacedWords.length) {
      // Keep only strictly better layouts by placed word count.
      bestCrossword = phaseRun.crossword;
      bestPlacedWords = phasePlacedWords;
      phaseReached = phaseConfig.phase;
    }

    console.log({
      event: 'themed_density_phase',
      phase: phaseConfig.phase,
      previousBestCount,
      phasePlacedCount: phasePlacedWords.length,
      bestPlacedCount: bestPlacedWords.length,
      improvement,
      candidateCount: candidateEntries.length,
      elapsedMs: Date.now() - startedAt,
    });

    if (bestPlacedWords.length >= TARGET_MAX_PLACED_ENTRIES) break;
    // If we are already above minimum and marginal gain is small, stop extra latency.
    if (bestPlacedWords.length >= MIN_PLACED_THEMED_ENTRIES && improvement < 2) break;
  }

  if (bestPlacedWords.length < MIN_PLACED_THEMED_ENTRIES && Date.now() < deadlineAt) {
    // Last rescue phase with controlled non-themed fill (max ~30% of target placed entries).
    const maxFillPlaced = Math.floor(TARGET_MAX_PLACED_ENTRIES * 0.3);
    const needed = MIN_PLACED_THEMED_ENTRIES - bestPlacedWords.length;
    const fillMin = Math.max(needed + 6, 10);
    const fillMax = Math.min(fillMin + 18, 50);

    const fillCandidates = await getFillAssistEntries({
      topic,
      difficulty,
      language,
      minCount: fillMin,
      maxCount: fillMax,
      gridSize,
      excludedWords: candidateEntries.map((entry) => entry.word),
      brief,
    });

    const fillBudget = Math.max(0, maxFillPlaced);
    const cappedFillEntries = fillCandidates.entries
      .filter((entry) => entry.source === 'fill')
      .slice(0, fillBudget);

    candidateEntries = rebalanceEntriesForPacking(
      normalizeEntries([...candidateEntries, ...cappedFillEntries]),
      gridSize,
      300
    );

    console.log({
      event: 'candidate_bucket_split',
      phase: 'fill-assist',
      split: getLengthBucketSplit(candidateEntries),
      candidateCount: candidateEntries.length,
      fillBudget,
      fillProvided: fillCandidates.entries.length,
      fillUsed: cappedFillEntries.length,
    });

    const fillRun = await getBestCrosswordPlacement({
      words: candidateEntries.map((entry) => entry.word),
      gridSize,
      attempts: Math.max(LAYOUT_ATTEMPTS_MICRO, 8),
      baseIterations: BASE_LAYOUT_ITERATIONS + 450,
      deadlineAt,
    });
    layoutAttemptsTotal += fillRun.attemptsUsed;

    const fillPlacedWords = Array.from(fillRun.crossword.puzzle!.words);
    const previousBestCount = bestPlacedWords.length;
    if (fillPlacedWords.length > bestPlacedWords.length) {
      bestCrossword = fillRun.crossword;
      bestPlacedWords = fillPlacedWords;
      phaseReached = 'fill-assist';
    }

    console.log({
      event: 'themed_fill_assist_phase',
      previousBestCount,
      fillPlacedCount: fillPlacedWords.length,
      finalBestCount: Math.max(bestPlacedWords.length, fillPlacedWords.length),
      elapsedMs: Date.now() - startedAt,
    });
  }

  const placedWords = bestPlacedWords;
  const placedWordSet = new Set(placedWords.map((word) => word.toUpperCase()));
  const placedEntries = candidateEntries.filter((entry) => placedWordSet.has(entry.word.toUpperCase()));
  const placedFillCount = placedEntries.filter((entry) => entry.source === 'fill').length;
  const placedThemeCount = Math.max(0, placedEntries.length - placedFillCount);
  const themeRatio = placedEntries.length > 0 ? placedThemeCount / placedEntries.length : 1;
  const deadlineHit = Date.now() >= deadlineAt;

  if (placedWords.length < MIN_PLACED_THEMED_ENTRIES) {
    console.warn({
      event: 'themed_minimum_not_reached',
      placedCount: placedWords.length,
      minimumRequired: MIN_PLACED_THEMED_ENTRIES,
      phaseReached,
      elapsedMs: Date.now() - startedAt,
      gridSize,
      deadlineHit,
    });
  }
  const clueMap = new Map<string, string>();

  candidateEntries.forEach((entry) => {
    if (placedWordSet.has(entry.word.toUpperCase()) && !clueMap.has(entry.word.toUpperCase())) {
      clueMap.set(entry.word.toUpperCase(), entry.clue);
    }
  });

  // No secondary clue generation here: themed candidates already provide word+clue.
  const missingPlacedWords = placedWords.filter((word) => !clueMap.has(word.toUpperCase()));

  const annotations = annotatePuzzle(bestCrossword.puzzle!, clueMap);

  const placementStats: PlacementStats = {
    placedCount: placedWords.length,
    placedThemeCount,
    placedFillCount,
    themeRatio,
    targetReached: placedWords.length >= MIN_PLACED_THEMED_ENTRIES,
    phaseReached,
    attempts: layoutAttemptsTotal,
    elapsedMs: Date.now() - startedAt,
    deadlineHit,
  };

  console.log({
    event: 'themed_generation_complete',
    topic,
    gridSize,
    ...placementStats,
    finalCandidateCount: candidateEntries.length,
    missingClueCount: missingPlacedWords.length,
    finalClueCount: clueMap.size,
  });

  return {
    grid: bestCrossword.grid,
    annotations,
    puzzleDensity: bestCrossword.puzzleDensity,
    placementStats,
  };
};

const getDailyCrossword = async (locale: string, isMobile: boolean) => {
  const startedAt = Date.now();
  const deadlineAt = startedAt + TOTAL_DENSITY_BUDGET_MS;

  const language = locale === 'es' ? Language.Spanish : Language.English;
  const gridSize = isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength;

  let phaseReached: DensityPhase = 'core';
  let layoutAttemptsTotal = 0;

  const initialCandidates = await getDailyWordCandidates({
    difficulty: Difficulty.HARD,
    language,
    phase: 'core',
  });

  let candidateEntries = rebalanceEntriesForPacking(
    filterEntriesForGrid(normalizeEntries(initialCandidates.entries), gridSize),
    gridSize
  );

  console.log({
    event: 'daily_candidate_bucket_split',
    phase: 'core',
    split: getLengthBucketSplit(candidateEntries),
    candidateCount: candidateEntries.length,
  });

  const coreRun = await getBestCrosswordPlacement({
    words: candidateEntries.map((entry) => entry.word),
    gridSize,
    attempts: LAYOUT_ATTEMPTS_CORE,
    baseIterations: BASE_LAYOUT_ITERATIONS,
    deadlineAt,
  });
  layoutAttemptsTotal += coreRun.attemptsUsed;

  let bestCrossword = coreRun.crossword;
  let bestPlacedWords = Array.from(bestCrossword.puzzle!.words);

  const phases: Array<{
    phase: DensityPhase;
    attempts: number;
    minCountFn: (needed: number) => number;
    maxCountFn: (minCount: number) => number;
  }> = [
      {
        phase: 'density',
        attempts: LAYOUT_ATTEMPTS_DENSITY,
        minCountFn: (needed) => Math.max(needed + 8, 14),
        maxCountFn: (minCount) => Math.min(minCount + 24, 50),
      },
      {
        phase: 'micro-fill',
        attempts: LAYOUT_ATTEMPTS_MICRO,
        minCountFn: (needed) => Math.max(needed + 6, 12),
        maxCountFn: (minCount) => Math.min(minCount + 20, 40),
      },
    ];

  for (const phaseConfig of phases) {
    if (Date.now() >= deadlineAt) break;
    if (bestPlacedWords.length >= TARGET_MAX_PLACED_ENTRIES) break;

    const previousBestCount = bestPlacedWords.length;
    const needed = Math.max(MIN_PLACED_THEMED_ENTRIES - previousBestCount, 0);
    const minCount = phaseConfig.minCountFn(needed);
    const maxCount = phaseConfig.maxCountFn(minCount);

    const phaseCandidates = await getDailyWordCandidates({
      difficulty: Difficulty.HARD,
      language,
      coreEntries: candidateEntries.map((entry) => entry.word),
      minCount,
      maxCount,
      phase: phaseConfig.phase,
    });

    const filteredNewEntries = filterEntriesForGrid(
      normalizeEntries(phaseCandidates.entries),
      gridSize
    );

    candidateEntries = rebalanceEntriesForPacking(
      normalizeEntries([...candidateEntries, ...filteredNewEntries]),
      gridSize
    );

    console.log({
      event: 'daily_candidate_bucket_split',
      phase: phaseConfig.phase,
      split: getLengthBucketSplit(candidateEntries),
      candidateCount: candidateEntries.length,
    });

    const phaseRun = await getBestCrosswordPlacement({
      words: candidateEntries.map((entry) => entry.word),
      gridSize,
      attempts: phaseConfig.attempts,
      baseIterations: BASE_LAYOUT_ITERATIONS + (phaseConfig.phase === 'density' ? 150 : 300),
      deadlineAt,
    });
    layoutAttemptsTotal += phaseRun.attemptsUsed;

    const phasePlacedWords = Array.from(phaseRun.crossword.puzzle!.words);
    const improvement = phasePlacedWords.length - previousBestCount;

    if (phasePlacedWords.length > bestPlacedWords.length) {
      bestCrossword = phaseRun.crossword;
      bestPlacedWords = phasePlacedWords;
      phaseReached = phaseConfig.phase;
    }

    console.log({
      event: 'daily_density_phase',
      phase: phaseConfig.phase,
      previousBestCount,
      phasePlacedCount: phasePlacedWords.length,
      bestPlacedCount: bestPlacedWords.length,
      improvement,
      candidateCount: candidateEntries.length,
      elapsedMs: Date.now() - startedAt,
    });

    if (bestPlacedWords.length >= TARGET_MAX_PLACED_ENTRIES) break;
    if (bestPlacedWords.length >= MIN_PLACED_THEMED_ENTRIES && improvement < 2) break;
  }

  if (bestPlacedWords.length < MIN_PLACED_THEMED_ENTRIES && Date.now() < deadlineAt) {
    const maxFillPlaced = Math.floor(TARGET_MAX_PLACED_ENTRIES * 0.3);
    const needed = MIN_PLACED_THEMED_ENTRIES - bestPlacedWords.length;
    const fillMin = Math.max(needed + 6, 10);
    const fillMax = Math.min(fillMin + 18, 50);

    const fillCandidates = await getFillAssistEntries({
      topic: 'Daily General Crossword',
      difficulty: Difficulty.HARD,
      language,
      minCount: fillMin,
      maxCount: fillMax,
      gridSize,
      excludedWords: candidateEntries.map((entry) => entry.word),
      maxFillLength: gridSize,
    });

    const fillBudget = Math.max(0, maxFillPlaced);
    const cappedFillEntries = fillCandidates.entries
      .filter((entry) => entry.source === 'fill')
      .slice(0, fillBudget);

    candidateEntries = prepareDailyEntries([...candidateEntries, ...cappedFillEntries], gridSize, 300);

    console.log({
      event: 'daily_candidate_bucket_split',
      phase: 'fill-assist',
      split: getLengthBucketSplit(candidateEntries),
      candidateCount: candidateEntries.length,
      fillBudget,
      fillProvided: fillCandidates.entries.length,
      fillUsed: cappedFillEntries.length,
    });

    const fillRun = await getBestCrosswordPlacement({
      words: candidateEntries.map((entry) => entry.word),
      gridSize,
      attempts: Math.max(LAYOUT_ATTEMPTS_MICRO, 8),
      baseIterations: BASE_LAYOUT_ITERATIONS + 450,
      deadlineAt,
    });
    layoutAttemptsTotal += fillRun.attemptsUsed;

    const fillPlacedWords = Array.from(fillRun.crossword.puzzle!.words);
    const previousBestCount = bestPlacedWords.length;
    if (fillPlacedWords.length > bestPlacedWords.length) {
      bestCrossword = fillRun.crossword;
      bestPlacedWords = fillPlacedWords;
      phaseReached = 'fill-assist';
    }

    console.log({
      event: 'daily_fill_assist_phase',
      previousBestCount,
      fillPlacedCount: fillPlacedWords.length,
      finalBestCount: Math.max(bestPlacedWords.length, fillPlacedWords.length),
      elapsedMs: Date.now() - startedAt,
    });
  }

  const placedWords = bestPlacedWords;
  const placedWordSet = new Set(placedWords.map((word) => word.toUpperCase()));
  const placedEntries = candidateEntries.filter((entry) => placedWordSet.has(entry.word.toUpperCase()));
  const placedFillCount = placedEntries.filter((entry) => entry.source === 'fill').length;
  const placedThemeCount = Math.max(0, placedEntries.length - placedFillCount);
  const themeRatio = placedEntries.length > 0 ? placedThemeCount / placedEntries.length : 1;
  const deadlineHit = Date.now() >= deadlineAt;

  if (placedWords.length < MIN_PLACED_THEMED_ENTRIES) {
    console.warn({
      event: 'daily_minimum_not_reached',
      placedCount: placedWords.length,
      minimumRequired: MIN_PLACED_THEMED_ENTRIES,
      phaseReached,
      elapsedMs: Date.now() - startedAt,
      gridSize,
      deadlineHit,
    });
  }

  const clueMap = new Map<string, string>();
  candidateEntries.forEach((entry) => {
    if (placedWordSet.has(entry.word.toUpperCase()) && !clueMap.has(entry.word.toUpperCase())) {
      clueMap.set(entry.word.toUpperCase(), entry.clue);
    }
  });

  const missingPlacedWords = placedWords.filter((word) => !clueMap.has(word.toUpperCase()));
  const annotations = annotatePuzzle(bestCrossword.puzzle!, clueMap);

  const placementStats: PlacementStats = {
    placedCount: placedWords.length,
    placedThemeCount,
    placedFillCount,
    themeRatio,
    targetReached: placedWords.length >= MIN_PLACED_THEMED_ENTRIES,
    phaseReached,
    attempts: layoutAttemptsTotal,
    elapsedMs: Date.now() - startedAt,
    deadlineHit,
  };

  console.log({
    event: 'daily_generation_complete',
    gridSize,
    ...placementStats,
    finalCandidateCount: candidateEntries.length,
    missingClueCount: missingPlacedWords.length,
    finalClueCount: clueMap.size,
  });

  return {
    grid: bestCrossword.grid,
    annotations,
    puzzleDensity: bestCrossword.puzzleDensity,
    placementStats,
  };
};

export const CrosswordLogic = {
  getThemedCrossword,
  getDailyCrossword,
};
