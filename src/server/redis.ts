import "server-only";

import { Redis } from "@upstash/redis";
import { EnvHelper } from "@/utils/EnvHelper";

let redisInstance: Redis | null = null;

export const getRedis = (): Redis => {
  if (redisInstance) {
    return redisInstance;
  }

  const hasRequiredEnv = Boolean(EnvHelper.server.upstashRedisRestUrl) && Boolean(EnvHelper.server.upstashRedisRestToken);

  if (!hasRequiredEnv) {
    throw new Error("Missing Upstash Redis env vars: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN");
  }

  redisInstance = Redis.fromEnv();
  return redisInstance;
};
