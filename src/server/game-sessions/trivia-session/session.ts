import "server-only";

import { randomUUID } from "crypto";
import { getRedis } from "@/server/redis";
import type { TopicCategory } from "@/server/logic/types";

export const TRIVIA_SESSION_TTL_SECONDS = 60 * 60 * 24;

const RATE_LIMIT_WINDOW_SECONDS = 60;

export type TriviaSessionStatus = "active" | "finished" | "gave_up";
export type TriviaQuestionStatus = "idle" | "answered" | "timed_out" | "advancing";
export type TriviaPowerUp = "bomb" | "repeat" | "skip";
export type TriviaSessionMode = "daily" | "themed" | "starter" | "public";

export type TriviaSessionPowerUpsState = {
  bomb: {
    enabled: boolean;
    remaining: number;
  };
  repeat: {
    enabled: boolean;
    remaining: number;
  };
  skip: {
    enabled: boolean;
    remaining: number;
  };
};

export type TriviaSessionTimer = {
  active: boolean;
  mode: "countdown";
  seconds: number;
};

export type TriviaSessionAnswer = {
  id: string;
  answer: string;
};

export type TriviaSessionQuestion = {
  id: string;
  category: TopicCategory | null;
  question: string;
  answers: TriviaSessionAnswer[];
  correctAnswerId: string;
  userAnswerId: string | null;
  userRepeatAnswerId: string | null;
  revealedCorrectAnswerId: string | null;
  hiddenAnswerIds: string[];
  timeUp: boolean;
  status: TriviaQuestionStatus;
  powerUp: TriviaPowerUp | null;
  resolved: boolean;
};

export type TriviaSession = {
  userId: string;
  locale: string;
  mode: TriviaSessionMode;
  status: TriviaSessionStatus;
  timer: TriviaSessionTimer;
  currentQuestionIndex: number;
  questions: TriviaSessionQuestion[];
  powerUps: TriviaSessionPowerUpsState;
  powerUpsUsedCount: number;
  createdAt: number;
  expiresAt: number;
};

export type TriviaRateLimitAction = "submit_answer" | "apply_powerup" | "timeout_question" | "give_up";

const rateLimitByAction: Record<TriviaRateLimitAction, number> = {
  submit_answer: 120,
  apply_powerup: 40,
  timeout_question: 40,
  give_up: 10,
};

const triviaSessionRedisKey = (sessionId: string) => `tr:session:${sessionId}`;

type SourceTriviaAnswer = {
  id: string;
  answer: string;
  isCorrect: boolean;
};

type SourceTriviaQuestion = {
  id: string;
  category?: string | null;
  question: string;
  answers: SourceTriviaAnswer[];
};

const sortUnique = (values: string[]): string[] => {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
};

const toSessionQuestion = (question: SourceTriviaQuestion): TriviaSessionQuestion => {
  const correctAnswer = question.answers.find((answer) => answer.isCorrect);
  if (!correctAnswer) {
    throw new Error(`Question ${question.id} has no correct answer`);
  }

  return {
    id: question.id,
    category: (question.category ?? null) as TopicCategory | null,
    question: question.question,
    answers: question.answers.map((answer) => ({
      id: answer.id,
      answer: answer.answer,
    })),
    correctAnswerId: correctAnswer.id,
    userAnswerId: null,
    userRepeatAnswerId: null,
    revealedCorrectAnswerId: null,
    hiddenAnswerIds: [],
    timeUp: false,
    status: "idle",
    powerUp: null,
    resolved: false,
  };
};

