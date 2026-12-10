import { generateText } from 'ai';
import { gamesConfig } from '@/config/games';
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
import type { AiUsageTracker } from '@/server/logic/costs';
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
import { tryFillMiniTemplate } from './miniTemplateFiller';


export type DailyCrosswordVariant = 'classic' | 'mini';
export type MiniCoverageMetrics = {
  blockedCells: number;
  filledCells: number;
  coverageRatio: number;
};

type CrosswordPlacementCandidate = Awaited<ReturnType<typeof getBestCrosswordPlacement>>["crossword"];

const MINI_COVERAGE_TARGET_BLOCKED_CELLS = gamesConfig.miniCrossword.generation.coverage.targetBlockedCells;
const MINI_COVERAGE_FALLBACK_BLOCKED_CELLS = gamesConfig.miniCrossword.generation.coverage.fallbackBlockedCells;
const MINI_HARD_MIN_PLAYABLE_WORDS = gamesConfig.miniCrossword.generation.playableWordThresholds.hardMin;
const MINI_FAILSAFE_MIN_PLAYABLE_WORDS = gamesConfig.miniCrossword.generation.playableWordThresholds.fallbackMin;
const MINI_MIN_PLACED_WORDS = gamesConfig.miniCrossword.generation.playableWordThresholds.minPlaced;
const MINI_TARGET_PLACED_WORDS = gamesConfig.miniCrossword.generation.playableWordThresholds.targetPlaced;
const MINI_TOTAL_BUDGET_MS = gamesConfig.miniCrossword.generation.totalBudgetMs;
const MINI_MAX_GENERATION_RETRIES = gamesConfig.miniCrossword.generation.maxGenerationRetries;
const MINI_MAX_WORD_LENGTH = gamesConfig.miniCrossword.generation.maxWordLength;
const MINI_INITIAL_CANDIDATE_MAX = gamesConfig.miniCrossword.generation.initialCandidateMax;
const MINI_MAX_CANDIDATES = gamesConfig.miniCrossword.generation.maxCandidates;
const MINI_RESCUE_ROUNDS = gamesConfig.miniCrossword.generation.rescueRounds;
const MINI_RECOVERY_CANDIDATE_MIN = gamesConfig.miniCrossword.generation.recoveryCandidateRange.min;
const MINI_RECOVERY_CANDIDATE_MAX = gamesConfig.miniCrossword.generation.recoveryCandidateRange.max;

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
  difficulty: Difficulty;
  language: Language;
  profile: DailyGenerationProfile;
  gridSize: number;
  deadlineAt: number;
  recentAvoidWords?: string[];
  usageTracker?: AiUsageTracker;
}): Promise<ClueEntry[]> => {
  if (params.candidateEntries.length > 0) {
    return params.candidateEntries;
  }

  if (Date.now() < params.deadlineAt) {
    const fillTopUp = await getFillAssistEntries({
      topic: 'Daily General Crossword',
      difficulty: params.difficulty,
      language: params.language,
      minCount: MINI_RECOVERY_CANDIDATE_MIN,
      maxCount: MINI_RECOVERY_CANDIDATE_MAX,
      targetCount: params.profile.target,
      gridSize: params.gridSize,
      excludedWords: params.recentAvoidWords ?? [],
      maxFillLength: MINI_MAX_WORD_LENGTH,
      usageTracker: params.usageTracker,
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
  const lengthScore = len === 4 ? 21 : len === 5 ? 18 : 10;
  const crossScore = [...new Set(entry.word.split(''))].reduce(
    (score, letter) => score + ('EARSNTOIL'.includes(letter) ? 2 : 0),
    0
  );
  const sourceScore = entry.source === 'theme' ? 2 : 0;
  return lengthScore + crossScore + sourceScore + (hasMiniCrossLetters(entry.word) ? 2 : 0);
};

const getMiniLengthCompositionScore = (crossword: CrosswordPlacementCandidate): number => {
  const words = crossword.puzzle ? Array.from(crossword.puzzle.words) : [];
  if (words.length === 0) return 0;
  let len5 = 0;
  let len4 = 0;
  let len3 = 0;
  words.forEach((word) => {
    if (word.length === 5) len5 += 1;
    else if (word.length === 4) len4 += 1;
    else if (word.length === 3) len3 += 1;
  });
  // For 5x5 mini grids, shorter words have more valid crossing positions — reward them accordingly.
  return len5 * 4 + len4 * 8 + len3 * 6;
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

  const minLen5 = Math.floor(target * 0.25);
  const minLen4 = Math.floor(target * 0.45);
  const maxLen3 = Math.max(8, Math.floor(target * 0.30));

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

  takeFrom(len5, minLen5);
  takeFrom(len4, minLen4);
  takeFrom(len3, maxLen3);

  const prioritized = [...len5, ...len4, ...len3];
  for (const entry of prioritized) {
    if (selected.length >= target) break;
    if (seen.has(entry.word)) continue;
    if (entry.word.length === 3) {
      const currentLen3 = selected.filter((item) => item.word.length === 3).length;
      if (currentLen3 >= maxLen3) continue;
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
  const candidatePlacedCount = getPlacedWordsCount(candidate);
  const bestPlacedCount = getPlacedWordsCount(best);
  const candidateMeetsMinWords = candidatePlacedCount >= MINI_MIN_PLACED_WORDS;
  const bestMeetsMinWords = bestPlacedCount >= MINI_MIN_PLACED_WORDS;
  const candidateWithinFallback =
    candidateCoverage.blockedCells <= MINI_COVERAGE_FALLBACK_BLOCKED_CELLS;
  const bestWithinFallback = bestCoverage.blockedCells <= MINI_COVERAGE_FALLBACK_BLOCKED_CELLS;

  if (
    candidatePlacedCount < bestPlacedCount &&
    bestCoverage.blockedCells - candidateCoverage.blockedCells < 2
  ) {
    return false;
  }

  // Safety gate: below playable floor, always prioritize placing more words first.
  if (
    (candidatePlacedCount < MINI_HARD_MIN_PLAYABLE_WORDS ||
      bestPlacedCount < MINI_HARD_MIN_PLAYABLE_WORDS) &&
    candidatePlacedCount !== bestPlacedCount
  ) {
    return candidatePlacedCount > bestPlacedCount;
  }

  if (candidateMeetsMinWords !== bestMeetsMinWords) {
    return candidateMeetsMinWords;
  }

  if (!candidateMeetsMinWords && !bestMeetsMinWords && candidatePlacedCount !== bestPlacedCount) {
    return candidatePlacedCount > bestPlacedCount;
  }

  if (candidateWithinFallback !== bestWithinFallback) {
    return candidateWithinFallback;
  }

  if (candidateWithinFallback && bestWithinFallback && candidatePlacedCount !== bestPlacedCount) {
    return candidatePlacedCount > bestPlacedCount;
  }

  if (candidateWithinFallback && bestWithinFallback) {
    const candidateLengthScore = getMiniLengthCompositionScore(candidate);
    const bestLengthScore = getMiniLengthCompositionScore(best);
    if (candidateLengthScore !== bestLengthScore) {
      return candidateLengthScore > bestLengthScore;
    }
  }

  if (candidateCoverage.blockedCells !== bestCoverage.blockedCells) {
    return candidateCoverage.blockedCells < bestCoverage.blockedCells;
  }

  if (candidateCoverage.filledCells !== bestCoverage.filledCells) {
    return candidateCoverage.filledCells > bestCoverage.filledCells;
  }

  if (candidatePlacedCount !== bestPlacedCount) {
    return candidatePlacedCount > bestPlacedCount;
  }

  return (candidate.puzzleDensity ?? 0) > (best.puzzleDensity ?? 0);
};

const getDailyWordCandidates = async (params: {
    difficulty: Difficulty;
    language: Language;
    seed?: string;
    profile: DailyGenerationProfile;
    minCount?: number;
    maxCount?: number;
    coreEntries?: string[];
    recentAvoidWords?: string[];
    phase?: DensityPhase;
    maxWordLengthHint?: number;
    minWordLengthHint?: number;
    usageTracker?: AiUsageTracker;
  }): Promise<{ entries: ClueEntry[] }> => {
    try {
      const minCount = params.minCount ?? params.profile.min;
      const maxCount = params.maxCount ?? params.profile.max;
      const coreEntries = normalizeWords(params.coreEntries ?? [], params.language);
      const recentAvoidWords = normalizeWords(params.recentAvoidWords ?? [], params.language).slice(0, 60);
  
      const prompt = [
        'Topic: Daily General Crossword',
        `Difficulty: ${params.difficulty}`,
        `Language: ${params.language}`,
        `Answer Language: ${params.language}`,
        params.seed ? `Seed: ${params.seed}` : undefined,
        `Generation Phase: ${params.phase ?? 'core'}`,
        `Target Entries: ${params.profile.target}`,
        `Minimum Entries: ${minCount}`,
        `Soft Maximum Entries: ${maxCount}`,
        params.maxWordLengthHint ? `Allowed Length Range: ${params.minWordLengthHint ?? 3}-${params.maxWordLengthHint}` : undefined,
        params.minWordLengthHint && params.minWordLengthHint === params.maxWordLengthHint
          ? `All entries must be exactly ${params.minWordLengthHint} letters.`
          : params.maxWordLengthHint === MINI_MAX_WORD_LENGTH
            ? 'Length mix target: 4-letter entries 40-50%, 5-letter entries 35-45%, 3-letter entries 10-20%. Include 2-5 three-letter crossing words as glue, but keep the grid dominated by 4 and 5-letter entries.'
            : (params.maxWordLengthHint ? 'Priority: Prefer shorter high-crossing entries.' : undefined),
        recentAvoidWords.length > 0
          ? `Recent Entries To Avoid Reusing If Possible: ${JSON.stringify(recentAvoidWords)}`
          : undefined,
        coreEntries.length > 0 ? `CoreEntries: ${JSON.stringify(coreEntries)}` : undefined,
      ]
        .filter(Boolean)
        .join('\n');
  
      const requestCandidates = async (requestMin: number, requestMax: number, usageTag: string) => {
        const requestStartedAt = Date.now();
        try {
          const response = await generateText(
            createGenerateTextConfig({
              systemPrompt: DAILY_CROSSWORD_PROMPT({
                targetCount: params.profile.target,
                minCount: requestMin,
                maxCount: requestMax,
                mini5x5: params.maxWordLengthHint === MINI_MAX_WORD_LENGTH && !params.minWordLengthHint,
              }),
              prompt,
              schema: params.maxWordLengthHint
                ? ClueEntriesRangeSchemaWithWordLength(requestMin, requestMax, params.maxWordLengthHint, params.minWordLengthHint ?? 3)
                : ClueEntriesRangeSchema(requestMin, requestMax),
              options: Config.aiConfig,
            })
          );
          params.usageTracker?.record(usageTag, Config.aiConfig.model, response.usage, Date.now() - requestStartedAt);
          return normalizeEntries(
            response.output.entries.map((entry) => ({ ...entry, source: 'theme' as EntrySource }))
          , params.language);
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
  
      for (let round = 0; round < 2 && mergedEntries.length < minCount; round += 1) {
        const deficit = minCount - mergedEntries.length;
        const topUpMin = Math.max(1, Math.min(deficit + 2, 12));
        const topUpMax = Math.max(topUpMin, Math.min(maxCount - mergedEntries.length, topUpMin + 10));
        if (topUpMax < 1) break;
  
        const topUpPrompt = [
          'Topic: Daily General Crossword',
          `Difficulty: ${params.difficulty}`,
          `Language: ${params.language}`,
          `Answer Language: ${params.language}`,
          params.seed ? `Seed: ${params.seed}` : undefined,
          `Generation Phase: ${(params.phase ?? 'core')}-top-up-${round + 1}`,
          `Minimum Entries: ${topUpMin}`,
          `Soft Maximum Entries: ${topUpMax}`,
          params.maxWordLengthHint ? `Allowed Length Range: 3-${params.maxWordLengthHint}` : undefined,
          params.maxWordLengthHint === MINI_MAX_WORD_LENGTH
            ? 'Priority: Prefer 5-letter entries first, then 4-letter entries. Use 3-letter entries only as fallback.'
            : (params.maxWordLengthHint ? 'Priority: Prefer shorter high-crossing entries.' : undefined),
          recentAvoidWords.length > 0
            ? `Recent Entries To Avoid Reusing If Possible: ${JSON.stringify(recentAvoidWords)}`
            : undefined,
          `CoreEntries: ${JSON.stringify([...coreEntries, ...mergedEntries.map((entry) => entry.word)])}`,
        ]
          .filter(Boolean)
          .join('\n');
  
        const topUpStartedAt = Date.now();
        try {
          const topUpResponse = await generateText(
            createGenerateTextConfig({
              systemPrompt: DAILY_CROSSWORD_PROMPT({
                targetCount: params.profile.target,
                minCount: topUpMin,
                maxCount: topUpMax,
                mini5x5: params.maxWordLengthHint === MINI_MAX_WORD_LENGTH && !params.minWordLengthHint,
              }),
              prompt: topUpPrompt,
              schema: params.maxWordLengthHint
                ? ClueEntriesRangeSchemaWithWordLength(1, topUpMax, params.maxWordLengthHint, params.minWordLengthHint ?? 3)
                : ClueEntriesRangeSchema(1, topUpMax),
              options: Config.aiConfig,
            })
          );
          params.usageTracker?.record('dailyWordCandidatesTopUp', Config.aiConfig.model, topUpResponse.usage, Date.now() - topUpStartedAt);
          mergedEntries = normalizeEntries([
            ...mergedEntries,
            ...topUpResponse.output.entries.map((entry) => ({ ...entry, source: 'theme' as EntrySource })),
          ], params.language);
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

export type DailyCrosswordResult = {
  grid: string[];
  annotations: ReturnType<typeof annotatePuzzle>;
  puzzleDensity: number | undefined;
  placementStats: PlacementStats;
};

export const generateDailyCrosswordInternal = async (params: {
  difficulty: Difficulty;
  locale: string;
  isMobile: boolean;
  seed: string;
  recentAvoidWords?: string[];
  variant?: DailyCrosswordVariant;
  _generationAttempt?: number;
  usageTracker?: AiUsageTracker;
}): Promise<DailyCrosswordResult> => {
  const startedAt = Date.now();
  const generationAttempt = params._generationAttempt ?? 0;
  const variant = params.variant ?? 'classic';
  const profile = variant === 'mini' ? MINI_DAILY_GENERATION_PROFILE : DAILY_GENERATION_PROFILE;
  const isMini = variant === 'mini';
  const dailyDifficulty = params.difficulty;
  const language = params.locale.startsWith('es') ? Language.Spanish : Language.English;
  const recentAvoidWords = normalizeWords(params.recentAvoidWords ?? [], language);
  const miniMinPlacedWords = isMini
    ? Math.max(profile.minPlacedEntries, MINI_MIN_PLACED_WORDS)
    : profile.minPlacedEntries;
  const miniTargetPlacedWords = isMini
    ? Math.min(profile.targetMaxPlacedEntries, Math.max(miniMinPlacedWords + 1, MINI_TARGET_PLACED_WORDS))
    : profile.targetMaxPlacedEntries;
  const deadlineAt = startedAt + (isMini ? MINI_TOTAL_BUDGET_MS : TOTAL_DENSITY_BUDGET_MS);

  const gridSize = isMini
    ? gamesConfig.miniCrossword.generation.gridSize
    : (params.isMobile ? Config.mobileMaxWordLength : Config.desktopMaxWordLength);

  const miniPlacementOptions = isMini
    ? {
        crosswordObjective: 'mini-coverage' as const,
        isBetterCandidate: isBetterMiniCoverageCandidate,
        shouldStopEarly: (candidate: CrosswordPlacementCandidate) => {
          const coverage = getMiniCoverageMetrics(candidate.grid ?? []);
          return (
            coverage.blockedCells <= MINI_COVERAGE_TARGET_BLOCKED_CELLS &&
            getPlacedWordsCount(candidate) >= miniTargetPlacedWords
          );
        },
      }
    : undefined;
  const getMiniPlacementOptions = (bestPlacedCount: number) => {
    if (!isMini) return undefined;
    if (bestPlacedCount < miniMinPlacedWords) {
      return {
        crosswordObjective: 'word-count' as const,
      };
    }
    return miniPlacementOptions;
  };
  const miniCoreAttempts = isMini ? Math.max(LAYOUT_ATTEMPTS_CORE, 8) : LAYOUT_ATTEMPTS_CORE;
  const miniDensityAttempts = isMini ? Math.max(LAYOUT_ATTEMPTS_DENSITY, 10) : LAYOUT_ATTEMPTS_DENSITY;
  const miniMicroAttempts = isMini ? Math.max(LAYOUT_ATTEMPTS_MICRO, 10) : LAYOUT_ATTEMPTS_MICRO;

  let phaseReached: DensityPhase = 'core';
  let layoutAttemptsTotal = 0;

  const initialCandidatesStartedAt = Date.now();
  const initialCandidates = isMini
    ? await (async () => {
        // Two parallel calls: one for 5-letter words only (bulk of the pool), one for 3-4 letter glue.
        // Running in parallel keeps total time the same as a single call.
        const [fiveLetterResult, shortResult] = await Promise.all([
          getDailyWordCandidates({
            difficulty: dailyDifficulty,
            language,
            seed: params.seed,
            profile,
            phase: 'core',
            minCount: 30,
            maxCount: 50,
            maxWordLengthHint: MINI_MAX_WORD_LENGTH,
            minWordLengthHint: MINI_MAX_WORD_LENGTH,
            recentAvoidWords,
            usageTracker: params.usageTracker,
          }),
          getDailyWordCandidates({
            difficulty: dailyDifficulty,
            language,
            seed: params.seed,
            profile,
            phase: 'core',
            minCount: 8,
            maxCount: 15,
            maxWordLengthHint: 4,
            recentAvoidWords,
            usageTracker: params.usageTracker,
          }),
        ]);
        return { entries: normalizeEntries([...fiveLetterResult.entries, ...shortResult.entries], language) };
      })()
    : await getDailyWordCandidates({
        difficulty: dailyDifficulty,
        language,
        seed: params.seed,
        profile,
        phase: 'core',
        recentAvoidWords,
        usageTracker: params.usageTracker,
      });
  console.info({
    event: 'daily_phase_timing',
    phase: 'core-candidates',
    variant,
    elapsedMs: Date.now() - initialCandidatesStartedAt,
  });

  const initialEntries = filterEntriesForGrid(
    normalizeEntries(initialCandidates.entries, language),
    gridSize,
    isMini ? MINI_MAX_WORD_LENGTH : gridSize
  );
  let candidateEntries = isMini
    ? rebalanceMiniEntriesForCoverage(initialEntries, gridSize)
    : rebalanceEntriesForPacking(initialEntries, gridSize);
  const clueEntriesByWord = new Map<string, string>();
  const registerClues = (entries: ClueEntry[]) => {
    entries.forEach((entry) => {
      const key = entry.word.toUpperCase();
      if (!clueEntriesByWord.has(key) && entry.clue) {
        clueEntriesByWord.set(key, entry.clue);
      }
    });
  };
  registerClues(candidateEntries);

  if (isMini) {
      candidateEntries = await recoverMiniCandidatesForPlacement({
        candidateEntries,
        difficulty: dailyDifficulty,
        language,
        profile,
        gridSize,
        deadlineAt,
        recentAvoidWords,
        usageTracker: params.usageTracker,
      });
    registerClues(candidateEntries);
  }

  if (candidateEntries.length === 0) {
    throw new Error('Failed to prepare candidate words for daily crossword placement.');
  }
  
    const corePlacementStartedAt = Date.now();
    const coreRun = await getBestCrosswordPlacement({
      words: candidateEntries.map((entry) => entry.word),
      gridSize,
      attempts: miniCoreAttempts,
      baseIterations: BASE_LAYOUT_ITERATIONS,
      deadlineAt,
      ...(getMiniPlacementOptions(0) ?? {}),
    });
    console.info({
      event: 'daily_phase_timing',
      phase: 'core-placement',
      variant,
      elapsedMs: Date.now() - corePlacementStartedAt,
      attemptsUsed: coreRun.attemptsUsed,
      candidateCount: candidateEntries.length,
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
      if (
        isMini &&
        bestMiniCoverage &&
        bestMiniCoverage.blockedCells <= MINI_COVERAGE_FALLBACK_BLOCKED_CELLS &&
        bestPlacedWords.length >= miniMinPlacedWords
      ) {
        break;
      }
      if (!isMini && bestPlacedWords.length >= profile.targetMaxPlacedEntries) break;

      // For mini: skip density/micro-fill LLM calls when core already built a useful pool.
      // These phases consistently return duplicate words, wasting ~12s each. Fill-assist
      // (gpt-4o-mini, runs after the phases loop) handles coverage improvement more reliably.
      if (isMini && phaseConfig.phase !== 'core' && candidateEntries.length >= 20) continue;
      // For classic: skip density/micro-fill when core already produced enough candidates.
      // A pool of 60+ entries is more than sufficient for 24-30 placements on a 15x15 grid.
      if (!isMini && phaseConfig.phase !== 'core' && candidateEntries.length >= 60) continue;

      const previousBestCount = bestPlacedWords.length;
      const needed = Math.max(profile.minPlacedEntries - previousBestCount, 0);
      const minCount = phaseConfig.minCountFn(needed);
      const maxCount = phaseConfig.maxCountFn(minCount);
  
    const phaseCandidatesStartedAt = Date.now();
    const phaseCandidates = await getDailyWordCandidates({
      difficulty: dailyDifficulty,
      language,
      seed: params.seed,
      profile,
      coreEntries: candidateEntries.map((entry) => entry.word),
      recentAvoidWords,
      minCount,
      maxCount,
      phase: phaseConfig.phase,
      ...(isMini ? { maxWordLengthHint: MINI_MAX_WORD_LENGTH } : {}),
      usageTracker: params.usageTracker,
    });
    console.info({
      event: 'daily_phase_timing',
      phase: `${phaseConfig.phase}-candidates`,
      variant,
      elapsedMs: Date.now() - phaseCandidatesStartedAt,
    });
  
    const filteredNewEntries = filterEntriesForGrid(
      normalizeEntries(phaseCandidates.entries, language),
      gridSize,
      isMini ? MINI_MAX_WORD_LENGTH : gridSize
    );

    // For mini: if this phase added no new unique words, skip placement and move on.
    // Density/micro-fill LLM calls sometimes return all duplicates; running placement
    // with the same pool wastes time without improving the result.
    if (isMini && filteredNewEntries.length === 0) continue;

    candidateEntries = isMini
      ? rebalanceMiniEntriesForCoverage(normalizeEntries([...candidateEntries, ...filteredNewEntries], language), gridSize)
      : rebalanceEntriesForPacking(normalizeEntries([...candidateEntries, ...filteredNewEntries], language), gridSize);
    registerClues(filteredNewEntries);
    registerClues(candidateEntries);
  
      const phasePlacementStartedAt = Date.now();
      const phaseRun = await getBestCrosswordPlacement({
        words: candidateEntries.map((entry) => entry.word),
        gridSize,
        attempts: phaseConfig.attempts,
        baseIterations: BASE_LAYOUT_ITERATIONS + (phaseConfig.phase === 'density' ? 150 : 300),
        deadlineAt,
        ...(getMiniPlacementOptions(bestPlacedWords.length) ?? {}),
      });
      console.info({
        event: 'daily_phase_timing',
        phase: `${phaseConfig.phase}-placement`,
        variant,
        elapsedMs: Date.now() - phasePlacementStartedAt,
        attemptsUsed: phaseRun.attemptsUsed,
        candidateCount: candidateEntries.length,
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
  
    // Template-based CSP fill: bypass greedy ceiling for mini grids.
    // Trigger whenever greedy result is insufficient (too few words or too many blocked cells).
    const needsTemplateFill = isMini && (
      bestPlacedWords.length < miniMinPlacedWords ||
      (bestMiniCoverage && bestMiniCoverage.blockedCells > MINI_COVERAGE_FALLBACK_BLOCKED_CELLS)
    );
    if (needsTemplateFill) {
      const templateResult = tryFillMiniTemplate(candidateEntries.map((e) => e.word));
      if (templateResult) {
        bestCrossword = templateResult as CrosswordPlacementCandidate;
        bestPlacedWords = Array.from(templateResult.puzzle.words);
        bestMiniCoverage = getMiniCoverageMetrics(templateResult.grid);
        phaseReached = 'density';
      }
    }

    // For mini: fill-assist consistently places 0 new words (pool already saturated,
    // deadline leaves only 1 placement attempt). Disable entirely to save ~18s per run.
    const shouldRunFillAssist = isMini
      ? false
      : bestPlacedWords.length < profile.minPlacedEntries;

    if (shouldRunFillAssist && Date.now() < deadlineAt) {
      const maxFillPlaced = isMini ? 20 : Math.floor(profile.targetMaxPlacedEntries * 0.3);
      const needed = (isMini ? miniMinPlacedWords : profile.minPlacedEntries) - bestPlacedWords.length;
      const fillMin = isMini ? Math.max(needed + 8, 10) : Math.max(needed + 6, 10);
      const fillMax = isMini
        ? Math.min(fillMin + 20, MINI_INITIAL_CANDIDATE_MAX)
        : Math.min(fillMin + 18, 50);
  
      const fillAssistStartedAt = Date.now();
      const fillCandidates = await getFillAssistEntries({
        topic: 'Daily General Crossword',
        difficulty: dailyDifficulty,
        language,
        minCount: fillMin,
        maxCount: fillMax,
        targetCount: profile.target,
        gridSize,
        excludedWords: [...candidateEntries.map((entry) => entry.word), ...recentAvoidWords],
        maxFillLength: isMini ? MINI_MAX_WORD_LENGTH : gridSize,
        usageTracker: params.usageTracker,
      });
      console.info({
        event: 'daily_phase_timing',
        phase: 'fill-assist-candidates',
        variant,
        elapsedMs: Date.now() - fillAssistStartedAt,
      });
  
      const fillBudget = Math.max(0, maxFillPlaced);
      const cappedFillEntries = fillCandidates.entries
        .filter((entry) => entry.source === 'fill')
        .slice(0, fillBudget);
  
      candidateEntries = isMini
        ? rebalanceMiniEntriesForCoverage(normalizeEntries([...candidateEntries, ...cappedFillEntries], language), gridSize)
        : prepareEntriesForGrid([...candidateEntries, ...cappedFillEntries], gridSize, 300, language);
      registerClues(cappedFillEntries);
      registerClues(candidateEntries);
  
      const fillPlacementStartedAt = Date.now();
      const fillRun = await getBestCrosswordPlacement({
        words: candidateEntries.map((entry) => entry.word),
        gridSize,
        attempts: isMini ? Math.max(miniMicroAttempts, 16) : Math.max(LAYOUT_ATTEMPTS_MICRO, 8),
        baseIterations: BASE_LAYOUT_ITERATIONS + 300,
        deadlineAt,
        ...(getMiniPlacementOptions(bestPlacedWords.length) ?? {}),
      });
      console.info({
        event: 'daily_phase_timing',
        phase: 'fill-assist-placement',
        variant,
        elapsedMs: Date.now() - fillPlacementStartedAt,
        attemptsUsed: fillRun.attemptsUsed,
        candidateCount: candidateEntries.length,
      });
      layoutAttemptsTotal += fillRun.attemptsUsed;
  
      const fillPlacedWords = Array.from(fillRun.crossword.puzzle!.words);
      const fillPlacedWordSet = new Set(fillPlacedWords.map((word) => word.toUpperCase()));
      const fillPlacedFromFill = cappedFillEntries.filter((entry) =>
        fillPlacedWordSet.has(entry.word.toUpperCase())
      ).length;
      if (isMini && cappedFillEntries.length > 0) {
        console.info({
          event: 'mini_fill_assist_effectiveness',
          candidateFillCount: cappedFillEntries.length,
          placedFillCount: fillPlacedFromFill,
          placedFillRatio:
            cappedFillEntries.length > 0 ? fillPlacedFromFill / cappedFillEntries.length : 0,
          placedWordsAfterRun: fillPlacedWords.length,
        });
      }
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

    // Retry template fill with the expanded pool (fill-assist added more words).
    if (isMini && (bestPlacedWords.length < miniMinPlacedWords || (bestMiniCoverage && bestMiniCoverage.blockedCells > MINI_COVERAGE_FALLBACK_BLOCKED_CELLS))) {
      const templateResult2 = tryFillMiniTemplate(candidateEntries.map((e) => e.word));
      if (templateResult2) {
        bestCrossword = templateResult2 as CrosswordPlacementCandidate;
        bestPlacedWords = Array.from(templateResult2.puzzle.words);
        bestMiniCoverage = getMiniCoverageMetrics(templateResult2.grid);
        phaseReached = 'fill-assist';
      }
    }

    if (isMini && bestMiniCoverage && Date.now() < deadlineAt) {
      for (let round = 1; round <= MINI_RESCUE_ROUNDS; round += 1) {
        if (Date.now() >= deadlineAt) break;
        const needsCoverageRescue =
          bestMiniCoverage.blockedCells > MINI_COVERAGE_FALLBACK_BLOCKED_CELLS;
        const needsWordRescue = bestPlacedWords.length < miniMinPlacedWords;
        if (!needsCoverageRescue && !needsWordRescue) break;

        const rescueNeeded = Math.max(
          0,
          bestMiniCoverage.blockedCells - MINI_COVERAGE_TARGET_BLOCKED_CELLS
        );
        const wordDeficit = Math.max(0, miniTargetPlacedWords - bestPlacedWords.length);
        const rescueMin = Math.max(8, 10 + rescueNeeded * 2 + wordDeficit * 2);
        const rescueMax = Math.min(MINI_INITIAL_CANDIDATE_MAX, rescueMin + 16);

        const rescueFillStartedAt = Date.now();
        const rescueCandidates = await getFillAssistEntries({
          topic: 'Daily General Crossword',
          difficulty: dailyDifficulty,
          language,
          minCount: rescueMin,
          maxCount: rescueMax,
          targetCount: profile.target,
          gridSize,
          excludedWords: [...candidateEntries.map((entry) => entry.word), ...recentAvoidWords],
          maxFillLength: bestPlacedWords.length < 6 ? 4 : MINI_MAX_WORD_LENGTH,
          usageTracker: params.usageTracker,
        });
        console.info({
          event: 'daily_phase_timing',
          phase: `mini-rescue-${round}-candidates`,
          variant,
          elapsedMs: Date.now() - rescueFillStartedAt,
        });

        const rescueByLength = rescueCandidates.entries
          .filter((entry) => entry.source === 'fill')
          .sort((a, b) => b.word.length - a.word.length);
        const rescuePreferred = rescueByLength.filter((entry) => entry.word.length >= 4);
        const rescueFallback = rescueByLength.filter((entry) => entry.word.length === 3);
        const rescueEntries = [...rescuePreferred, ...rescueFallback].slice(0, 24);
        if (rescueEntries.length === 0) continue;

        candidateEntries = needsWordRescue
          ? prepareEntriesForGrid(
              normalizeEntries([...candidateEntries, ...rescueEntries], language),
              gridSize,
              MINI_MAX_CANDIDATES
            )
          : rebalanceMiniEntriesForCoverage(
              normalizeEntries([...candidateEntries, ...rescueEntries], language),
              gridSize,
              MINI_MAX_CANDIDATES
            );
        registerClues(rescueEntries);
        registerClues(candidateEntries);

        const rescuePlacementStartedAt = Date.now();
        const rescueRun = await getBestCrosswordPlacement({
          words: candidateEntries.map((entry) => entry.word),
          gridSize,
          attempts: isMini ? Math.max(miniMicroAttempts + round + 1, 16) : Math.max(LAYOUT_ATTEMPTS_MICRO + round, 10),
          baseIterations: BASE_LAYOUT_ITERATIONS + 350 + round * 100,
          deadlineAt,
          ...(getMiniPlacementOptions(bestPlacedWords.length) ?? {}),
        });
        console.info({
          event: 'daily_phase_timing',
          phase: `mini-rescue-${round}-placement`,
          variant,
          elapsedMs: Date.now() - rescuePlacementStartedAt,
          attemptsUsed: rescueRun.attemptsUsed,
          candidateCount: candidateEntries.length,
        });
        layoutAttemptsTotal += rescueRun.attemptsUsed;
        if (isMini) {
          const rescuePlacedWords = Array.from(rescueRun.crossword.puzzle!.words);
          const rescuePlacedWordSet = new Set(rescuePlacedWords.map((word) => word.toUpperCase()));
          const placedFromRescueFill = rescueEntries.filter((entry) =>
            rescuePlacedWordSet.has(entry.word.toUpperCase())
          ).length;
          console.info({
            event: 'mini_rescue_effectiveness',
            round,
            candidateFillCount: rescueEntries.length,
            placedFillCount: placedFromRescueFill,
            placedFillRatio:
              rescueEntries.length > 0 ? placedFromRescueFill / rescueEntries.length : 0,
            placedWordsAfterRun: rescuePlacedWords.length,
          });
        }

        if (isBetterMiniCoverageCandidate(rescueRun.crossword, bestCrossword)) {
          bestCrossword = rescueRun.crossword;
          bestPlacedWords = Array.from(bestCrossword.puzzle!.words);
          bestMiniCoverage = getMiniCoverageMetrics(bestCrossword.grid ?? []);
          phaseReached = 'fill-assist';
        }
      }
    }

    // Final guardrail pass for mini: if still below minimum words, run one word-count-first solve.
    if (isMini && bestPlacedWords.length < miniMinPlacedWords && Date.now() < deadlineAt) {
      const boostFillStartedAt = Date.now();
      const boostFill = await getFillAssistEntries({
        topic: 'Daily General Crossword',
        difficulty: dailyDifficulty,
        language,
        minCount: 12,
        maxCount: 28,
        targetCount: profile.target,
        gridSize,
        excludedWords: [...candidateEntries.map((entry) => entry.word), ...recentAvoidWords],
        maxFillLength: bestPlacedWords.length < 6 ? 4 : MINI_MAX_WORD_LENGTH,
        usageTracker: params.usageTracker,
      });
      console.info({
        event: 'daily_phase_timing',
        phase: 'mini-guardrail-candidates',
        variant,
        elapsedMs: Date.now() - boostFillStartedAt,
      });
      const boostByLength = boostFill.entries
        .filter((entry) => entry.source === 'fill')
        .sort((a, b) => b.word.length - a.word.length);
      const boostPreferred = boostByLength.filter((entry) => entry.word.length >= 4);
      const boostFallback = boostByLength.filter((entry) => entry.word.length === 3);
      const boostEntries = [...boostPreferred, ...boostFallback].slice(0, 28);
      if (boostEntries.length > 0) {
        candidateEntries = prepareEntriesForGrid(
          normalizeEntries([...candidateEntries, ...boostEntries], language),
          gridSize,
          MINI_MAX_CANDIDATES
        );
        registerClues(boostEntries);
        registerClues(candidateEntries);
      }

      const wordCountPlacementStartedAt = Date.now();
      const wordCountRun = await getBestCrosswordPlacement({
        words: candidateEntries.map((entry) => entry.word),
        gridSize,
        attempts: Math.max(miniMicroAttempts + 2, 18),
        baseIterations: BASE_LAYOUT_ITERATIONS + 450,
        deadlineAt,
      });
      console.info({
        event: 'daily_phase_timing',
        phase: 'mini-guardrail-placement',
        variant,
        elapsedMs: Date.now() - wordCountPlacementStartedAt,
        attemptsUsed: wordCountRun.attemptsUsed,
        candidateCount: candidateEntries.length,
      });
      layoutAttemptsTotal += wordCountRun.attemptsUsed;
      const wordCountPlaced = Array.from(wordCountRun.crossword.puzzle!.words);
      const improvedWordCount =
        wordCountPlaced.length > bestPlacedWords.length ||
        (wordCountPlaced.length === bestPlacedWords.length &&
          isBetterMiniCoverageCandidate(wordCountRun.crossword, bestCrossword));
      if (improvedWordCount) {
        bestCrossword = wordCountRun.crossword;
        bestPlacedWords = wordCountPlaced;
        bestMiniCoverage = getMiniCoverageMetrics(bestCrossword.grid ?? []);
        phaseReached = 'fill-assist';
      }
    }

    // Hard safety fallback: avoid returning unplayable mini boards (e.g. 4 words).
    if (isMini && bestPlacedWords.length < MINI_HARD_MIN_PLAYABLE_WORDS) {
      const emergencyFillStartedAt = Date.now();
      const emergencyFill = await getFillAssistEntries({
        topic: 'Daily General Crossword',
        difficulty: dailyDifficulty,
        language,
        minCount: 14,
        maxCount: 32,
        targetCount: profile.target,
        gridSize,
        excludedWords: [...candidateEntries.map((entry) => entry.word), ...recentAvoidWords],
        maxFillLength: 4,
        usageTracker: params.usageTracker,
      });
      console.info({
        event: 'daily_phase_timing',
        phase: 'mini-emergency-candidates',
        variant,
        elapsedMs: Date.now() - emergencyFillStartedAt,
      });
      const emergencyEntries = emergencyFill.entries
        .filter((entry) => entry.source === 'fill')
        .sort((a, b) => a.word.length - b.word.length)
        .slice(0, 32);
      const emergencyPool = prepareEntriesForGrid(
        normalizeEntries([...candidateEntries, ...emergencyEntries], language),
        gridSize,
        MINI_MAX_CANDIDATES
      );
      registerClues(emergencyEntries);
      registerClues(emergencyPool);

      const emergencyPlacementStartedAt = Date.now();
      const emergencyRun = await getBestCrosswordPlacement({
        words: emergencyPool.map((entry) => entry.word),
        gridSize,
        attempts: Math.max(miniMicroAttempts + 4, 20),
        baseIterations: BASE_LAYOUT_ITERATIONS + 550,
        // Give the emergency run a short extra budget to recover from pathological 4-word results.
        deadlineAt: Math.max(deadlineAt, Date.now() + 3000),
      });
      console.info({
        event: 'daily_phase_timing',
        phase: 'mini-emergency-placement',
        variant,
        elapsedMs: Date.now() - emergencyPlacementStartedAt,
        attemptsUsed: emergencyRun.attemptsUsed,
        candidateCount: emergencyPool.length,
      });
      layoutAttemptsTotal += emergencyRun.attemptsUsed;
      const emergencyPlacedWords = Array.from(emergencyRun.crossword.puzzle!.words);
      if (emergencyPlacedWords.length > bestPlacedWords.length) {
        bestCrossword = emergencyRun.crossword;
        bestPlacedWords = emergencyPlacedWords;
        bestMiniCoverage = getMiniCoverageMetrics(bestCrossword.grid ?? []);
        phaseReached = 'fill-assist';
        candidateEntries = emergencyPool;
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
    placedWords.forEach((word) => {
      const key = word.toUpperCase();
      const clue = clueEntriesByWord.get(key);
      if (clue) clueMap.set(key, clue);
    });
  
    // const missingPlacedWords = placedWords.filter((word) => !clueMap.has(word.toUpperCase()));
    const annotations = annotatePuzzle(bestCrossword.puzzle!, clueMap);
    const clueMissingCount = annotations.filter((annotation) => !annotation.clue).length;
    const clueCompleteness =
      annotations.length > 0 ? 1 - clueMissingCount / annotations.length : 1;

    const miniFinalAccepted =
      !isMini ||
      (placedWords.length >= MINI_HARD_MIN_PLAYABLE_WORDS && clueMissingCount === 0);
    if (!miniFinalAccepted) {
      console.warn({
        event: 'mini_final_gate_retry',
        generationAttempt,
        placedWords: placedWords.length,
        miniHardMinPlayableWords: MINI_HARD_MIN_PLAYABLE_WORDS,
        clueMissingCount,
        clueCompleteness,
      });
      if (generationAttempt < MINI_MAX_GENERATION_RETRIES) {
        return generateDailyCrosswordInternal({
          ...params,
          _generationAttempt: generationAttempt + 1,
        });
      }

      const canUseFallbackMini = placedWords.length >= MINI_FAILSAFE_MIN_PLAYABLE_WORDS && clueMissingCount === 0;
      if (canUseFallbackMini) {
        console.warn({
          event: 'mini_final_gate_fallback_accept',
          generationAttempt,
          placedWords: placedWords.length,
          fallbackMinPlayableWords: MINI_FAILSAFE_MIN_PLAYABLE_WORDS,
          hardMinPlayableWords: MINI_HARD_MIN_PLAYABLE_WORDS,
          clueMissingCount,
          clueCompleteness,
        });
      } else {
        throw new Error(
          `Failed to generate a playable mini crossword after ${MINI_MAX_GENERATION_RETRIES + 1} attempts.`
        );
      }
    }
  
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

    console.info({
      event: 'daily_generation_timing_summary',
      variant,
      elapsedMs: placementStats.elapsedMs,
      attempts: placementStats.attempts,
      phaseReached: placementStats.phaseReached,
      placedCount: placementStats.placedCount,
      placedFillCount: placementStats.placedFillCount,
      deadlineHit: placementStats.deadlineHit,
    });
  
    return {
      grid: bestCrossword.grid,
      annotations,
      puzzleDensity: bestCrossword.puzzleDensity,
      placementStats,
    };
  };
