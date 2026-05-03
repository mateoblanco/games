import {
  assertTriviaRateLimit,
  createTriviaSession,
  deleteTriviaSession,
  getCurrentTriviaQuestion,
  getTriviaQuestionById,
  getTriviaSession,
  isTriviaSessionOwnedByUser,
  saveTriviaSession,
  toPublicTriviaPowerUpsState,
  toPublicTriviaQuestion,
  toPublicTriviaQuestions,
  type TriviaPowerUp,
  type TriviaRateLimitAction,
  type TriviaSession,
  type TriviaSessionTimer,
  type TriviaSessionPowerUpsState,
} from '@/server/game-sessions/trivia-session/session';
import { RateLimitExceededDomainError } from '@/server/domain/errors';

export type {
  TriviaPowerUp,
  TriviaRateLimitAction,
  TriviaSession,
  TriviaSessionTimer,
  TriviaSessionPowerUpsState,
};

export const createSession = createTriviaSession;
export const deleteSession = deleteTriviaSession;
export const getSession = getTriviaSession;
export const saveSession = saveTriviaSession;
export const isSessionOwnedByUser = isTriviaSessionOwnedByUser;
export const getQuestionById = getTriviaQuestionById;
export const getCurrentQuestion = getCurrentTriviaQuestion;
export const toPublicQuestion = toPublicTriviaQuestion;
export const toPublicQuestions = toPublicTriviaQuestions;
export const toPublicPowerUpsState = toPublicTriviaPowerUpsState;

export const assertRateLimit = async (
  action: TriviaRateLimitAction,
  identifier: string
): Promise<void> => {
  try {
    await assertTriviaRateLimit(action, identifier);
  } catch (error) {
    if (error instanceof Error && error.message === 'RATE_LIMIT_EXCEEDED') {
      throw new RateLimitExceededDomainError();
    }

    throw error;
  }
};
