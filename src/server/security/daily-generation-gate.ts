import "server-only";

import { randomUUID } from "crypto";
import { ConflictDomainError } from "@/server/domain/errors";
import { getRedis } from "@/server/redis";

const ENFORCE_DAILY_GENERATION_GATE =
  process.env.NODE_ENV === "production" && process.env.DISABLE_DAILY_GENERATION_GATE !== "true";
const DEFAULT_POLL_INTERVAL_MS = 500;
const DEFAULT_LOCK_TTL_SECONDS = 180;

const sleep = async (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const buildDailyGenerationGateKey = (params: {
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  locale: string;
  dateKey: string;
}): string => `daily:gate:${params.gameType}:${params.locale}:${params.dateKey}`;

export const withDailyGenerationGate = async <T>(params: {
  gateKey: string;
  waitTimeoutMs: number;
  generate: () => Promise<T>;
  findExisting: () => Promise<T | null>;
}): Promise<T> => {
  if (!ENFORCE_DAILY_GENERATION_GATE) {
    return params.generate();
  }

  const redis = getRedis();
  const lockToken = randomUUID();
  const lockAcquired = await redis.set(params.gateKey, lockToken, {
    nx: true,
    ex: DEFAULT_LOCK_TTL_SECONDS,
  });

  if (lockAcquired) {
    try {
      return await params.generate();
    } finally {
      try {
        const currentValue = await redis.get<string>(params.gateKey);
        if (currentValue === lockToken) {
          await redis.del(params.gateKey);
        }
      } catch (error) {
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
