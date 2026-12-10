
import { generateText, LanguageModel, Output } from 'ai';
import { gamesConfig } from '@/config/games';
import {
  ClueEntriesRangeSchema,
  TopicBrief,
  TopicBriefSchema,
  TopicCapacity,
  TopicCapacitySchema,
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
  type EntrySource,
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
import { THEME_WORDS_FILL_PROMPT, THEME_WORDS_PROMPT } from '../prompts/themedCrosswordPrompt';
import { TOPIC_CAPACITY_PROMPT } from '../prompts/topicCapacity';
import { BRIEF_PROMPT } from '../../common/topicBrief/briefPrompt';
import { DensityPhase, MIN_PLACED_THEMED_ENTRIES, PlacementStats, TARGET_MAX_PLACED_ENTRIES, TOTAL_DENSITY_BUDGET_MS } from '../utils';
import { getFillAssistEntries } from './generateFillWords';
import { ConflictDomainError } from '@/server/domain/errors';
import { containsBannedWord } from '../../common/topicBrief/badWordsChecker';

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
  [TopicCapacity.LOW]: gamesConfig.crossword.generation.themed.capacityProfiles.low,
  [TopicCapacity.MEDIUM]: gamesConfig.crossword.generation.themed.capacityProfiles.medium,
  [TopicCapacity.HIGH]: gamesConfig.crossword.generation.themed.capacityProfiles.high,
};


