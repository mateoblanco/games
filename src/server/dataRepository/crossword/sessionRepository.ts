import {
  assertRateLimit,
  createCrosswordSession,
  deleteCrosswordSession,
  getAnnotationByWordRef,
  getCrosswordSession,
  getWordCellKeys,
  getWordFromSolution,
  isSessionOwnedByUser,
  mergePowerUpLetterCell,
  mergePowerUpWord,
  normalizeAnswer,
  saveCrosswordSession,
  toAnswerAnnotations,
  toPublicAnnotations,
  toWordKey,
  updateSolvedWord,
  type CrosswordPowerUpsState,
  type CrosswordSession,
  type CrosswordSessionAnnotation,
  type CrosswordSessionTimer,
  type RateLimitAction,
} from '@/server/game-sessions/crossword-session/session';
import { RateLimitExceededDomainError } from '@/server/domain/errors';

export type {
  CrosswordPowerUpsState,
  CrosswordSession,
  CrosswordSessionAnnotation,
  CrosswordSessionTimer,
  RateLimitAction,
};

export const createSession = createCrosswordSession;
export const deleteSession = deleteCrosswordSession;
export const getSession = getCrosswordSession;
export const saveSession = saveCrosswordSession;
export const isOwnedByUser = isSessionOwnedByUser;
export const getAnnotation = getAnnotationByWordRef;
export const getWordCells = getWordCellKeys;
export const getWordFromGrid = getWordFromSolution;
export const mergeLetterCell = mergePowerUpLetterCell;
export const mergeWord = mergePowerUpWord;
export const normalizeWordAnswer = normalizeAnswer;
export const toPublicSessionAnnotations = toPublicAnnotations;
export const toAnswerSessionAnnotations = toAnswerAnnotations;
export const toSessionWordKey = toWordKey;
export const updateSolvedSessionWord = updateSolvedWord;

export const assertSessionRateLimit = async (
  action: RateLimitAction,
  identifier: string
): Promise<void> => {
  try {
    await assertRateLimit(action, identifier);
  } catch (error) {
    if (error instanceof Error && error.message === 'RATE_LIMIT_EXCEEDED') {
      throw new RateLimitExceededDomainError();
    }

    throw error;
  }
};
