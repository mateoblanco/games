import { generateText } from 'ai';
import {
  ClueEntriesRangeSchema,
} from '@/server/logic/crossword/types';
import { annotatePuzzle } from '@/server/logic/crossword/generator/crosswordGenerator';
import {
  filterEntriesForGrid,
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
import { createGenerateTextConfig } from '@/server/logic/helpers';
import { logUsage } from '@/server/logic/costs';
import { Config } from '../config';
import { DAILY_CROSSWORD_PROMPT } from '../prompts/dailyCrosswordPrompt';
import {
  DAILY_GENERATION_PROFILE,
  DensityPhase,
  type DailyGenerationProfile,
  MINI_DAILY_GENERATION_PROFILE,
  PlacementStats,
  TOTAL_DENSITY_BUDGET_MS,
} from '../utils';
import { getFillAssistEntries } from './generateFillWords';


export type DailyCrosswordVariant = 'classic' | 'mini';

const getDailyWordCandidates = async (params: {
    difficulty: Difficulty;
    language: Language;
    profile: DailyGenerationProfile;
    minCount?: number;
    maxCount?: number;
    coreEntries?: string[];
    phase?: DensityPhase;
  }): Promise<{ entries: ClueEntry[] }> => {
    try {
      const minCount = params.minCount ?? params.profile.min;
      const maxCount = params.maxCount ?? params.profile.max;
      const coreEntries = normalizeWords(params.coreEntries ?? []);
  
      const prompt = [
        'Topic: Daily General Crossword',
        `Difficulty: ${params.difficulty}`,
        `Language: ${params.language}`,
        `Answer Language: ${params.language}`,
        `Generation Phase: ${params.phase ?? 'core'}`,
        `Target Entries: ${params.profile.target}`,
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
                targetCount: params.profile.target,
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
                targetCount: params.profile.target,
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
  
      return { entries: boundedEntries };
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to generate daily crossword word candidates: ${errorMessage}`);
    }
  };

export const generateDailyCrossword = async (params: {
  locale: string;
  isMobile: boolean;
  variant?: DailyCrosswordVariant;
}) => {
    const startedAt = Date.now();
    const deadlineAt = startedAt + TOTAL_DENSITY_BUDGET_MS;
    const variant = params.variant ?? 'classic';
    const profile = variant === 'mini' ? MINI_DAILY_GENERATION_PROFILE : DAILY_GENERATION_PROFILE;
    const isMini = variant === 'mini';
  
    const language = params.locale === 'es' ? Language.Spanish : Language.English;
    const gridSize = isMini ? 5 : (params.isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength);
  
    let phaseReached: DensityPhase = 'core';
    let layoutAttemptsTotal = 0;
  
    const initialCandidates = await getDailyWordCandidates({
      difficulty: Difficulty.HARD,
      language,
      profile,
      phase: 'core',
    });
  
    let candidateEntries = rebalanceEntriesForPacking(
      filterEntriesForGrid(normalizeEntries(initialCandidates.entries), gridSize),
      gridSize
    );
  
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
    }> = isMini
      ? [
          {
            phase: 'density',
            attempts: LAYOUT_ATTEMPTS_DENSITY,
            minCountFn: (needed) => Math.max(needed + 4, 8),
            maxCountFn: (minCount) => Math.min(minCount + 10, profile.max),
          },
          {
            phase: 'micro-fill',
            attempts: LAYOUT_ATTEMPTS_MICRO,
            minCountFn: (needed) => Math.max(needed + 3, 6),
            maxCountFn: (minCount) => Math.min(minCount + 8, profile.max),
          },
        ]
      : [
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
      if (bestPlacedWords.length >= profile.targetMaxPlacedEntries) break;
  
      const previousBestCount = bestPlacedWords.length;
      const needed = Math.max(profile.minPlacedEntries - previousBestCount, 0);
      const minCount = phaseConfig.minCountFn(needed);
      const maxCount = phaseConfig.maxCountFn(minCount);
  
      const phaseCandidates = await getDailyWordCandidates({
        difficulty: Difficulty.HARD,
        language,
        profile,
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
  
      if (bestPlacedWords.length >= profile.targetMaxPlacedEntries) break;
      if (bestPlacedWords.length >= profile.minPlacedEntries && improvement < 2) break;
    }
  
    if (bestPlacedWords.length < profile.minPlacedEntries && Date.now() < deadlineAt) {
      const maxFillPlaced = Math.floor(profile.targetMaxPlacedEntries * 0.3);
      const needed = profile.minPlacedEntries - bestPlacedWords.length;
      const fillMin = isMini ? Math.max(needed + 2, 4) : Math.max(needed + 6, 10);
      const fillMax = isMini ? Math.min(fillMin + 8, profile.max) : Math.min(fillMin + 18, 50);
  
      const fillCandidates = await getFillAssistEntries({
        topic: 'Daily General Crossword',
        difficulty: Difficulty.HARD,
        language,
        minCount: fillMin,
        maxCount: fillMax,
        targetCount: profile.target,
        gridSize,
        excludedWords: candidateEntries.map((entry) => entry.word),
        maxFillLength: gridSize,
      });
  
      const fillBudget = Math.max(0, maxFillPlaced);
      const cappedFillEntries = fillCandidates.entries
        .filter((entry) => entry.source === 'fill')
        .slice(0, fillBudget);
  
      candidateEntries = prepareEntriesForGrid([...candidateEntries, ...cappedFillEntries], gridSize, 300);
  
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
  
    if (placedWords.length < profile.minPlacedEntries) {
      console.warn({
        event: 'daily_minimum_not_reached',
        placedCount: placedWords.length,
        minimumRequired: profile.minPlacedEntries,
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
  
    // const missingPlacedWords = placedWords.filter((word) => !clueMap.has(word.toUpperCase()));
    const annotations = annotatePuzzle(bestCrossword.puzzle!, clueMap);
  
    const placementStats: PlacementStats = {
      placedCount: placedWords.length,
      placedThemeCount,
      placedFillCount,
      themeRatio,
      targetReached: placedWords.length >= profile.minPlacedEntries,
      phaseReached,
      attempts: layoutAttemptsTotal,
      elapsedMs: Date.now() - startedAt,
      deadlineHit,
    };
  
    return {
      grid: bestCrossword.grid,
      annotations,
      puzzleDensity: bestCrossword.puzzleDensity,
      placementStats,
    };
  };
