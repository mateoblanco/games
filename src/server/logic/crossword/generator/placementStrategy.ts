import { getCrossword, type CrosswordObjective } from './crosswordGenerator';

export const LAYOUT_ATTEMPTS_CORE = 6;
export const LAYOUT_ATTEMPTS_DENSITY = 7;
export const LAYOUT_ATTEMPTS_MICRO = 8;
export const BASE_LAYOUT_ITERATIONS = 300;
const LAYOUT_ITERATION_STEP = 150;

type PlacementRunResult = {
  crossword: Awaited<ReturnType<typeof getCrossword>>;
  attemptsUsed: number;
};

// Layout search is synchronous CPU work. Yielding between attempts lets abort
// signals, Redis cancellation polling and other requests make progress.
const yieldToEventLoop = () => new Promise<void>((resolve) => setImmediate(resolve));

export const getBestCrosswordPlacement = async (params: {
  words: string[];
  gridSize: number;
  attempts: number;
  baseIterations: number;
  deadlineAt: number;
  crosswordObjective?: CrosswordObjective;
  isBetterCandidate?: (
    candidate: Awaited<ReturnType<typeof getCrossword>>,
    best: Awaited<ReturnType<typeof getCrossword>> | null
  ) => boolean;
  shouldStopEarly?: (candidate: Awaited<ReturnType<typeof getCrossword>>) => boolean;
  /** Default flow only: stop as soon as an attempt places at least this many words. */
  targetPlacedCount?: number;
  /** Default flow only: stop after this many consecutive attempts without improvement. */
  patience?: number;
  abortSignal?: AbortSignal;
}): Promise<PlacementRunResult> => {
  if (params.words.length === 0) {
    throw new Error('No candidate words available for crossword placement.');
  }

  let best: Awaited<ReturnType<typeof getCrossword>> | null = null;
  let bestPlacedCount = -1;
  let attemptsUsed = 0;
  let attemptsWithoutImprovement = 0;

  // Always run at least one layout attempt, even if deadline is already reached.
  // We increase max iterations per attempt to spend search budget progressively.
  for (let i = 0; i < Math.max(1, params.attempts); i += 1) {
    if (i > 0 && Date.now() >= params.deadlineAt) break;

    if (params.abortSignal) {
      await yieldToEventLoop();
      params.abortSignal.throwIfAborted();
    }

    attemptsUsed += 1;
    const candidate = await getCrossword(
      {
        words: { entries: params.words },
        gridSize: params.gridSize,
      },
      {
        maxIterations: params.baseIterations + i * LAYOUT_ITERATION_STEP,
        objective: params.crosswordObjective,
      }
    );

    if (params.isBetterCandidate) {
      if (params.isBetterCandidate(candidate, best)) {
        best = candidate;
      }
    } else {
      // Default behavior for classic/themed flows: maximize placed words only.
      const placedCount = candidate.puzzle ? candidate.puzzle.words.size : 0;
      if (placedCount > bestPlacedCount) {
        best = candidate;
        bestPlacedCount = placedCount;
        attemptsWithoutImprovement = 0;
      } else {
        attemptsWithoutImprovement += 1;
      }

      if (params.targetPlacedCount !== undefined && bestPlacedCount >= params.targetPlacedCount) break;
      if (params.patience !== undefined && attemptsWithoutImprovement >= params.patience) break;
    }

    if (params.shouldStopEarly?.(candidate)) {
      if (params.isBetterCandidate && params.isBetterCandidate(candidate, best)) {
        best = candidate;
      }
      break;
    }
  }

  if (!best || !best.puzzle) {
    throw new Error(
      `Failed to generate themed crossword puzzle from candidate words. attemptsUsed=${attemptsUsed}`
    );
  }

  return { crossword: best, attemptsUsed };
};
