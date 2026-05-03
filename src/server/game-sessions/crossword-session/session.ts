import "server-only";

import { randomUUID } from "crypto";
import { CROSSWORD_GRID_MASK_REGEX, normalizeCrosswordAnswer } from "@/lib/crosswordText";
import { getRedis } from "@/server/redis";
import { EnvHelper } from "@/utils/EnvHelper";

export const CROSSWORD_SESSION_TTL_SECONDS = 60 * 60 * 24;

const RATE_LIMIT_WINDOW_SECONDS = 60;

export type CrosswordSessionStatus = "active" | "won" | "gave_up";
export type CrosswordSessionMode = "daily" | "themed" | "starter" | "public";

export type CrosswordSessionAnnotation = {
  index: number;
  vertical: boolean;
  start: { x: number; y: number };
  length: number;
  clue?: string;
  answer: string;
};

export type CrosswordPublicAnnotation = Omit<CrosswordSessionAnnotation, "answer">;

export type CrosswordPowerUpsState = {
  letter: {
    enabled: boolean;
    remaining: number;
  };
  word: {
    enabled: boolean;
    remaining: number;
  };
};

export type CrosswordSessionTimer = {
  active: boolean;
  mode: "stopwatch";
};

export type CrosswordSession = {
  userId: string;
  locale: string;
  mode: CrosswordSessionMode;
  status: CrosswordSessionStatus;
  timer: CrosswordSessionTimer;
  gridSolution: string[];
  gridMask: string[];
  annotations: CrosswordSessionAnnotation[];
  solvedWordKeys: string[];
  attemptedWordKeys: string[];
  lockedCellKeys: string[];
  powerUpLetterCells: string[];
  powerUpWordIndexes: number[];
  powerUpsUsedCount: number;
  powerUps: CrosswordPowerUpsState;
  createdAt: number;
  expiresAt: number;
};

export type RateLimitAction = "check_word" | "check_manual" | "powerup" | "give_up";

const rateLimitByAction: Record<RateLimitAction, number> = {
  check_word: 120,
  check_manual: 20,
  powerup: 30,
  give_up: 10,
};

const sessionRedisKey = (sessionId: string) => `cw:session:${sessionId}`;

export const toWordKey = (index: number, vertical: boolean): string => `${vertical ? "D" : "A"}-${index}`;

export const buildGridMask = (gridSolution: string[]): string[] => {
  return gridSolution.map((row) => row.replace(CROSSWORD_GRID_MASK_REGEX, "."));
};

export const toPublicAnnotations = (annotations: CrosswordSessionAnnotation[]): CrosswordPublicAnnotation[] => {
  return annotations.map((annotation) => ({
    index: annotation.index,
    vertical: annotation.vertical,
    start: annotation.start,
    length: annotation.length,
    clue: annotation.clue,
  }));
};

export const toAnswerAnnotations = (annotations: CrosswordSessionAnnotation[]) => {
  return annotations.map((annotation) => ({
    index: annotation.index,
    vertical: annotation.vertical,
    start: annotation.start,
    length: annotation.length,
    clue: annotation.clue,
    answer: annotation.answer,
  }));
};

export const getWordCellKeys = (annotation: Pick<CrosswordSessionAnnotation, "start" | "length" | "vertical">): string[] => {
  const keys: string[] = [];

  for (let i = 0; i < annotation.length; i += 1) {
    const row = annotation.vertical ? annotation.start.y + i : annotation.start.y;
    const col = annotation.vertical ? annotation.start.x : annotation.start.x + i;
    keys.push(`${row}-${col}`);
  }

  return keys;
};

export const buildLockedCellKeysFromSolvedWords = (
  annotations: CrosswordSessionAnnotation[],
  solvedWordKeys: string[]
): string[] => {
  const solvedSet = new Set(solvedWordKeys);
  const locked = new Set<string>();

  for (const annotation of annotations) {
    const key = toWordKey(annotation.index, annotation.vertical);
    if (!solvedSet.has(key)) {
      continue;
    }

    for (const cellKey of getWordCellKeys(annotation)) {
      locked.add(cellKey);
    }
  }

  return Array.from(locked);
};

const sortUnique = (values: string[]): string[] => {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
};

const sortUniqueNumber = (values: number[]): number[] => {
  return Array.from(new Set(values)).sort((a, b) => a - b);
};

export const updateSolvedWord = (session: CrosswordSession, wordKey: string): CrosswordSession => {
  const solvedWordKeys = sortUnique([...session.solvedWordKeys, wordKey]);
  const attemptedWordKeys = sortUnique([...(session.attemptedWordKeys ?? []), wordKey]);
  const solvedLockedCells = buildLockedCellKeysFromSolvedWords(session.annotations, solvedWordKeys);
  const lockedCellKeys = sortUnique([...session.lockedCellKeys, ...solvedLockedCells]);

  return {
    ...session,
    solvedWordKeys,
    attemptedWordKeys,
    lockedCellKeys,
    status: solvedWordKeys.length >= session.annotations.length ? "won" : session.status,
  };
};

