import "server-only";

import { Redis } from "@upstash/redis";

let redisInstance: Redis | null = null;

export const getRedis = (): Redis => {
  if (redisInstance) {
    return redisInstance;
  }

  const hasRequiredEnv = Boolean(process.env.UPSTASH_REDIS_REST_URL) && Boolean(process.env.UPSTASH_REDIS_REST_TOKEN);

  if (!hasRequiredEnv) {
    throw new Error("Missing Upstash Redis env vars: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN");
  }

  redisInstance = Redis.fromEnv();
  return redisInstance;
};