const getThemeWordCandidates = async (params: {
  topic: string;
  brief: TopicBrief;
  difficulty: Difficulty;
  language: Language;
  capacity: TopicCapacity;
  minCount?: number;
  maxCount?: number;
  coreEntries?: string[];
  recentAvoidWords?: string[];
  maxWordLength?: number;
  preferredMaxLength?: number;
  shortWordBias?: boolean;
  phase?: DensityPhase;
  model?: LanguageModel;
  usageTracker?: AiUsageTracker;
  abortSignal?: AbortSignal;
}): Promise<{ entries: ClueEntry[] }> => {
  try {
    throwIfAborted(params.abortSignal);

    // Capacity profile defines soft target/range; we then top up incrementally when needed.
    const profile = capacityProfileMap[params.capacity];
    const minCount = params.minCount ?? profile.min;
    const maxCount = params.maxCount ?? profile.max;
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
      `Target Entries: ${profile.target}`,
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
        ? THEME_WORDS_FILL_PROMPT({ minCount, maxCount, brief: params.brief })
        : THEME_WORDS_PROMPT({
          targetCount: profile.target,
          minCount,
          maxCount,
          brief: params.brief,
        });

    const activeModel = params.model ?? Config.aiConfig.model;
    const requestCandidates = async (requestMin: number, requestMax: number, usageTag: string) => {
      const requestStartedAt = Date.now();
      try {
        const response = await generateText(
          createGenerateTextConfig({
            systemPrompt,
            prompt,
            schema: ClueEntriesRangeSchema(requestMin, requestMax),
            options: { ...Config.aiConfig, model: activeModel },
            abortSignal: params.abortSignal,
          })
        );
        params.usageTracker?.record(usageTag, activeModel, response.usage, Date.now() - requestStartedAt);
        return normalizeEntries(
          response.output.entries.map((entry) => ({ ...entry, source: 'theme' as EntrySource }))
        , params.language);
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

    let mergedEntries = await requestCandidates(
      minCount,
      maxCount,
      coreEntries.length > 0 ? 'themeWordCandidatesFill' : 'themeWordCandidates'
    );

    // If strict schema fails or dedupe drops below minimum, retry with relaxed request.
    if (mergedEntries.length === 0) {
      throwIfAborted(params.abortSignal);
      mergedEntries = await requestCandidates(
        1,
        maxCount,
        coreEntries.length > 0 ? 'themeWordCandidatesFillRelaxed' : 'themeWordCandidatesRelaxed'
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
            systemPrompt: THEME_WORDS_FILL_PROMPT({ minCount: topUpMin, maxCount: topUpMax, brief: params.brief }),
            prompt: topUpPrompt,
            schema: ClueEntriesRangeSchema(1, topUpMax),
            options: { ...Config.aiConfig, model: activeModel },
            abortSignal: params.abortSignal,
          })
        );
        params.usageTracker?.record('themeWordCandidatesTopUp', activeModel, topUpResponse.usage, Date.now() - topUpStartedAt);
        mergedEntries = normalizeEntries([
          ...mergedEntries,
          ...topUpResponse.output.entries.map((entry) => ({ ...entry, source: 'theme' as EntrySource })),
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

export const generateThemedCrossword = async (
  topic: string,
  difficulty: Difficulty,
  locale: string,
  isMobile: boolean,
  recentAvoidWords: string[] = [],
  usageTracker?: AiUsageTracker,
  abortSignal?: AbortSignal,
) => {
    // Four-phase pipeline:
    // core themed pool -> density top-up -> micro-fill top-up -> capped fill-assist.
    const startedAt = Date.now();
    const deadlineAt = startedAt + TOTAL_DENSITY_BUDGET_MS;
  
    const language = locale === 'es' ? Language.Spanish : Language.English;
    // Grid size is device-dependent (mobile 11x11, desktop 15x15 in current config).
    const gridSize = isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength;

    if (containsBannedWord(topic)) {
        throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
    }

    throwIfAborted(abortSignal);
  
    const [brief, capacity] = await Promise.all([
      getTopicBrief(topic, usageTracker, abortSignal),
      getTopicCapacity(topic, usageTracker, abortSignal),
    ]);

    if (!brief.isValid) {
        throw new ConflictDomainError("Invalid topic provided", "INVALID_TOPIC");
    }

    throwIfAborted(abortSignal);
  
    let phaseReached: DensityPhase = 'core';
    let layoutAttemptsTotal = 0;
  
    const initialCandidates = await getThemeWordCandidates({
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
    });
  
    let candidateEntries = prepareEntriesForGrid(initialCandidates.entries, gridSize, 300, language);
  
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
          preferredMaxLength: Math.min(gamesConfig.crossword.generation.wordLength.themedPreferredMax, gridSize),
          minCountFn: (needed) => Math.max(needed + 8, 14),
          maxCountFn: (minCount) => Math.min(minCount + 20, 45),
          shortWordBias: true,
        },
        {
          phase: 'micro-fill',
          attempts: LAYOUT_ATTEMPTS_MICRO,
          preferredMaxLength: Math.min(gamesConfig.crossword.generation.wordLength.themedMicroPreferredMax, gridSize),
          minCountFn: (needed) => Math.max(needed + 6, 12),
          maxCountFn: (minCount) => Math.min(minCount + 20, 40),
          shortWordBias: true,
        },
      ];
  
    for (const phaseConfig of phases) {
      throwIfAborted(abortSignal);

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
        recentAvoidWords,
        minCount,
        maxCount,
        maxWordLength: gridSize,
        preferredMaxLength: phaseConfig.preferredMaxLength,
        shortWordBias: phaseConfig.shortWordBias,
        phase: phaseConfig.phase,
        model: gamesConfig.crossword.generation.themed.fillAssistModelOverride,
        usageTracker,
        abortSignal,
      });
  
      const filteredNewEntries = filterEntriesForGrid(
        normalizeEntries(phaseCandidates.entries, language),
        gridSize,
        phaseConfig.preferredMaxLength
      );
  
      candidateEntries = prepareEntriesForGrid([...candidateEntries, ...filteredNewEntries], gridSize, 300, language);
  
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
  
      if (bestPlacedWords.length >= TARGET_MAX_PLACED_ENTRIES) break;
      // If we are already above minimum and marginal gain is small, stop extra latency.
      if (bestPlacedWords.length >= MIN_PLACED_THEMED_ENTRIES && improvement < 2) break;
    }
  
    if (bestPlacedWords.length < MIN_PLACED_THEMED_ENTRIES && Date.now() < deadlineAt) {
      throwIfAborted(abortSignal);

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
        excludedWords: [...candidateEntries.map((entry) => entry.word), ...recentAvoidWords],
        brief,
        usageTracker,
        abortSignal,
      });
  
      const fillBudget = Math.max(0, maxFillPlaced);
      const cappedFillEntries = fillCandidates.entries
        .filter((entry) => entry.source === 'fill')
        .slice(0, fillBudget);
  
      candidateEntries = rebalanceEntriesForPacking(
        normalizeEntries([...candidateEntries, ...cappedFillEntries], language),
        gridSize,
        300
      );
  
      const fillRun = await getBestCrosswordPlacement({
        words: candidateEntries.map((entry) => entry.word),
        gridSize,
        attempts: Math.max(LAYOUT_ATTEMPTS_MICRO, 8),
        baseIterations: BASE_LAYOUT_ITERATIONS + 450,
        deadlineAt,
      });
      layoutAttemptsTotal += fillRun.attemptsUsed;
  
      const fillPlacedWords = Array.from(fillRun.crossword.puzzle!.words);
      // const previousBestCount = bestPlacedWords.length;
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
    const clueMap = new Map<string, string>();
  
    candidateEntries.forEach((entry) => {
      if (placedWordSet.has(entry.word.toUpperCase()) && !clueMap.has(entry.word.toUpperCase())) {
        clueMap.set(entry.word.toUpperCase(), entry.clue);
      }
    });
  
    // No secondary clue generation here: themed candidates already provide word+clue.
    // const missingPlacedWords = placedWords.filter((word) => !clueMap.has(word.toUpperCase()));
  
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
  
    return {
      category: brief.category,
      grid: bestCrossword.grid,
      annotations,
      puzzleDensity: bestCrossword.puzzleDensity,
      placementStats,
    };
  };
  