export const normalizeAnswer = (value: string, locale?: string): string =>
  normalizeCrosswordAnswer(value, locale);

export const createCrosswordSession = async (params: {
  userId: string;
  locale: string;
  mode: CrosswordSessionMode;
  timer: CrosswordSessionTimer;
  gridSolution: string[];
  annotations: CrosswordSessionAnnotation[];
  powerUps: CrosswordPowerUpsState;
}): Promise<{ sessionId: string; session: CrosswordSession }> => {
  const now = Date.now();
  const sessionId = randomUUID();
  const session: CrosswordSession = {
    userId: params.userId,
    locale: params.locale,
    mode: params.mode,
    status: "active",
    timer: params.timer,
    gridSolution: params.gridSolution,
    gridMask: buildGridMask(params.gridSolution),
    annotations: params.annotations,
    solvedWordKeys: [],
    attemptedWordKeys: [],
    lockedCellKeys: [],
    powerUpLetterCells: [],
    powerUpWordIndexes: [],
    powerUpsUsedCount: 0,
    powerUps: params.powerUps,
    createdAt: now,
    expiresAt: now + CROSSWORD_SESSION_TTL_SECONDS * 1000,
  };

  const redis = getRedis();
  await redis.set(sessionRedisKey(sessionId), session, {
    ex: CROSSWORD_SESSION_TTL_SECONDS,
  });

  return { sessionId, session };
};

export const getCrosswordSession = async (sessionId: string): Promise<CrosswordSession | null> => {
  const redis = getRedis();
  const session = await redis.get<CrosswordSession>(sessionRedisKey(sessionId));
  return session ?? null;
};

export const saveCrosswordSession = async (sessionId: string, session: CrosswordSession): Promise<void> => {
  const redis = getRedis();
  await redis.set(sessionRedisKey(sessionId), session, {
    ex: CROSSWORD_SESSION_TTL_SECONDS,
  });
};

export const deleteCrosswordSession = async (sessionId: string): Promise<void> => {
  const redis = getRedis();
  await redis.del(sessionRedisKey(sessionId));
};

export const assertRateLimit = async (action: RateLimitAction, identifier: string): Promise<void> => {
  // In local/dev environments, remote rate-limit checks can dominate request latency.
  // Keep strict enforcement in production unless explicitly disabled.
  const enforceRateLimit =
    EnvHelper.runtime.isProduction && !EnvHelper.flags.disableGameRateLimit;
  if (!enforceRateLimit) {
    return;
  }

  const redis = getRedis();
  const minuteBucket = Math.floor(Date.now() / 1000 / RATE_LIMIT_WINDOW_SECONDS);
  const key = `cw:rate:${action}:${identifier}:${minuteBucket}`;
  const limit = rateLimitByAction[action];

  const count = await redis.incr(key);
  if (count === 1) {
    await redis.expire(key, RATE_LIMIT_WINDOW_SECONDS);
  }

  if (count > limit) {
    throw new Error("RATE_LIMIT_EXCEEDED");
  }
};

export const getAnnotationByWordRef = (
  annotations: CrosswordSessionAnnotation[],
  index: number,
  vertical: boolean
): CrosswordSessionAnnotation | null => {
  return annotations.find((annotation) => annotation.index === index && annotation.vertical === vertical) ?? null;
};

export const getWordFromSolution = (session: CrosswordSession, annotation: CrosswordSessionAnnotation): string => {
  const letters: string[] = [];

  for (let i = 0; i < annotation.length; i += 1) {
    const row = annotation.vertical ? annotation.start.y + i : annotation.start.y;
    const col = annotation.vertical ? annotation.start.x : annotation.start.x + i;
    const gridRow = session.gridSolution[row];

    if (!gridRow) {
      continue;
    }

    const char = gridRow[col];
    if (!char || char === "#") {
      continue;
    }

    letters.push(char.toUpperCase());
  }

  return letters.join("");
};

export const isSessionOwnedByUser = (session: CrosswordSession, userId: string): boolean => {
  return session.userId === userId;
};

export const mergePowerUpLetterCell = (session: CrosswordSession, row: number, col: number): CrosswordSession => {
  const cellKey = `${row}-${col}`;
  const lockedCellKeys = sortUnique([...session.lockedCellKeys, cellKey]);

  return {
    ...session,
    lockedCellKeys,
    powerUpLetterCells: sortUnique([...session.powerUpLetterCells, cellKey]),
  };
};

export const mergePowerUpWord = (
  session: CrosswordSession,
  annotation: CrosswordSessionAnnotation
): CrosswordSession => {
  const wordKey = toWordKey(annotation.index, annotation.vertical);
  const solvedSession = updateSolvedWord(session, wordKey);

  return {
    ...solvedSession,
    powerUpWordIndexes: sortUniqueNumber([...solvedSession.powerUpWordIndexes, annotation.index]),
  };
};
