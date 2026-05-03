import "server-only";

import { randomUUID } from "crypto";
import { getRedis } from "@/server/redis";
import type { AiUsageSnapshot } from "@/server/logic/costs";
import type { Difficulty } from "@/server/logic/types";
import type { PlacementStats } from "@/server/logic/crossword/utils";

const PREPARED_THEMED_GAME_TTL_SECONDS = 60 * 15;
const PREPARED_THEMED_START_LOCK_TTL_SECONDS = 60;

type PreparedTriviaQuestion = {
  id: string;
  category: string | null;
  question: string;
  answers: Array<{
    id: string;
    answer: string;
    isCorrect: boolean;
  }>;
};

export type PreparedThemedTriviaGame = {
  clerkUserId: string;
  locale: string;
  topic: string;
  difficulty: Difficulty;
  aiUsageSnapshot: AiUsageSnapshot;
  contentMetadataJson: Record<string, unknown>;
  questions: PreparedTriviaQuestion[];
};

export type PreparedThemedCrosswordGame = {
  clerkUserId: string;
  locale: string;
  topic: string;
  difficulty: Difficulty;
  aiUsageSnapshot: AiUsageSnapshot;
  contentMetadataJson: Record<string, unknown>;
  grid: string[];
  annotations: Array<{
    index: number;
    vertical: boolean;
    word: string;
    start: { x: number; y: number };
    clue?: string;
  }>;
  puzzleDensity?: number | null;
  placementStats?: PlacementStats;
};

const buildPreparedTriviaKey = (token: string) => `prep:themed:trivia:${token}`;
const buildPreparedCrosswordKey = (token: string) => `prep:themed:crossword:${token}`;
const buildPreparedTriviaStartLockKey = (token: string) => `prep:themed:trivia:${token}:start-lock`;
const buildPreparedCrosswordStartLockKey = (token: string) => `prep:themed:crossword:${token}:start-lock`;

const acquirePreparedStartLock = async (lockKey: string): Promise<string | null> => {
  const redis = getRedis();
  const lockToken = randomUUID();
  const lockAcquired = await redis.set(lockKey, lockToken, {
    nx: true,
    ex: PREPARED_THEMED_START_LOCK_TTL_SECONDS,
  });

  return lockAcquired ? lockToken : null;
};

const releasePreparedStartLock = async (lockKey: string, lockToken: string): Promise<void> => {
  const redis = getRedis();
  const currentValue = await redis.get<string>(lockKey);

  if (currentValue === lockToken) {
    await redis.del(lockKey);
  }
};

export const storePreparedThemedTriviaGame = async (
  game: PreparedThemedTriviaGame
): Promise<string> => {
  const token = randomUUID();
  const redis = getRedis();

  await redis.set(buildPreparedTriviaKey(token), game, {
    ex: PREPARED_THEMED_GAME_TTL_SECONDS,
  });

  return token;
};

export const readPreparedThemedTriviaGame = async (
  token: string
): Promise<PreparedThemedTriviaGame | null> => {
  const redis = getRedis();
  return (await redis.get<PreparedThemedTriviaGame>(buildPreparedTriviaKey(token))) ?? null;
};

export const consumePreparedThemedTriviaGame = async (
  token: string
): Promise<PreparedThemedTriviaGame | null> => {
  const redis = getRedis();
  return (await redis.getdel<PreparedThemedTriviaGame>(buildPreparedTriviaKey(token))) ?? null;
};

export const deletePreparedThemedTriviaGame = async (token: string): Promise<void> => {
  const redis = getRedis();
  await redis.del(buildPreparedTriviaKey(token));
};

export const acquirePreparedThemedTriviaGameStartLock = async (
  token: string
): Promise<string | null> => {
  return acquirePreparedStartLock(buildPreparedTriviaStartLockKey(token));
};

export const releasePreparedThemedTriviaGameStartLock = async (
  token: string,
  lockToken: string
): Promise<void> => {
  await releasePreparedStartLock(buildPreparedTriviaStartLockKey(token), lockToken);
};

export const storePreparedThemedCrosswordGame = async (
  game: PreparedThemedCrosswordGame
): Promise<string> => {
  const token = randomUUID();
  const redis = getRedis();

  await redis.set(buildPreparedCrosswordKey(token), game, {
    ex: PREPARED_THEMED_GAME_TTL_SECONDS,
  });

  return token;
};

export const readPreparedThemedCrosswordGame = async (
  token: string
): Promise<PreparedThemedCrosswordGame | null> => {
  const redis = getRedis();
  return (await redis.get<PreparedThemedCrosswordGame>(buildPreparedCrosswordKey(token))) ?? null;
};

export const consumePreparedThemedCrosswordGame = async (
  token: string
): Promise<PreparedThemedCrosswordGame | null> => {
  const redis = getRedis();
  return (await redis.getdel<PreparedThemedCrosswordGame>(buildPreparedCrosswordKey(token))) ?? null;
};

export const deletePreparedThemedCrosswordGame = async (token: string): Promise<void> => {
  const redis = getRedis();
  await redis.del(buildPreparedCrosswordKey(token));
};

export const acquirePreparedThemedCrosswordGameStartLock = async (
  token: string
): Promise<string | null> => {
  return acquirePreparedStartLock(buildPreparedCrosswordStartLockKey(token));
};

export const releasePreparedThemedCrosswordGameStartLock = async (
  token: string,
  lockToken: string
): Promise<void> => {
  await releasePreparedStartLock(buildPreparedCrosswordStartLockKey(token), lockToken);
};
