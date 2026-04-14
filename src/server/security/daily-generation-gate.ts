import "server-only";

import * as Sentry from "@sentry/nextjs";
import { randomUUID } from "crypto";
import { ConflictDomainError } from "@/server/domain/errors";
import { getRedis } from "@/server/redis";
import { EnvHelper } from "@/utils/EnvHelper";

const ENFORCE_DAILY_GENERATION_GATE =
  EnvHelper.runtime.isProduction && !EnvHelper.flags.disableDailyGenerationGate;
const ENFORCE_THEMED_GENERATION_GATE = EnvHelper.runtime.isProduction;
const DEFAULT_POLL_INTERVAL_MS = 500;
const DEFAULT_LOCK_TTL_SECONDS = 180;

const sleep = async (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const acquireGateLock = async (gateKey: string): Promise<string | null> => {
  const redis = getRedis();
  const lockToken = randomUUID();
  const lockAcquired = await redis.set(gateKey, lockToken, {
    nx: true,
    ex: DEFAULT_LOCK_TTL_SECONDS,
  });

  return lockAcquired ? lockToken : null;
};

const releaseGateLock = async (gateKey: string, lockToken: string): Promise<void> => {
  const redis = getRedis();
  const currentValue = await redis.get<string>(gateKey);
  if (currentValue === lockToken) {
    await redis.del(gateKey);
  }
};

export const buildDailyGenerationGateKey = (params: {
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  locale: string;
  dateKey: string;
}): string => `daily:gate:${params.gameType}:${params.locale}:${params.dateKey}`;

export const buildThemedGenerationGateKey = (params: {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
  dateKey: string;
}): string => `themed:gate:${params.userId}:${params.gameType}:${params.dateKey}`;

export const withDailyGenerationGate = async <T>(params: {
  gateKey: string;
  waitTimeoutMs: number;
  generate: () => Promise<T>;
  findExisting: () => Promise<T | null>;
}): Promise<T> => {
  if (!ENFORCE_DAILY_GENERATION_GATE) {
    return params.generate();
  }

  const lockToken = await acquireGateLock(params.gateKey);

  if (lockToken) {
    try {
      return await params.generate();
    } finally {
      try {
        await releaseGateLock(params.gateKey, lockToken);
      } catch (error) {
        Sentry.captureException(error);
        console.warn("[security] failed_to_release_daily_generation_gate", {
          gateKey: params.gateKey,
          error,
        });
      }
    }
  }

  const deadline = Date.now() + params.waitTimeoutMs;

  while (Date.now() < deadline) {
    const existing = await params.findExisting();
    if (existing) {
      return existing;
    }

    await sleep(DEFAULT_POLL_INTERVAL_MS);
  }

  const existing = await params.findExisting();
  if (existing) {
    return existing;
  }

  throw new ConflictDomainError("Daily game is being prepared, please try again shortly");
};

export const withThemedGenerationGate = async <T>(params: {
  gateKey: string;
  waitTimeoutMs: number;
  execute: () => Promise<T>;
}): Promise<T> => {
  if (!ENFORCE_THEMED_GENERATION_GATE) {
    return params.execute();
  }

  const deadline = Date.now() + params.waitTimeoutMs;

  while (Date.now() < deadline) {
    const lockToken = await acquireGateLock(params.gateKey);
    if (lockToken) {
      try {
        return await params.execute();
      } finally {
        try {
          await releaseGateLock(params.gateKey, lockToken);
        } catch (error) {
          Sentry.captureException(error);
          console.warn("[security] failed_to_release_themed_generation_gate", {
            gateKey: params.gateKey,
            error,
          });
        }
      }
    }

    await sleep(DEFAULT_POLL_INTERVAL_MS);
  }

  throw new ConflictDomainError("Themed game is being prepared, please try again shortly");
};
