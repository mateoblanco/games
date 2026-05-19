export const API_ERROR_CODES = [
  "AUTH_REQUIRED",
  "FORBIDDEN",
  "DAILY_ALREADY_PLAYED",
  "GUEST_THEMED_TRIAL_EXHAUSTED",
  "GAME_PREPARING",
  "PREPARED_GAME_EXPIRED",
  "REQUEST_SUPERSEDED",
  "SESSION_NOT_FOUND",
  "SESSION_NOT_ACTIVE",
  "SESSION_NOT_OWNED",
  "RATE_LIMIT_EXCEEDED",
  "PLAN_LIMIT_REACHED",
  "NOT_FOUND",
  "CONFLICT",
  "INTERNAL_ERROR",
  "INVALID_TOPIC"
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export type ApiErrorPayload = {
  code: ApiErrorCode;
  message?: string;
};
