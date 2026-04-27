import { CrosswordSessionRepository } from "@/server/dataRepository";
import { buildCrosswordScoreSnapshot } from "@/server/game-sessions/crossword-session/scoring";
import { gamesConfig } from "@/config/games";
import { normalizeCrosswordAnswer } from "@/lib/crosswordText";
import z from "zod";

export const MIN_PLACED_THEMED_ENTRIES = gamesConfig.crossword.generation.themed.minPlacedEntries;
export const TARGET_MAX_PLACED_ENTRIES = gamesConfig.crossword.generation.themed.targetMaxPlacedEntries;
// Hard deadline for the full themed generation pipeline (all phases combined).
export const TOTAL_DENSITY_BUDGET_MS = gamesConfig.crossword.generation.themed.totalDensityBudgetMs;

export type DensityPhase = 'core' | 'density' | 'micro-fill' | 'fill-assist';
export type PlacementStats = {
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

export type DailyGenerationProfile = {
  target: number;
  min: number;
  max: number;
  minPlacedEntries: number;
  targetMaxPlacedEntries: number;
};

export const DAILY_GENERATION_PROFILE: DailyGenerationProfile = {
  ...gamesConfig.crossword.generation.daily.profile,
};

export const MINI_DAILY_GENERATION_PROFILE: DailyGenerationProfile = {
  ...gamesConfig.miniCrossword.generation.daily.profile,
};


export const dailyCrosswordPayloadSchema = z.object({
    grid: z.array(z.string()),
    annotations: z.array(
      z.object({
        index: z.number(),
        vertical: z.boolean(),
        word: z.string(),
        start: z.object({
          x: z.number(),
          y: z.number(),
        }),
        clue: z.string().optional(),
      })
    ),
    puzzleDensity: z.number().nullable().optional(),
    placementStats: z
      .object({
        placedCount: z.number(),
        placedThemeCount: z.number(),
        placedFillCount: z.number(),
        themeRatio: z.number(),
        targetReached: z.boolean(),
        phaseReached: z.enum(['core', 'density', 'micro-fill', 'fill-assist']),
        attempts: z.number(),
        elapsedMs: z.number(),
        deadlineHit: z.boolean(),
      })
      .optional(),
  });
  
  export const toSessionAnnotations = (
    locale: string,
    annotations: Array<{
      index: number;
      vertical: boolean;
      word: string;
      start: { x: number; y: number };
      clue?: string;
    }>
  ): CrosswordSessionRepository.CrosswordSessionAnnotation[] => {
    return annotations.map((annotation) => {
      const answer = normalizeCrosswordAnswer(annotation.word, locale);

      return {
      index: annotation.index,
      vertical: annotation.vertical,
      start: annotation.start,
      clue: annotation.clue,
      length: answer.length,
      answer,
    };
    });
  };
  
  export const toProgressPayload = (session: CrosswordSessionRepository.CrosswordSession) => ({
    solvedWordKeys: session.solvedWordKeys,
    lockedCellKeys: session.lockedCellKeys,
    allSolved: session.status === 'won' || session.solvedWordKeys.length >= session.annotations.length,
    scoreSnapshot: buildCrosswordScoreSnapshot(session),
  });
  
  export const toPowerUpsState = (powerUps: CrosswordSessionRepository.CrosswordPowerUpsState) => ({
    letter: {
      enabled: powerUps.letter.enabled,
      remaining: powerUps.letter.remaining,
    },
    word: {
      enabled: powerUps.word.enabled,
      remaining: powerUps.word.remaining,
    },
  });
