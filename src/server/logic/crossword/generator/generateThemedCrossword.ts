
import { generateText, Output } from 'ai';
import { gamesConfig, type ReasoningEffort } from '@/config/games';
import {
  ClueEntriesRangeSchema,
  TopicBrief,
  TopicBriefSchema,
  TopicCapacity,
  TopicCapacitySchema,
  WordCandidatesSchema,
} from '@/server/logic/crossword/types';
import { annotatePuzzle } from '@/server/logic/crossword/generator/crosswordGenerator';
import {
  filterEntriesForGrid,
  MIN_GRID_WORD_LENGTH,
  normalizeEntries,
  normalizeWords,
  prepareEntriesForGrid,
  rebalanceEntriesForPacking,
  type ClueEntry,
} from '@/server/logic/crossword/generator/candidatePool';
import {
  BASE_LAYOUT_ITERATIONS,
  getBestCrosswordPlacement,
  LAYOUT_ATTEMPTS_CORE,
  LAYOUT_ATTEMPTS_DENSITY,
  LAYOUT_ATTEMPTS_MICRO,
} from '@/server/logic/crossword/generator/placementStrategy';
import { Difficulty, Language } from '@/server/logic/types';
import { createGenerateTextConfig, reasoningProviderOptions } from '@/server/logic/helpers';
import type { AiUsageTracker } from '@/server/logic/costs';
import { Config } from '../config';
import {
  THEME_WORD_LIST_FILL_PROMPT,
  THEME_WORD_LIST_PROMPT,
  THEMED_CLUES_PROMPT,
} from '../prompts/themedSplitPrompts';
import { TOPIC_CAPACITY_PROMPT } from '../prompts/topicCapacity';
import { BRIEF_PROMPT } from '../../common/topicBrief/briefPrompt';
import { DensityPhase, MIN_PLACED_THEMED_ENTRIES, PlacementStats, TARGET_MAX_PLACED_ENTRIES, TOTAL_DENSITY_BUDGET_MS } from '../utils';
import { getFillAssistEntries } from './generateFillWords';
import { ConflictDomainError } from '@/server/domain/errors';
import { containsBannedWord } from '../../common/topicBrief/badWordsChecker';

const themedConfig = gamesConfig.crossword.generation.themed;

// Layout search: stop when an attempt reaches the target placed count, or after
// this many consecutive attempts without improvement (measured: ~10x faster than
// running every attempt, losing ~1 placed word on 14x14 grids).
const PLACEMENT_PATIENCE = 2;

type ModelOptions = {
  model: string;
  temperature: number;
  reasoningEffort?: ReasoningEffort;
};

// Read at call time so config changes (e.g. benchmarks) apply without reloading the module.
const getWordModelOptions = (): ModelOptions => ({
  model: themedConfig.wordModel,
  temperature: Config.aiConfig.temperature,
  reasoningEffort: themedConfig.wordReasoningEffort,
});

const getClueModelOptions = (): ModelOptions => ({
  model: themedConfig.clueModel,
  temperature: Config.aiConfig.temperature,
  reasoningEffort: themedConfig.clueReasoningEffort,
});

const toAbortReason = (abortSignal?: AbortSignal): Error | null => {
  if (!abortSignal?.aborted) {
    return null;
  }

  if (abortSignal.reason instanceof Error) {
    return abortSignal.reason;
  }

  return new Error("This operation was aborted");
};

const throwIfAborted = (abortSignal?: AbortSignal): void => {
  const abortReason = toAbortReason(abortSignal);
  if (abortReason) {
    throw abortReason;
  }
};

