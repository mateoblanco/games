import "server-only";

import * as Sentry from "@sentry/nextjs";
import { createHash, randomUUID } from "crypto";
import { ConflictDomainError } from "@/server/domain/errors";
import { getRedis } from "@/server/redis";
import { EnvHelper } from "@/utils/EnvHelper";

const ENFORCE_DAILY_GENERATION_GATE =
  EnvHelper.runtime.isProduction && !EnvHelper.flags.disableDailyGenerationGate;
const ENFORCE_THEMED_GENERATION_GATE = EnvHelper.runtime.isProduction;
const DEFAULT_POLL_INTERVAL_MS = 500;
const DEFAULT_LOCK_TTL_SECONDS = 180;
const ACTIVE_THEMED_REQUEST_TTL_SECONDS = 300;

const sleep = async (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const logGenerationGateEvent = (
  event: string,
  details: Record<string, unknown>
): void => {
  console.info("[generation_gate]", {
    event,
    ...details,
  });
};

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
  requestFingerprint: string;
}): string => {
  const requestHash = createHash("sha256")
    .update(params.requestFingerprint)
    .digest("hex")
    .slice(0, 16);

  return `themed:gate:${params.userId}:${params.gameType}:${params.dateKey}:${requestHash}`;
};

const buildLatestThemedGenerationRequestKey = (params: {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
}): string => `themed:latest:${params.userId}:${params.gameType}`;

const createSupersededRequestError = (): ConflictDomainError =>
  new ConflictDomainError("Themed generation request was superseded by a newer one", "REQUEST_SUPERSEDED");

const assertLatestThemedGenerationRequest = async (params: {
  latestRequestKey: string;
  requestToken: string;
}): Promise<void> => {
  const redis = getRedis();
  const activeRequestToken = await redis.get<string>(params.latestRequestKey);

  if (activeRequestToken !== params.requestToken) {
    throw createSupersededRequestError();
  }
};

export const registerLatestThemedGenerationRequest = async (params: {
  userId: string;
  gameType: "TRIVIA" | "CROSSWORD";
}): Promise<{ latestRequestKey: string; requestToken: string }> => {
  const latestRequestKey = buildLatestThemedGenerationRequestKey(params);
  const requestToken = randomUUID();
  const redis = getRedis();

  await redis.set(latestRequestKey, requestToken, {
    ex: ACTIVE_THEMED_REQUEST_TTL_SECONDS,
  });

  logGenerationGateEvent("themed_latest_request_registered", {
    latestRequestKey,
    requestToken,
  });

  return {
    latestRequestKey,
    requestToken,
  };
};

export const createThemedGenerationCancellationWatcher = (params: {
  latestRequestKey: string;
  requestToken: string;
  pollIntervalMs?: number;
}) => {
  const abortController = new AbortController();
  const pollIntervalMs = params.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;
  let checking = false;

  const stopWatcher = () => {
    disposed = true;
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  const failIfSuperseded = async () => {
    if (abortController.signal.aborted) {
      throw createSupersededRequestError();
    }

    await assertLatestThemedGenerationRequest({
      latestRequestKey: params.latestRequestKey,
      requestToken: params.requestToken,
    });
  };

  const scheduleNextCheck = () => {
    if (disposed) {
      return;
    }

    timeoutId = setTimeout(runCheck, pollIntervalMs);
    timeoutId.unref?.();
  };

  const runCheck = async () => {
    if (disposed || checking || abortController.signal.aborted) {
      return;
    }

    checking = true;

    try {
      await assertLatestThemedGenerationRequest({
        latestRequestKey: params.latestRequestKey,
        requestToken: params.requestToken,
      });
      scheduleNextCheck();
    } catch (error) {
      if (error instanceof ConflictDomainError && error.code === "REQUEST_SUPERSEDED") {
        logGenerationGateEvent("themed_request_superseded", {
          latestRequestKey: params.latestRequestKey,
          requestToken: params.requestToken,
        });
        abortController.abort(error);
        stopWatcher();
      } else {
        Sentry.captureException(error);
        console.warn("[generation_gate] themed_cancellation_watch_failed", {
          latestRequestKey: params.latestRequestKey,
          requestToken: params.requestToken,
          error,
        });
        scheduleNextCheck();
      }
    } finally {
      checking = false;
    }
  };

  scheduleNextCheck();

  return {
    abortSignal: abortController.signal,
    failIfSuperseded,
    dispose: stopWatcher,
  };
};

export const withDailyGenerationGate = async <T>(params: {
  gateKey: string;
  waitTimeoutMs: number;
  generate: () => Promise<T>;
  findExisting: () => Promise<T | null>;
}): Promise<T> => {
  if (!ENFORCE_DAILY_GENERATION_GATE) {
    return params.generate();
  }

  const startedAt = Date.now();
  const lockToken = await acquireGateLock(params.gateKey);

  if (lockToken) {
    logGenerationGateEvent("daily_lock_acquired", {
      gateKey: params.gateKey,
      wait_ms: Date.now() - startedAt,
    });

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
      logGenerationGateEvent("daily_existing_found", {
        gateKey: params.gateKey,
        wait_ms: Date.now() - startedAt,
      });
      return existing;
    }

    await sleep(DEFAULT_POLL_INTERVAL_MS);
  }

  const existing = await params.findExisting();
  if (existing) {
    logGenerationGateEvent("daily_existing_found_after_timeout_window", {
      gateKey: params.gateKey,
      wait_ms: Date.now() - startedAt,
    });
    return existing;
  }

  logGenerationGateEvent("daily_wait_timeout", {
    gateKey: params.gateKey,
    wait_ms: Date.now() - startedAt,
    timeout_ms: params.waitTimeoutMs,
  });

  throw new ConflictDomainError("Daily game is being prepared, please try again shortly", "GAME_PREPARING");
};

export const withThemedGenerationGate = async <T>(params: {
  gateKey: string;
  waitTimeoutMs: number;
  execute: () => Promise<T>;
}): Promise<T> => {
  if (!ENFORCE_THEMED_GENERATION_GATE) {
    return params.execute();
  }

  const startedAt = Date.now();
  const deadline = Date.now() + params.waitTimeoutMs;

  while (Date.now() < deadline) {
    const lockToken = await acquireGateLock(params.gateKey);
    if (lockToken) {
      logGenerationGateEvent("themed_lock_acquired", {
        gateKey: params.gateKey,
        wait_ms: Date.now() - startedAt,
      });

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

  logGenerationGateEvent("themed_wait_timeout", {
    gateKey: params.gateKey,
    wait_ms: Date.now() - startedAt,
    timeout_ms: params.waitTimeoutMs,
  });

  throw new ConflictDomainError("Themed game is being prepared, please try again shortly", "GAME_PREPARING");
};
