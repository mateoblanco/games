import "server-only";

import { RateLimitExceededDomainError } from "@/server/domain/errors";
import { getRedis } from "@/server/redis";
import { createApiErrorResponse } from "@/server/api-errors";
import { EnvHelper } from "@/utils/EnvHelper";

type EndpointAuthLevel = "public" | "guest_or_user" | "authenticated";
type EndpointCostLevel = "low" | "moderate" | "high";
type EndpointRiskLevel = "low" | "medium" | "high";
type EndpointDataExposure = "none" | "daily_status" | "profile_stats" | "session_state" | "session_mutation" | "game_generation";
type RateLimitIdentifierType = "ip" | "actor" | "user";

type EndpointRateLimitPolicy = {
  bucket: string;
  limit: number;
  windowSeconds: number;
  retryAfterSeconds: number;
  identifierTypes: RateLimitIdentifierType[];
};

export type EndpointSecurityDescriptor = {
  id: string;
  auth: EndpointAuthLevel;
  cost: EndpointCostLevel;
  risk: EndpointRiskLevel;
  dataExposure: EndpointDataExposure;
  rateLimit: EndpointRateLimitPolicy | null;
};

export type ApiRequestProtectionContext = {
  userId: string | null;
  ip: string | null;
  endpoint: EndpointSecurityDescriptor;
};

const FLAGGED_RESPONSE_STATUSES = new Set([401, 404, 409, 429]);

const DEFAULT_RATE_LIMIT_MESSAGE = "Too many requests, please try again in a minute";
const TRUST_PROXY_HEADERS = EnvHelper.flags.trustProxyHeaders;
const ENFORCE_API_RATE_LIMIT =
  EnvHelper.runtime.isProduction && !EnvHelper.flags.disableApiRateLimit;