export const createTriviaSession = async (params: {
  userId: string;
  locale: string;
  mode: TriviaSessionMode;
  timer: TriviaSessionTimer;
  questions: SourceTriviaQuestion[];
  powerUps: TriviaSessionPowerUpsState;
}): Promise<{ sessionId: string; session: TriviaSession }> => {
  const now = Date.now();
  const sessionId = randomUUID();
  const session: TriviaSession = {
    userId: params.userId,
    locale: params.locale,
    mode: params.mode,
    status: "active",
    timer: params.timer,
    currentQuestionIndex: 0,
    questions: params.questions.map(toSessionQuestion),
    powerUps: params.powerUps,
    powerUpsUsedCount: 0,
    createdAt: now,
    expiresAt: now + TRIVIA_SESSION_TTL_SECONDS * 1000,
  };

  const redis = getRedis();
  await redis.set(triviaSessionRedisKey(sessionId), session, {
    ex: TRIVIA_SESSION_TTL_SECONDS,
  });

  return { sessionId, session };
};

export const getTriviaSession = async (sessionId: string): Promise<TriviaSession | null> => {
  const redis = getRedis();
  const session = await redis.get<TriviaSession>(triviaSessionRedisKey(sessionId));
  return session ?? null;
};

export const saveTriviaSession = async (sessionId: string, session: TriviaSession): Promise<void> => {
  const redis = getRedis();
  await redis.set(triviaSessionRedisKey(sessionId), session, {
    ex: TRIVIA_SESSION_TTL_SECONDS,
  });
};

export const deleteTriviaSession = async (sessionId: string): Promise<void> => {
  const redis = getRedis();
  await redis.del(triviaSessionRedisKey(sessionId));
};

export const assertTriviaRateLimit = async (action: TriviaRateLimitAction, identifier: string): Promise<void> => {
  const redis = getRedis();
  const minuteBucket = Math.floor(Date.now() / 1000 / RATE_LIMIT_WINDOW_SECONDS);
  const key = `tr:rate:${action}:${identifier}:${minuteBucket}`;
  const limit = rateLimitByAction[action];

  const count = await redis.incr(key);
  if (count === 1) {
    await redis.expire(key, RATE_LIMIT_WINDOW_SECONDS);
  }

  if (count > limit) {
    throw new Error("RATE_LIMIT_EXCEEDED");
  }
};

export const isTriviaSessionOwnedByUser = (session: TriviaSession, userId: string): boolean => {
  return session.userId === userId;
};

export const getTriviaQuestionById = (
  session: TriviaSession,
  questionId: string
): { question: TriviaSessionQuestion; index: number } | null => {
  const index = session.questions.findIndex((question) => question.id === questionId);
  if (index === -1) {
    return null;
  }

  return {
    question: session.questions[index],
    index,
  };
};

export const getCurrentTriviaQuestion = (
  session: TriviaSession
): { question: TriviaSessionQuestion; index: number } | null => {
  if (session.currentQuestionIndex < 0 || session.currentQuestionIndex >= session.questions.length) {
    return null;
  }

  return {
    question: session.questions[session.currentQuestionIndex],
    index: session.currentQuestionIndex,
  };
};

export const toPublicTriviaQuestion = (question: TriviaSessionQuestion) => ({
  id: question.id,
  category: question.category ?? null,
  question: question.question,
  answers: question.answers,
  userAnswerId: question.userAnswerId,
  userRepeatAnswerId: question.userRepeatAnswerId,
  revealedCorrectAnswerId: question.revealedCorrectAnswerId,
  hiddenAnswerIds: sortUnique(question.hiddenAnswerIds),
  timeUp: question.timeUp,
  status: question.status,
  powerUp: question.powerUp,
  isResolved: question.resolved,
});

export const toPublicTriviaQuestions = (questions: TriviaSessionQuestion[]) => {
  return questions.map(toPublicTriviaQuestion);
};

export const toPublicTriviaPowerUpsState = (powerUps: TriviaSessionPowerUpsState) => ({
  bomb: {
    enabled: powerUps.bomb.enabled,
    remaining: powerUps.bomb.remaining,
  },
  repeat: {
    enabled: powerUps.repeat.enabled,
    remaining: powerUps.repeat.remaining,
  },
  skip: {
    enabled: powerUps.skip.enabled,
    remaining: powerUps.skip.remaining,
  },
});
