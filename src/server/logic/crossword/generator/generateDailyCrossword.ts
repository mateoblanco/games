import { generateText } from 'ai';
import {
  ClueEntriesRangeSchema,
  ClueEntriesRangeSchemaWithWordLength,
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
export type MiniCoverageMetrics = {
  blockedCells: number;
  filledCells: number;
  coverageRatio: number;
};

type CrosswordPlacementCandidate = Awaited<ReturnType<typeof getBestCrosswordPlacement>>["crossword"];

const MINI_COVERAGE_TARGET_BLOCKED_CELLS = 2;
const MINI_COVERAGE_FALLBACK_BLOCKED_CELLS = 3;
const MINI_TOTAL_BUDGET_MS = 35000;
const MINI_MAX_WORD_LENGTH = 5;
const MINI_INITIAL_CANDIDATE_MIN = 18;
const MINI_INITIAL_CANDIDATE_MAX = 52;
const MINI_MAX_CANDIDATES = 320;
const MINI_RESCUE_ROUNDS = 4;
const MINI_RECOVERY_CANDIDATE_MIN = 10;
const MINI_RECOVERY_CANDIDATE_MAX = 28;

const MINI_EMERGENCY_ENTRIES: Partial<Record<Language, ClueEntry[]>> = {
  [Language.English]: [
    { word: 'AREA', clue: 'A region or section', source: 'fill' },
    { word: 'NOTE', clue: 'A brief written message', source: 'fill' },
    { word: 'STAR', clue: 'A bright object in the night sky', source: 'fill' },
    { word: 'ROSE', clue: 'A common flower', source: 'fill' },
    { word: 'LINE', clue: 'A long narrow mark', source: 'fill' },
    { word: 'MUSIC', clue: 'Organized sound', source: 'fill' },
    { word: 'RIVER', clue: 'A natural flowing watercourse', source: 'fill' },
    { word: 'CLOUD', clue: 'A visible mass in the sky', source: 'fill' },
    { word: 'OCEAN', clue: 'A vast body of salt water', source: 'fill' },
    { word: 'SOLAR', clue: 'Related to the sun', source: 'fill' },
    { word: 'TABLE', clue: 'Furniture with a flat top', source: 'fill' },
    { word: 'PLANT', clue: 'A living organism that grows in soil', source: 'fill' },
    { word: 'COLOR', clue: 'Visual property like red or blue', source: 'fill' },
    { word: 'TRAIL', clue: 'A path through nature', source: 'fill' },
  ],
  [Language.Spanish]: [
    { word: 'AREA', clue: 'Region o zona', source: 'fill' },
    { word: 'NOTA', clue: 'Apunte breve', source: 'fill' },
    { word: 'ROSA', clue: 'Flor comun', source: 'fill' },
    { word: 'LINEA', clue: 'Trazo largo y fino', source: 'fill' },
    { word: 'RITMO', clue: 'Patron de una melodia', source: 'fill' },
    { word: 'NUBE', clue: 'Masa visible en el cielo', source: 'fill' },
    { word: 'MAR', clue: 'Gran masa de agua salada', source: 'fill' },
    { word: 'SOLAR', clue: 'Relativo al sol', source: 'fill' },
    { word: 'ARBOL', clue: 'Planta grande con tronco', source: 'fill' },
    { word: 'COLOR', clue: 'Propiedad visual', source: 'fill' },
    { word: 'RUTA', clue: 'Camino para llegar a un lugar', source: 'fill' },
    { word: 'NIVEL', clue: 'Grado o altura', source: 'fill' },
    { word: 'TRAMA', clue: 'Estructura de una historia', source: 'fill' },
    { word: 'CAMPO', clue: 'Terreno abierto', source: 'fill' },
  ],
};

const recoverMiniCandidatesForPlacement = async (params: {
  candidateEntries: ClueEntry[];
  language: Language;
  profile: DailyGenerationProfile;
  gridSize: number;
  deadlineAt: number;
}): Promise<ClueEntry[]> => {
  if (params.candidateEntries.length > 0) {
    return params.candidateEntries;
  }

  if (Date.now() < params.deadlineAt) {
    const fillTopUp = await getFillAssistEntries({
      topic: 'Daily General Crossword',
      difficulty: Difficulty.HARD,
      language: params.language,
      minCount: MINI_RECOVERY_CANDIDATE_MIN,
      maxCount: MINI_RECOVERY_CANDIDATE_MAX,
      targetCount: params.profile.target,
      gridSize: params.gridSize,
      excludedWords: [],
      maxFillLength: MINI_MAX_WORD_LENGTH,
    });

    const recoveredFromFill = rebalanceMiniEntriesForCoverage(
      normalizeEntries(fillTopUp.entries),
      params.gridSize
    );

    if (recoveredFromFill.length > 0) {
      console.warn({
        event: 'mini_candidates_recovered_with_fill_topup',
        count: recoveredFromFill.length,
      });
      return recoveredFromFill;
    }
  }

  const emergencyPool =
    MINI_EMERGENCY_ENTRIES[params.language] ??
    MINI_EMERGENCY_ENTRIES[Language.SpanishLatam] ??
    MINI_EMERGENCY_ENTRIES[Language.English] ??
    [];
  const recoveredFromEmergencyPool = rebalanceMiniEntriesForCoverage(
    normalizeEntries(emergencyPool),
    params.gridSize
  );

  if (recoveredFromEmergencyPool.length > 0) {
    console.warn({
      event: 'mini_candidates_recovered_with_emergency_pool',
      count: recoveredFromEmergencyPool.length,
    });
  }

  return recoveredFromEmergencyPool;
};

const getPlacedWordsCount = (crossword: CrosswordPlacementCandidate): number =>
  crossword.puzzle ? crossword.puzzle.words.size : 0;

const hasMiniCrossLetters = (word: string): boolean => /[EARSNTOIL]/.test(word);

const scoreMiniEntryForCoverage = (entry: ClueEntry): number => {
  const len = entry.word.length;
  const lengthScore = len === 3 ? 18 : len === 4 ? 14 : 10;
  const crossScore = [...new Set(entry.word.split(''))].reduce(
    (score, letter) => score + ('EARSNTOIL'.includes(letter) ? 2 : 0),
    0
  );
  const sourceScore = entry.source === 'theme' ? 2 : 0;
  return lengthScore + crossScore + sourceScore + (hasMiniCrossLetters(entry.word) ? 2 : 0);
};

const rebalanceMiniEntriesForCoverage = (
  entries: ClueEntry[],
  gridSize: number,
  maxCandidates = MINI_MAX_CANDIDATES
): ClueEntry[] => {
  const eligible = filterEntriesForGrid(entries, gridSize, MINI_MAX_WORD_LENGTH);
  if (eligible.length === 0) return [];

  const uniqueByWord = new Map<string, ClueEntry>();
  eligible.forEach((entry) => {
    uniqueByWord.set(entry.word, entry);
  });

  const all = Array.from(uniqueByWord.values());
  const target = Math.min(maxCandidates, all.length);

  const byScore = (a: ClueEntry, b: ClueEntry) => {
    const diff = scoreMiniEntryForCoverage(b) - scoreMiniEntryForCoverage(a);
    if (diff !== 0) return diff;
    return a.word.length - b.word.length;
  };

  const len3 = all.filter((entry) => entry.word.length === 3).sort(byScore);
  const len4 = all.filter((entry) => entry.word.length === 4).sort(byScore);
  const len5 = all.filter((entry) => entry.word.length === 5).sort(byScore);

  const minLen3 = Math.floor(target * 0.55);
  const minLen4 = Math.floor(target * 0.3);
  const maxLen5 = Math.max(6, Math.floor(target * 0.15));

  const selected: ClueEntry[] = [];
  const seen = new Set<string>();
  const takeFrom = (bucket: ClueEntry[], limit: number) => {
    let remaining = limit;
    for (const entry of bucket) {
      if (remaining <= 0) break;
      if (seen.has(entry.word)) continue;
      selected.push(entry);
      seen.add(entry.word);
      remaining -= 1;
    }
  };

  takeFrom(len3, minLen3);
  takeFrom(len4, minLen4);
  takeFrom(len5, maxLen5);

  const prioritized = [...len3, ...len4, ...len5];
  for (const entry of prioritized) {
    if (selected.length >= target) break;
    if (seen.has(entry.word)) continue;
    if (entry.word.length === 5) {
      const currentLen5 = selected.filter((item) => item.word.length === 5).length;
      if (currentLen5 >= maxLen5) continue;
    }
    selected.push(entry);
    seen.add(entry.word);
  }

  return selected;
};

export const getMiniCoverageMetrics = (grid: string[]): MiniCoverageMetrics => {
  const totalCells = grid.reduce((total, row) => total + row.length, 0);
  const blockedCells = grid.reduce(
    (total, row) => total + row.split('').filter((cell) => cell === '#').length,
    0
  );
  const filledCells = Math.max(0, totalCells - blockedCells);

  return {
    blockedCells,
    filledCells,
    coverageRatio: totalCells > 0 ? filledCells / totalCells : 0,
  };
};

export const isBetterMiniCoverageCandidate = (
  candidate: Awaited<ReturnType<typeof getBestCrosswordPlacement>>["crossword"],
  best: Awaited<ReturnType<typeof getBestCrosswordPlacement>>["crossword"] | null
): boolean => {
  if (!best) return true;

  const candidateCoverage = getMiniCoverageMetrics(candidate.grid ?? []);
  const bestCoverage = getMiniCoverageMetrics(best.grid ?? []);

  if (candidateCoverage.blockedCells !== bestCoverage.blockedCells) {
    return candidateCoverage.blockedCells < bestCoverage.blockedCells;
  }

  if (candidateCoverage.filledCells !== bestCoverage.filledCells) {
    return candidateCoverage.filledCells > bestCoverage.filledCells;
  }

  const candidatePlacedCount = getPlacedWordsCount(candidate);
  const bestPlacedCount = getPlacedWordsCount(best);
  if (candidatePlacedCount !== bestPlacedCount) {
    return candidatePlacedCount > bestPlacedCount;
  }

  return (candidate.puzzleDensity ?? 0) > (best.puzzleDensity ?? 0);
};

const getDailyWordCandidates = async (params: {
    difficulty: Difficulty;
    language: Language;
    profile: DailyGenerationProfile;
    minCount?: number;
    maxCount?: number;
    coreEntries?: string[];
    phase?: DensityPhase;
    maxWordLengthHint?: number;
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
        params.maxWordLengthHint ? `Allowed Length Range: 3-${params.maxWordLengthHint}` : undefined,
        params.maxWordLengthHint ? 'Priority: Prefer shorter high-crossing entries.' : undefined,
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
              schema: params.maxWordLengthHint
                ? ClueEntriesRangeSchemaWithWordLength(requestMin, requestMax, params.maxWordLengthHint)
                : ClueEntriesRangeSchema(requestMin, requestMax),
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
          params.maxWordLengthHint ? `Allowed Length Range: 3-${params.maxWordLengthHint}` : undefined,
          params.maxWordLengthHint ? 'Priority: Prefer shorter high-crossing entries.' : undefined,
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
              schema: params.maxWordLengthHint
                ? ClueEntriesRangeSchemaWithWordLength(1, topUpMax, params.maxWordLengthHint)
                : ClueEntriesRangeSchema(1, topUpMax),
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
  const variant = params.variant ?? 'classic';
  const profile = variant === 'mini' ? MINI_DAILY_GENERATION_PROFILE : DAILY_GENERATION_PROFILE;
  const isMini = variant === 'mini';
  const deadlineAt = startedAt + (isMini ? MINI_TOTAL_BUDGET_MS : TOTAL_DENSITY_BUDGET_MS);

  const language = params.locale === 'es' ? Language.Spanish : Language.English;
  const gridSize = isMini ? 5 : (params.isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength);

  const miniPlacementOptions = isMini
    ? {
        crosswordObjective: 'mini-coverage' as const,
        isBetterCandidate: isBetterMiniCoverageCandidate,
        shouldStopEarly: (candidate: CrosswordPlacementCandidate) =>
          getMiniCoverageMetrics(candidate.grid ?? []).blockedCells <= MINI_COVERAGE_TARGET_BLOCKED_CELLS,
      }
    : undefined;
  const miniCoreAttempts = isMini ? Math.max(LAYOUT_ATTEMPTS_CORE, 14) : LAYOUT_ATTEMPTS_CORE;
  const miniDensityAttempts = isMini ? Math.max(LAYOUT_ATTEMPTS_DENSITY, 16) : LAYOUT_ATTEMPTS_DENSITY;
  const miniMicroAttempts = isMini ? Math.max(LAYOUT_ATTEMPTS_MICRO, 18) : LAYOUT_ATTEMPTS_MICRO;

  let phaseReached: DensityPhase = 'core';
  let layoutAttemptsTotal = 0;

  const initialCandidates = await getDailyWordCandidates({
    difficulty: Difficulty.HARD,
    language,
    profile,
    phase: 'core',
    ...(isMini
      ? {
          minCount: MINI_INITIAL_CANDIDATE_MIN,
          maxCount: MINI_INITIAL_CANDIDATE_MAX,
          maxWordLengthHint: MINI_MAX_WORD_LENGTH,
        }
      : {}),
  });

  const initialEntries = filterEntriesForGrid(
    normalizeEntries(initialCandidates.entries),
    gridSize,
    isMini ? MINI_MAX_WORD_LENGTH : gridSize
  );
  let candidateEntries = isMini
    ? rebalanceMiniEntriesForCoverage(initialEntries, gridSize)
    : rebalanceEntriesForPacking(initialEntries, gridSize);

  if (isMini) {
    candidateEntries = await recoverMiniCandidatesForPlacement({
      candidateEntries,
      language,
      profile,
      gridSize,
      deadlineAt,
    });
  }

  if (candidateEntries.length === 0) {
    throw new Error('Failed to prepare candidate words for daily crossword placement.');
  }
  
    const coreRun = await getBestCrosswordPlacement({
      words: candidateEntries.map((entry) => entry.word),
      gridSize,
      attempts: miniCoreAttempts,
      baseIterations: BASE_LAYOUT_ITERATIONS,
      deadlineAt,
      ...(miniPlacementOptions ?? {}),
    });
    layoutAttemptsTotal += coreRun.attemptsUsed;
  
    let bestCrossword = coreRun.crossword;
    let bestPlacedWords = Array.from(bestCrossword.puzzle!.words);
    let bestMiniCoverage = isMini ? getMiniCoverageMetrics(bestCrossword.grid ?? []) : null;
  
  const phases: Array<{
    phase: DensityPhase;
    attempts: number;
    minCountFn: (needed: number) => number;
    maxCountFn: (minCount: number) => number;
  }> = isMini
    ? [
        {
          phase: 'density',
          attempts: miniDensityAttempts,
          minCountFn: (needed) => Math.max(needed + 8, 14),
          maxCountFn: (minCount) => Math.min(minCount + 18, MINI_INITIAL_CANDIDATE_MAX),
        },
        {
          phase: 'micro-fill',
          attempts: miniMicroAttempts,
          minCountFn: (needed) => Math.max(needed + 6, 12),
          maxCountFn: (minCount) => Math.min(minCount + 16, MINI_INITIAL_CANDIDATE_MAX),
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
  
    // Important guard: keep classic daily flow untouched; coverage-first logic is mini-only.
    for (const phaseConfig of phases) {
      if (Date.now() >= deadlineAt) break;
      if (isMini && bestMiniCoverage && bestMiniCoverage.blockedCells <= MINI_COVERAGE_TARGET_BLOCKED_CELLS) {
        break;
      }
      if (!isMini && bestPlacedWords.length >= profile.targetMaxPlacedEntries) break;
  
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
      ...(isMini ? { maxWordLengthHint: MINI_MAX_WORD_LENGTH } : {}),
    });
  
    const filteredNewEntries = filterEntriesForGrid(
      normalizeEntries(phaseCandidates.entries),
      gridSize,
      isMini ? MINI_MAX_WORD_LENGTH : gridSize
    );

    candidateEntries = isMini
      ? rebalanceMiniEntriesForCoverage(normalizeEntries([...candidateEntries, ...filteredNewEntries]), gridSize)
      : rebalanceEntriesForPacking(normalizeEntries([...candidateEntries, ...filteredNewEntries]), gridSize);
  
      const phaseRun = await getBestCrosswordPlacement({
        words: candidateEntries.map((entry) => entry.word),
        gridSize,
        attempts: phaseConfig.attempts,
        baseIterations: BASE_LAYOUT_ITERATIONS + (phaseConfig.phase === 'density' ? 150 : 300),
        deadlineAt,
        ...(miniPlacementOptions ?? {}),
      });
      layoutAttemptsTotal += phaseRun.attemptsUsed;
  
      const phasePlacedWords = Array.from(phaseRun.crossword.puzzle!.words);
      const improvement = phasePlacedWords.length - previousBestCount;
  
      if (isMini) {
        if (isBetterMiniCoverageCandidate(phaseRun.crossword, bestCrossword)) {
          bestCrossword = phaseRun.crossword;
          bestPlacedWords = phasePlacedWords;
          bestMiniCoverage = getMiniCoverageMetrics(bestCrossword.grid ?? []);
          phaseReached = phaseConfig.phase;
        }
      } else if (phasePlacedWords.length > bestPlacedWords.length) {
        bestCrossword = phaseRun.crossword;
        bestPlacedWords = phasePlacedWords;
        phaseReached = phaseConfig.phase;
      }
  
      if (!isMini) {
        if (bestPlacedWords.length >= profile.targetMaxPlacedEntries) break;
        if (bestPlacedWords.length >= profile.minPlacedEntries && improvement < 2) break;
      }
    }
  
    const shouldRunFillAssist = isMini
      ? Boolean(bestMiniCoverage && bestMiniCoverage.blockedCells > MINI_COVERAGE_TARGET_BLOCKED_CELLS)
      : bestPlacedWords.length < profile.minPlacedEntries;

    if (shouldRunFillAssist && Date.now() < deadlineAt) {
      const maxFillPlaced = isMini ? 20 : Math.floor(profile.targetMaxPlacedEntries * 0.3);
      const needed = profile.minPlacedEntries - bestPlacedWords.length;
      const fillMin = isMini ? Math.max(needed + 8, 10) : Math.max(needed + 6, 10);
      const fillMax = isMini
        ? Math.min(fillMin + 20, MINI_INITIAL_CANDIDATE_MAX)
        : Math.min(fillMin + 18, 50);
  
      const fillCandidates = await getFillAssistEntries({
        topic: 'Daily General Crossword',
        difficulty: Difficulty.HARD,
        language,
        minCount: fillMin,
        maxCount: fillMax,
        targetCount: profile.target,
        gridSize,
        excludedWords: candidateEntries.map((entry) => entry.word),
        maxFillLength: isMini ? MINI_MAX_WORD_LENGTH : gridSize,
      });
  
      const fillBudget = Math.max(0, maxFillPlaced);
      const cappedFillEntries = fillCandidates.entries
        .filter((entry) => entry.source === 'fill')
        .slice(0, fillBudget);
  
      candidateEntries = isMini
        ? rebalanceMiniEntriesForCoverage(normalizeEntries([...candidateEntries, ...cappedFillEntries]), gridSize)
        : prepareEntriesForGrid([...candidateEntries, ...cappedFillEntries], gridSize, 300);
  
      const fillRun = await getBestCrosswordPlacement({
        words: candidateEntries.map((entry) => entry.word),
        gridSize,
        attempts: isMini ? Math.max(miniMicroAttempts, 20) : Math.max(LAYOUT_ATTEMPTS_MICRO, 8),
        baseIterations: BASE_LAYOUT_ITERATIONS + 450,
        deadlineAt,
        ...(miniPlacementOptions ?? {}),
      });
      layoutAttemptsTotal += fillRun.attemptsUsed;
  
      const fillPlacedWords = Array.from(fillRun.crossword.puzzle!.words);
      if (isMini) {
        if (isBetterMiniCoverageCandidate(fillRun.crossword, bestCrossword)) {
          bestCrossword = fillRun.crossword;
          bestPlacedWords = fillPlacedWords;
          bestMiniCoverage = getMiniCoverageMetrics(bestCrossword.grid ?? []);
          phaseReached = 'fill-assist';
        }
      } else if (fillPlacedWords.length > bestPlacedWords.length) {
        bestCrossword = fillRun.crossword;
        bestPlacedWords = fillPlacedWords;
        phaseReached = 'fill-assist';
      }
  
    }

    if (
      isMini &&
      bestMiniCoverage &&
      bestMiniCoverage.blockedCells > MINI_COVERAGE_TARGET_BLOCKED_CELLS &&
      Date.now() < deadlineAt
    ) {
      for (let round = 1; round <= MINI_RESCUE_ROUNDS; round += 1) {
        if (Date.now() >= deadlineAt) break;
        if (!bestMiniCoverage || bestMiniCoverage.blockedCells <= MINI_COVERAGE_TARGET_BLOCKED_CELLS) break;

        const rescueNeeded = Math.max(
          0,
          bestMiniCoverage.blockedCells - MINI_COVERAGE_TARGET_BLOCKED_CELLS
        );
        const rescueMin = Math.max(8, 10 + rescueNeeded * 2);
        const rescueMax = Math.min(MINI_INITIAL_CANDIDATE_MAX, rescueMin + 16);

        const rescueCandidates = await getFillAssistEntries({
          topic: 'Daily General Crossword',
          difficulty: Difficulty.HARD,
          language,
          minCount: rescueMin,
          maxCount: rescueMax,
          targetCount: profile.target,
          gridSize,
          excludedWords: candidateEntries.map((entry) => entry.word),
          maxFillLength: MINI_MAX_WORD_LENGTH,
        });

        const rescueEntries = rescueCandidates.entries
          .filter((entry) => entry.source === 'fill')
          .slice(0, 24);
        if (rescueEntries.length === 0) continue;

        candidateEntries = rebalanceMiniEntriesForCoverage(
          normalizeEntries([...candidateEntries, ...rescueEntries]),
          gridSize,
          MINI_MAX_CANDIDATES
        );

        const rescueRun = await getBestCrosswordPlacement({
          words: candidateEntries.map((entry) => entry.word),
          gridSize,
          attempts: isMini ? Math.max(miniMicroAttempts + round + 2, 22) : Math.max(LAYOUT_ATTEMPTS_MICRO + round, 10),
          baseIterations: BASE_LAYOUT_ITERATIONS + 600 + round * 150,
          deadlineAt,
          ...(miniPlacementOptions ?? {}),
        });
        layoutAttemptsTotal += rescueRun.attemptsUsed;

        if (isBetterMiniCoverageCandidate(rescueRun.crossword, bestCrossword)) {
          bestCrossword = rescueRun.crossword;
          bestPlacedWords = Array.from(bestCrossword.puzzle!.words);
          bestMiniCoverage = getMiniCoverageMetrics(bestCrossword.grid ?? []);
          phaseReached = 'fill-assist';
        }
      }
    }
  
    const placedWords = bestPlacedWords;
    const placedWordSet = new Set(placedWords.map((word) => word.toUpperCase()));
    const placedEntries = candidateEntries.filter((entry) => placedWordSet.has(entry.word.toUpperCase()));
    const placedFillCount = placedEntries.filter((entry) => entry.source === 'fill').length;
    const placedThemeCount = Math.max(0, placedEntries.length - placedFillCount);
    const themeRatio = placedEntries.length > 0 ? placedThemeCount / placedEntries.length : 1;
    const deadlineHit = Date.now() >= deadlineAt;

    const finalMiniCoverage = isMini ? getMiniCoverageMetrics(bestCrossword.grid ?? []) : null;
  
    if (!isMini && placedWords.length < profile.minPlacedEntries) {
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

    if (isMini && finalMiniCoverage) {
      const usedFallback =
        finalMiniCoverage.blockedCells > MINI_COVERAGE_TARGET_BLOCKED_CELLS &&
        finalMiniCoverage.blockedCells <= MINI_COVERAGE_FALLBACK_BLOCKED_CELLS;

      if (finalMiniCoverage.blockedCells > MINI_COVERAGE_FALLBACK_BLOCKED_CELLS) {
        console.warn({
          event: 'mini_coverage_target_missed',
          blockedCells: finalMiniCoverage.blockedCells,
          filledCells: finalMiniCoverage.filledCells,
          coverageRatio: finalMiniCoverage.coverageRatio,
          fallbackBlockedCells: MINI_COVERAGE_FALLBACK_BLOCKED_CELLS,
          targetBlockedCells: MINI_COVERAGE_TARGET_BLOCKED_CELLS,
          phaseReached,
          elapsedMs: Date.now() - startedAt,
          deadlineHit,
        });
      } else if (usedFallback) {
        console.info({
          event: 'mini_coverage_fallback_used',
          blockedCells: finalMiniCoverage.blockedCells,
          filledCells: finalMiniCoverage.filledCells,
          coverageRatio: finalMiniCoverage.coverageRatio,
          fallbackBlockedCells: MINI_COVERAGE_FALLBACK_BLOCKED_CELLS,
          targetBlockedCells: MINI_COVERAGE_TARGET_BLOCKED_CELLS,
          phaseReached,
          elapsedMs: Date.now() - startedAt,
          deadlineHit,
        });
      }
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