const endpointSecurityByPath: Record<string, EndpointSecurityDescriptor> = {
  "/api/daily_status": {
    id: "daily_status",
    auth: "public",
    cost: "low",
    risk: "low",
    dataExposure: "daily_status",
    rateLimit: {
      bucket: "daily-status",
      limit: 120,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip"],
    },
  },
  "/api/user_profile": {
    id: "user_profile",
    auth: "authenticated",
    cost: "low",
    risk: "low",
    dataExposure: "profile_stats",
    rateLimit: {
      bucket: "user-profile",
      limit: 60,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "ip"],
    },
  },
  "/api/daily_trivia": {
    id: "daily_trivia",
    auth: "guest_or_user",
    cost: "high",
    risk: "high",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "daily-session-start",
      limit: 12,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/daily_trivia_start": {
    id: "daily_trivia_start",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "daily-session-start",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/daily_crossword": {
    id: "daily_crossword",
    auth: "guest_or_user",
    cost: "high",
    risk: "high",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "daily-session-start",
      limit: 12,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/daily_crossword_start": {
    id: "daily_crossword_start",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "daily-session-start",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/daily_mini_crossword": {
    id: "daily_mini_crossword",
    auth: "guest_or_user",
    cost: "high",
    risk: "high",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "daily-session-start",
      limit: 12,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/daily_mini_crossword_start": {
    id: "daily_mini_crossword_start",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "daily-session-start",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/themed_trivia": {
    id: "themed_trivia",
    auth: "guest_or_user",
    cost: "high",
    risk: "high",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "themed-generation",
      limit: 6,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "actor", "ip"],
    },
  },
  "/api/themed_trivia_start": {
    id: "themed_trivia_start",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "themed-session-start",
      limit: 12,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "actor", "ip"],
    },
  },
  "/api/themed_trivia_cancel": {
    id: "themed_trivia_cancel",
    auth: "guest_or_user",
    cost: "low",
    risk: "low",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "themed-session-cancel",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "actor", "ip"],
    },
  },
  "/api/themed_crossword": {
    id: "themed_crossword",
    auth: "guest_or_user",
    cost: "high",
    risk: "high",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "themed-generation",
      limit: 4,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "actor", "ip"],
    },
  },
  "/api/themed_crossword_start": {
    id: "themed_crossword_start",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "themed-session-start",
      limit: 10,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "actor", "ip"],
    },
  },
  "/api/themed_crossword_cancel": {
    id: "themed_crossword_cancel",
    auth: "guest_or_user",
    cost: "low",
    risk: "low",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "themed-session-cancel",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "actor", "ip"],
    },
  },
  "/api/starter_games": {
    id: "starter_games",
    auth: "guest_or_user",
    cost: "low",
    risk: "low",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "starter-list",
      limit: 60,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/public_game_detail": {
    id: "public_game_detail",
    auth: "guest_or_user",
    cost: "low",
    risk: "low",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "public-game-detail",
      limit: 120,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/public_game_attempt_status": {
    id: "public_game_attempt_status",
    auth: "guest_or_user",
    cost: "low",
    risk: "low",
    dataExposure: "session_state",
    rateLimit: {
      bucket: "public-game-status",
      limit: 120,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/public_trivia_start": {
    id: "public_trivia_start",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "public-game-start",
      limit: 30,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/public_crossword_start": {
    id: "public_crossword_start",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "public-game-start",
      limit: 30,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/public_game_link_for_session": {
    id: "public_game_link_for_session",
    auth: "authenticated",
    cost: "moderate",
    risk: "high",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "public-game-share",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "ip"],
    },
  },
  "/api/publish_public_game_for_session": {
    id: "publish_public_game_for_session",
    auth: "authenticated",
    cost: "moderate",
    risk: "high",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "public-game-share",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "ip"],
    },
  },
  "/api/starter_trivia": {
    id: "starter_trivia",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "starter-session-start",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/starter_crossword": {
    id: "starter_crossword",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "game_generation",
    rateLimit: {
      bucket: "starter-session-start",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["ip", "actor"],
    },
  },
  "/api/publish_starter_from_session": {
    id: "publish_starter_from_session",
    auth: "authenticated",
    cost: "moderate",
    risk: "high",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "starter-publish",
      limit: 20,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["user", "ip"],
    },
  },
  "/api/trivia_session_state": {
    id: "trivia_session_state",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_state",
    rateLimit: {
      bucket: "session-state",
      limit: 120,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/crossword_session_state": {
    id: "crossword_session_state",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_state",
    rateLimit: {
      bucket: "session-state",
      limit: 120,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/trivia_submit_answer": {
    id: "trivia_submit_answer",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 180,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/trivia_apply_powerup": {
    id: "trivia_apply_powerup",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 180,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/trivia_timeout_question": {
    id: "trivia_timeout_question",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 180,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/trivia_give_up": {
    id: "trivia_give_up",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 90,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/trivia_finalize": {
    id: "trivia_finalize",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 90,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/crossword_check_word": {
    id: "crossword_check_word",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 180,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/crossword_check_manual": {
    id: "crossword_check_manual",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 90,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/crossword_powerup_letter": {
    id: "crossword_powerup_letter",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 120,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/crossword_powerup_word": {
    id: "crossword_powerup_word",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 120,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/crossword_give_up": {
    id: "crossword_give_up",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 90,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
  "/api/crossword_finalize": {
    id: "crossword_finalize",
    auth: "guest_or_user",
    cost: "moderate",
    risk: "medium",
    dataExposure: "session_mutation",
    rateLimit: {
      bucket: "session-mutation",
      limit: 90,
      windowSeconds: 60,
      retryAfterSeconds: 60,
      identifierTypes: ["actor", "ip"],
    },
  },
};

const unknownEndpointSecurity: EndpointSecurityDescriptor = {
  id: "unknown",
  auth: "public",
  cost: "low",
  risk: "medium",
  dataExposure: "none",
  rateLimit: null,
};

const resolveIdentifierValue = (
  identifierType: RateLimitIdentifierType,
  params: { userId: string | null; actorId: string | null; ip: string | null }
): string | null => {
  switch (identifierType) {
    case "ip":
      return params.ip ? `ip:${params.ip}` : null;
    case "actor":
      return params.actorId ? `actor:${params.actorId}` : null;
    case "user":
      return params.userId ? `user:${params.userId}` : null;
    default:
      return null;
  }
};

const toRateLimitKey = (params: {
  bucket: string;
  identifier: string;
  windowSeconds: number;
  now?: number;
}) => {
  const nowSeconds = params.now ?? Math.floor(Date.now() / 1000);
  const bucketWindow = Math.floor(nowSeconds / params.windowSeconds);
  return `api:rate:${params.bucket}:${params.identifier}:${bucketWindow}`;
};

export const resolveEndpointSecurityDescriptor = (pathname: string): EndpointSecurityDescriptor =>
  endpointSecurityByPath[pathname] ?? unknownEndpointSecurity;

export const getRequestIp = (request: Request): string | null => {
  if (!TRUST_PROXY_HEADERS) {
    return null;
  }

  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwardedFor) {
    return forwardedFor;
  }

  return request.headers.get("x-real-ip")?.trim() ?? null;
};

export const buildApiRequestProtectionContext = (
  request: Request,
  params: { userId?: string | null } = {}
): ApiRequestProtectionContext => ({
  userId: params.userId ?? null,
  ip: getRequestIp(request),
  endpoint: resolveEndpointSecurityDescriptor(new URL(request.url).pathname),
});

export const enforceApiRequestRateLimit = async (params: {
  endpoint: EndpointSecurityDescriptor;
  userId: string | null;
  actorId: string | null;
  ip: string | null;
  pathname: string;
}): Promise<void> => {
  const policy = params.endpoint.rateLimit;
  if (!policy || !ENFORCE_API_RATE_LIMIT) {
    return;
  }

  const identifiers = Array.from(
    new Set(
      policy.identifierTypes
        .map((identifierType) =>
          resolveIdentifierValue(identifierType, {
            userId: params.userId,
            actorId: params.actorId,
            ip: params.ip,
          })
        )
        .filter((value): value is string => Boolean(value))
    )
  );

  if (!identifiers.length) {
    return;
  }

  const redis = getRedis();

  for (const identifier of identifiers) {
    const rateLimitKey = toRateLimitKey({
      bucket: policy.bucket,
      identifier,
      windowSeconds: policy.windowSeconds,
    });
    const count = await redis.incr(rateLimitKey);

    if (count === 1) {
      await redis.expire(rateLimitKey, policy.windowSeconds);
    }

    if (count > policy.limit) {
      console.warn("[security] api_rate_limit_exceeded", {
        endpointId: params.endpoint.id,
        pathname: params.pathname,
        identifier,
        limit: policy.limit,
      });
      throw new RateLimitExceededDomainError();
    }
  }
};

export const createRateLimitApiResponse = (endpoint: EndpointSecurityDescriptor): Response => {
  const retryAfterSeconds = endpoint.rateLimit?.retryAfterSeconds ?? 60;
  const response = createApiErrorResponse("RATE_LIMIT_EXCEEDED", 429, DEFAULT_RATE_LIMIT_MESSAGE);
  response.headers.set("Retry-After", String(retryAfterSeconds));
  return response;
};

export const finalizeApiProtectionResponse = (params: {
  request: Request;
  response: Response;
  endpoint: EndpointSecurityDescriptor;
  userId: string | null;
  actorId: string | null;
  ip: string | null;
}): Response => {
  const retryAfterSeconds = params.endpoint.rateLimit?.retryAfterSeconds ?? 60;

  if (params.response.status === 429 && !params.response.headers.has("Retry-After")) {
    params.response.headers.set("Retry-After", String(retryAfterSeconds));
  }

  if (FLAGGED_RESPONSE_STATUSES.has(params.response.status)) {
    console.warn("[security] flagged_api_response", {
      method: params.request.method,
      pathname: new URL(params.request.url).pathname,
      endpointId: params.endpoint.id,
      status: params.response.status,
      userId: params.userId,
      actorId: params.actorId,
      ip: params.ip,
    });
  }

  return params.response;
};