const getTopicCapacity = async (
  topic: string,
  usageTracker?: AiUsageTracker,
  abortSignal?: AbortSignal,
): Promise<TopicCapacity> => {
  const topicAnalysisModel = gamesConfig.crossword.ai.auxiliaryModels?.topicAnalysis ?? gamesConfig.crossword.ai.model;
  const topicAnalysisTemperature = gamesConfig.crossword.ai.auxiliaryTemperatures?.topicAnalysis ?? 0;
  const topicAnalysisReasoningEffort = gamesConfig.crossword.ai.auxiliaryReasoningEfforts?.topicAnalysis;
  try {
    const requestStartedAt = Date.now();
    const response = await generateText({
      model: topicAnalysisModel,
      system: TOPIC_CAPACITY_PROMPT,
      prompt: `Topic: ${topic}`,
      temperature: topicAnalysisTemperature,
      providerOptions: reasoningProviderOptions(topicAnalysisReasoningEffort),
      abortSignal,
      output: Output.object({
        schema: TopicCapacitySchema,
      }),
    });

    usageTracker?.record('CrosswordTopicCapacity', topicAnalysisModel, response.usage, Date.now() - requestStartedAt);

    return response.output.capacity as TopicCapacity;
  } catch (error) {
    const abortReason = toAbortReason(abortSignal);
    if (abortReason) {
      throw abortReason;
    }

    throw error;
  }
};


const getTopicBrief = async (
  topic: string,
  usageTracker?: AiUsageTracker,
  abortSignal?: AbortSignal,
): Promise<TopicBrief> => {
  const topicAnalysisModel = gamesConfig.crossword.ai.auxiliaryModels?.topicAnalysis ?? gamesConfig.crossword.ai.model;
  const topicAnalysisTemperature = gamesConfig.crossword.ai.auxiliaryTemperatures?.topicAnalysis ?? 0;
  const topicAnalysisReasoningEffort = gamesConfig.crossword.ai.auxiliaryReasoningEfforts?.topicAnalysis;
  try {
    const requestStartedAt = Date.now();
    const response = await generateText({
      model: topicAnalysisModel,
      system: BRIEF_PROMPT,
      prompt: `Topic: ${topic}`,
      temperature: topicAnalysisTemperature,
      providerOptions: reasoningProviderOptions(topicAnalysisReasoningEffort),
      abortSignal,
      output: Output.object({
        schema: TopicBriefSchema,
      }),
    });

    usageTracker?.record('CrosswordTopicBrief', topicAnalysisModel, response.usage, Date.now() - requestStartedAt);

    return response.output;
  } catch (error) {
    const abortReason = toAbortReason(abortSignal);
    if (abortReason) {
      throw abortReason;
    }

    throw error;
  }
};

const capacityProfileMap: Record<TopicCapacity, { target: number; min: number; max: number }> = {
  [TopicCapacity.LOW]: themedConfig.capacityProfiles.low,
  [TopicCapacity.MEDIUM]: themedConfig.capacityProfiles.medium,
  [TopicCapacity.HIGH]: themedConfig.capacityProfiles.high,
};

// Placeholder for answers that still need a clue. normalizeEntries drops entries with an
// empty clue (daily relies on that), so theme answers carry this marker until the clue step.
const PENDING_CLUE = '__PENDING_CLUE__';

const toThemeEntries = (words: string[], language: Language): ClueEntry[] =>
  normalizeEntries(
    words.map((word) => ({ word, clue: PENDING_CLUE, source: 'theme' as const })),
    language
  );

/**
 * Asks the word model for ANSWERS ONLY (no clues). Clues are written later,
 * only for the answers that end up placed in the grid.
 */
const getThemeWordCandidates = async (params: {
  topic: string;
  brief: TopicBrief;
  difficulty: Difficulty;
  language: Language;
  capacity: TopicCapacity;
  minCount?: number;
  maxCount?: number;
  targetCount?: number;
  coreEntries?: string[];
  recentAvoidWords?: string[];
  maxWordLength?: number;
  preferredMaxLength?: number;
  shortWordBias?: boolean;
  phase?: DensityPhase | 'core-short';
  usageTracker?: AiUsageTracker;
  abortSignal?: AbortSignal;
}): Promise<{ entries: ClueEntry[] }> => {
  try {
    throwIfAborted(params.abortSignal);

    // Capacity profile defines soft target/range; we then top up incrementally when needed.
    const profile = capacityProfileMap[params.capacity];
    const minCount = params.minCount ?? profile.min;
    const maxCount = params.maxCount ?? profile.max;
    const targetCount = params.targetCount ?? profile.target;
    const coreEntries = normalizeWords(params.coreEntries ?? [], params.language);
    const recentAvoidWords = normalizeWords(params.recentAvoidWords ?? [], params.language).slice(0, 60);

    const themedPreferredMax = gamesConfig.crossword.generation.wordLength.themedPreferredMax;
    const preferredMaxLength =
      params.preferredMaxLength ?? Math.min(themedPreferredMax, params.maxWordLength ?? themedPreferredMax);

    const prompt = [
      `Topic: ${params.topic}`,
      `Difficulty: ${params.difficulty}`,
      `Language: ${params.language}`,
      `Answer Language: ${params.language}`,
      `Generation Phase: ${params.phase ?? 'core'}`,
      `Target Entries: ${targetCount}`,
      `Minimum Entries: ${minCount}`,
      `Soft Maximum Entries: ${maxCount}`,
      params.maxWordLength ? `Maximum Word Length: ${params.maxWordLength}` : undefined,
      `Preferred Length Range: ${MIN_GRID_WORD_LENGTH}-${preferredMaxLength}`,
      `Short Word Bias: ${params.shortWordBias ? 'HIGH' : 'NORMAL'}`,
      recentAvoidWords.length > 0 ? `RecentAvoidEntries: ${JSON.stringify(recentAvoidWords)}` : undefined,
      coreEntries.length > 0 ? `CoreEntries: ${JSON.stringify(coreEntries)}` : undefined,
    ]
      .filter(Boolean)
      .join('\n');

    const systemPrompt =
      coreEntries.length > 0
        ? THEME_WORD_LIST_FILL_PROMPT({ minCount, maxCount, brief: params.brief })
        : THEME_WORD_LIST_PROMPT({ targetCount, minCount, maxCount, brief: params.brief });

    const wordModelOptions = getWordModelOptions();
    const requestCandidates = async (requestMin: number, requestMax: number, usageTag: string) => {
      const requestStartedAt = Date.now();
      try {
        const response = await generateText(
          createGenerateTextConfig({
            systemPrompt,
            prompt,
            schema: WordCandidatesSchema(requestMin, requestMax),
            options: wordModelOptions,
            abortSignal: params.abortSignal,
          })
        );
        params.usageTracker?.record(usageTag, wordModelOptions.model, response.usage, Date.now() - requestStartedAt);
        return toThemeEntries(response.output.entries, params.language);
      } catch (error) {
        const abortReason = toAbortReason(params.abortSignal);
        if (abortReason) {
          throw abortReason;
        }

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

    const tagSuffix = params.phase === 'core-short' ? 'Short' : '';
    let mergedEntries = await requestCandidates(
      minCount,
      maxCount,
      (coreEntries.length > 0 ? 'themeWordCandidatesFill' : 'themeWordCandidates') + tagSuffix
    );

    // If strict schema fails or dedupe drops below minimum, retry with relaxed request.
    if (mergedEntries.length === 0) {
      throwIfAborted(params.abortSignal);
      mergedEntries = await requestCandidates(
        1,
        maxCount,
        (coreEntries.length > 0 ? 'themeWordCandidatesFillRelaxed' : 'themeWordCandidatesRelaxed') + tagSuffix
      );
    }

    for (let round = 0; round < 2 && mergedEntries.length < minCount; round += 1) {
      throwIfAborted(params.abortSignal);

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
        recentAvoidWords.length > 0 ? `RecentAvoidEntries: ${JSON.stringify(recentAvoidWords)}` : undefined,
        `CoreEntries: ${JSON.stringify([...coreEntries, ...mergedEntries.map((entry) => entry.word)])}`,
      ]
        .filter(Boolean)
        .join('\n');

      const topUpStartedAt = Date.now();
      try {
        const topUpResponse = await generateText(
          createGenerateTextConfig({
            systemPrompt: THEME_WORD_LIST_FILL_PROMPT({ minCount: topUpMin, maxCount: topUpMax, brief: params.brief }),
            prompt: topUpPrompt,
            schema: WordCandidatesSchema(1, topUpMax),
            options: wordModelOptions,
            abortSignal: params.abortSignal,
          })
        );
        params.usageTracker?.record('themeWordCandidatesTopUp' + tagSuffix, wordModelOptions.model, topUpResponse.usage, Date.now() - topUpStartedAt);
        mergedEntries = normalizeEntries([
          ...mergedEntries,
          ...toThemeEntries(topUpResponse.output.entries, params.language),
        ], params.language);
      } catch (error) {
        const abortReason = toAbortReason(params.abortSignal);
        if (abortReason) {
          throw abortReason;
        }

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

    return { entries: boundedEntries };
  } catch (error) {
    const abortReason = toAbortReason(params.abortSignal);
    if (abortReason) {
      throw abortReason;
    }

    console.error(error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to generate themed crossword word candidates: ${errorMessage}`);
  }
};

// Strip accents but keep Ñ (NFD splits Ñ into N + U+0303, which we preserve).
const toCrosswordLetters = (text: string) =>
  text.toUpperCase().normalize('NFD').replace(/[̀-̂̄-ͯ]/g, '').normalize('NFC');

// True when the clue contains the answer as a whole word (e.g. PLUTON in "Plutón es...").
const clueLeaksAnswer = (clue: string, word: string) =>
  toCrosswordLetters(clue).split(/[^\p{L}]+/u).includes(word);

const chunk = <T,>(items: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
};

/**
 * Writes clues for the given placed words, in parallel batches. Every batch sees
 * the full list of placed answers so clues stay distinguishable across the puzzle.
 * Returns a map keyed by UPPERCASE word; words the model skipped are left out.
 */
const writeCluesForWords = async (params: {
  words: string[];
  allPlacedWords: string[];
  topic: string;
  brief: TopicBrief;
  difficulty: Difficulty;
  language: Language;
  batchSize: number;
  usageTag: string;
  /** First pass drops clues that contain their answer so they get rewritten; the retry pass only logs them. */
  rejectLeakingClues: boolean;
  usageTracker?: AiUsageTracker;
  abortSignal?: AbortSignal;
}): Promise<Map<string, string>> => {
  const clues = new Map<string, string>();
  const clueModelOptions = getClueModelOptions();
  const systemPrompt = THEMED_CLUES_PROMPT({ brief: params.brief });

  const writeBatch = async (batch: string[]) => {
    const batchSet = new Set(batch);
    const prompt = [
      `Topic: ${params.topic}`,
      `Difficulty: ${params.difficulty}`,
      `Language: ${params.language}`,
      `AnswersToClue: ${JSON.stringify(batch)}`,
      `OtherAnswersInPuzzle: ${JSON.stringify(params.allPlacedWords.filter((word) => !batchSet.has(word)))}`,
    ].join('\n');

    const requestStartedAt = Date.now();
    try {
      const response = await generateText(
        createGenerateTextConfig({
          systemPrompt,
          prompt,
          schema: ClueEntriesRangeSchema(1, batch.length),
          options: clueModelOptions,
          abortSignal: params.abortSignal,
        })
      );
      params.usageTracker?.record(params.usageTag, clueModelOptions.model, response.usage, Date.now() - requestStartedAt);

      for (const entry of response.output.entries) {
        const word = entry.word.toUpperCase();
        const clue = entry.clue.trim();
        // Only accept clues for words we asked about.
        if (!batchSet.has(word) || clues.has(word) || clue.length === 0) continue;
        if (clueLeaksAnswer(clue, word)) {
          console.warn({ event: 'themed_clue_leaks_answer', word, clue, rejected: params.rejectLeakingClues });
          if (params.rejectLeakingClues) continue;
        }
        clues.set(word, clue);
      }
    } catch (error) {
      const abortReason = toAbortReason(params.abortSignal);
      if (abortReason) {
        throw abortReason;
      }

      console.warn({
        event: 'themed_clue_batch_failed',
        batchSize: batch.length,
        model: clueModelOptions.model,
        elapsedMs: Date.now() - requestStartedAt,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  await Promise.all(chunk(params.words, Math.max(1, params.batchSize)).map(writeBatch));
  return clues;
};

export const generateThemedCrossword = async (
  topic: string,
  difficulty: Difficulty,
  locale: string,
  isMobile: boolean,
  recentAvoidWords: string[] = [],
  usageTracker?: AiUsageTracker,
  abortSignal?: AbortSignal,
) => {
    // Pipeline:
    // brief+capacity -> [core words || short words] -> layout -> (density / micro-fill top-ups if needed)
    // -> capped fill-assist rescue -> clues for placed words only (parallel batches).
    const startedAt = Date.now();
    const deadlineAt = startedAt + TOTAL_DENSITY_BUDGET_MS;
    const timings: Record<string, number> = {};
    const markTiming = (label: string, since: number) => {
      timings[label] = (timings[label] ?? 0) + (Date.now() - since);
    };

    const language = locale === 'es' ? Language.Spanish : Language.English;
    // Grid size is device-dependent (mobile 14x14, desktop 15x15 in current config).
    const gridSize = isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength;

    if (containsBannedWord(topic)) {
        throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
    }

    throwIfAborted(abortSignal);

    let stepStartedAt = Date.now();
    const [brief, capacity] = await Promise.all([
      getTopicBrief(topic, usageTracker, abortSignal),
      getTopicCapacity(topic, usageTracker, abortSignal),
    ]);
    markTiming('briefMs', stepStartedAt);

    if (!brief.isValid) {
        throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
    }

    throwIfAborted(abortSignal);

    let phaseReached: DensityPhase = 'core';
    let layoutAttemptsTotal = 0;

    const runPlacement = async (words: string[], attempts: number, baseIterations: number) => {
      const placementStartedAt = Date.now();
      const run = await getBestCrosswordPlacement({
        words,
        gridSize,
        attempts,
        baseIterations,
        deadlineAt,
        targetPlacedCount: TARGET_MAX_PLACED_ENTRIES,
        patience: PLACEMENT_PATIENCE,
        abortSignal,
      });
      markTiming('placementMs', placementStartedAt);
      layoutAttemptsTotal += run.attemptsUsed;
      return run;
    };

    const microPreferredMax = Math.min(gamesConfig.crossword.generation.wordLength.themedMicroPreferredMax, gridSize);

    // Core + short-word requests run in parallel: the short list is what the density
    // phase used to request afterwards, so most puzzles no longer need a second round trip.
    stepStartedAt = Date.now();
    const [coreCandidates, shortCandidates] = await Promise.all([
      getThemeWordCandidates({
        topic,
        difficulty,
        language,
        brief,
        capacity,
        recentAvoidWords,
        maxWordLength: gridSize,
        preferredMaxLength: Math.min(gamesConfig.crossword.generation.wordLength.themedPreferredMax, gridSize),
        shortWordBias: true,
        phase: 'core',
        usageTracker,
        abortSignal,
      }),
      getThemeWordCandidates({
        topic,
        difficulty,
        language,
        brief,
        capacity,
        recentAvoidWords,
        minCount: 16,
        maxCount: 30,
        targetCount: 24,
        maxWordLength: microPreferredMax,
        preferredMaxLength: microPreferredMax,
        shortWordBias: true,
        phase: 'core-short',
        usageTracker,
        abortSignal,
      }),
    ]);
    markTiming('wordsMs', stepStartedAt);

    let candidateEntries = prepareEntriesForGrid(
      [...coreCandidates.entries, ...shortCandidates.entries],
      gridSize,
      300,
      language
    );

    const bestRun = await runPlacement(
      candidateEntries.map((entry) => entry.word),
      LAYOUT_ATTEMPTS_CORE,
      BASE_LAYOUT_ITERATIONS
    );

    let bestCrossword = bestRun.crossword;
    let bestPlacedWords = Array.from(bestCrossword.puzzle!.words);

    const phases: Array<{
      phase: DensityPhase;
      attempts: number;
      preferredMaxLength: number;
      iterationBonus: number;
      minCountFn: (needed: number) => number;
      maxCountFn: (minCount: number) => number;
      shortWordBias: boolean;
    }> = [
        {
          phase: 'density',
          attempts: LAYOUT_ATTEMPTS_DENSITY,
          preferredMaxLength: Math.min(gamesConfig.crossword.generation.wordLength.themedPreferredMax, gridSize),
          iterationBonus: 0,
          minCountFn: (needed) => Math.max(needed + 8, 14),
          maxCountFn: (minCount) => Math.min(minCount + 20, 45),
          shortWordBias: true,
        },
        {
          phase: 'micro-fill',
          attempts: LAYOUT_ATTEMPTS_MICRO,
          preferredMaxLength: microPreferredMax,
          iterationBonus: 100,
          minCountFn: (needed) => Math.max(needed + 6, 12),
          maxCountFn: (minCount) => Math.min(minCount + 20, 40),
          shortWordBias: true,
        },
      ];

    for (const phaseConfig of phases) {
      throwIfAborted(abortSignal);

      // With the short-word list already in the pool, extra phases only run below the minimum.
      if (Date.now() >= deadlineAt) break;
      if (bestPlacedWords.length >= MIN_PLACED_THEMED_ENTRIES) break;

      const previousBestCount = bestPlacedWords.length;
      const needed = Math.max(MIN_PLACED_THEMED_ENTRIES - previousBestCount, 0);
      const minCount = phaseConfig.minCountFn(needed);
      const maxCount = phaseConfig.maxCountFn(minCount);

      stepStartedAt = Date.now();
      const phaseCandidates = await getThemeWordCandidates({
        topic,
        difficulty,
        language,
        brief,
        capacity,
        coreEntries: candidateEntries.map((entry) => entry.word),
        recentAvoidWords,
        minCount,
        maxCount,
        maxWordLength: gridSize,
        preferredMaxLength: phaseConfig.preferredMaxLength,
        shortWordBias: phaseConfig.shortWordBias,
        phase: phaseConfig.phase,
        usageTracker,
        abortSignal,
      });
      markTiming('wordsMs', stepStartedAt);

      const filteredNewEntries = filterEntriesForGrid(
        normalizeEntries(phaseCandidates.entries, language),
        gridSize,
        phaseConfig.preferredMaxLength
      );

      candidateEntries = prepareEntriesForGrid([...candidateEntries, ...filteredNewEntries], gridSize, 300, language);

      const phaseRun = await runPlacement(
        candidateEntries.map((entry) => entry.word),
        phaseConfig.attempts,
        BASE_LAYOUT_ITERATIONS + phaseConfig.iterationBonus
      );

      const phasePlacedWords = Array.from(phaseRun.crossword.puzzle!.words);

      if (phasePlacedWords.length > bestPlacedWords.length) {
        // Keep only strictly better layouts by placed word count.
        bestCrossword = phaseRun.crossword;
        bestPlacedWords = phasePlacedWords;
        phaseReached = phaseConfig.phase;
      }
    }

    if (bestPlacedWords.length < MIN_PLACED_THEMED_ENTRIES && Date.now() < deadlineAt) {
      throwIfAborted(abortSignal);

      // Last rescue phase with controlled non-themed fill (max ~30% of target placed entries).
      const maxFillPlaced = Math.floor(TARGET_MAX_PLACED_ENTRIES * 0.3);
      const needed = MIN_PLACED_THEMED_ENTRIES - bestPlacedWords.length;
      const fillMin = Math.max(needed + 6, 10);
      const fillMax = Math.min(fillMin + 18, 50);

      stepStartedAt = Date.now();
      const fillCandidates = await getFillAssistEntries({
        topic,
        difficulty,
        language,
        minCount: fillMin,
        maxCount: fillMax,
        gridSize,
        excludedWords: [...candidateEntries.map((entry) => entry.word), ...recentAvoidWords],
        brief,
        usageTracker,
        abortSignal,
      });
      markTiming('wordsMs', stepStartedAt);

      const fillBudget = Math.max(0, maxFillPlaced);
      const cappedFillEntries = fillCandidates.entries
        .filter((entry) => entry.source === 'fill')
        .slice(0, fillBudget);

      candidateEntries = rebalanceEntriesForPacking(
        normalizeEntries([...candidateEntries, ...cappedFillEntries], language),
        gridSize,
        300
      );

      const fillRun = await runPlacement(
        candidateEntries.map((entry) => entry.word),
        Math.max(LAYOUT_ATTEMPTS_MICRO, 8),
        BASE_LAYOUT_ITERATIONS + 150
      );

      const fillPlacedWords = Array.from(fillRun.crossword.puzzle!.words);
      if (fillPlacedWords.length > bestPlacedWords.length) {
        bestCrossword = fillRun.crossword;
        bestPlacedWords = fillPlacedWords;
        phaseReached = 'fill-assist';
      }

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

    // Clues: fill-assist entries already carry one; theme entries get theirs now,
    // only for the words that made it into the grid.
    const clueMap = new Map<string, string>();
    placedEntries.forEach((entry) => {
      const key = entry.word.toUpperCase();
      if (entry.clue && entry.clue !== PENDING_CLUE && !clueMap.has(key)) {
        clueMap.set(key, entry.clue);
      }
    });

    const allPlacedUpper = placedWords.map((word) => word.toUpperCase());
    const missingClues = () => allPlacedUpper.filter((word) => !clueMap.has(word));

    throwIfAborted(abortSignal);
    stepStartedAt = Date.now();
    for (const [attempt, batchSize] of [[0, themedConfig.clueBatchSize], [1, Number.MAX_SAFE_INTEGER]] as const) {
      const missing = missingClues();
      if (missing.length === 0) break;

      const written = await writeCluesForWords({
        words: missing,
        allPlacedWords: allPlacedUpper,
        topic,
        brief,
        difficulty,
        language,
        // Retry pass sends every remaining word in a single request.
        batchSize,
        usageTag: attempt === 0 ? 'themedClues' : 'themedCluesRetry',
        rejectLeakingClues: attempt === 0,
        usageTracker,
        abortSignal,
      });
      written.forEach((clue, word) => clueMap.set(word, clue));
    }
    markTiming('cluesMs', stepStartedAt);

    const stillMissing = missingClues();
    if (stillMissing.length > 0) {
      throw new Error(`Failed to write clues for placed words: ${stillMissing.join(', ')}`);
    }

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

    console.info({
      event: 'themed_crossword_generation_timing',
      gridSize,
      placedCount: placedWords.length,
      phaseReached,
      totalMs: placementStats.elapsedMs,
      ...timings,
    });

    return {
      category: brief.category,
      grid: bestCrossword.grid,
      annotations,
      puzzleDensity: bestCrossword.puzzleDensity,
      placementStats,
    };
  };
