import { ORPCError } from "@orpc/client";
import { API_ERROR_CODES, type ApiErrorCode, type ApiErrorPayload } from "./api-error-contract";

export type ErrorDescriptionKey =
  | "message"
  | "authRequired"
  | "forbidden"
  | "gamePreparing"
  | "preparedGameExpired"
  | "sessionNotFound"
  | "sessionNotActive"
  | "sessionNotOwned"
  | "rateLimitExceeded"
  | "guestThemedTrialExhausted"
  | "planLimitReached"
  | "invalidTopic";

type ErrorPresentation =
  | {
      action: "toast";
      code: ApiErrorCode | null;
      descriptionKey: ErrorDescriptionKey;
    }
  | {
      action: "silent" | "state-only";
      code: ApiErrorCode | null;
      descriptionKey: null;
    };

const API_ERROR_CODE_SET = new Set<ApiErrorCode>(API_ERROR_CODES);

const DEFAULT_CODE_BY_STATUS: Record<number, ApiErrorCode> = {
  401: "AUTH_REQUIRED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  429: "RATE_LIMIT_EXCEEDED",
  500: "INTERNAL_ERROR",
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null;
};

export const isApiErrorCode = (value: unknown): value is ApiErrorCode => {
  return typeof value === "string" && API_ERROR_CODE_SET.has(value as ApiErrorCode);
};

const toApiErrorPayload = (value: unknown): ApiErrorPayload | null => {
  if (!isRecord(value) || !isApiErrorCode(value.code)) {
    return null;
  }

  return {
    code: value.code,
    message: typeof value.message === "string" ? value.message : undefined,
  };
};

export const getORPCErrorStatus = (error: unknown): number | null => {
  if (error instanceof ORPCError) {
    return error.status;
  }

  return null;
};

export const getORPCErrorPayload = (error: unknown): ApiErrorPayload | null => {
  if (!(error instanceof ORPCError)) {
    return null;
  }

  return toApiErrorPayload(error.data);
};

export const getORPCErrorCode = (error: unknown): ApiErrorCode | null => {
  const payload = getORPCErrorPayload(error);
  if (payload) {
    return payload.code;
  }

  const status = getORPCErrorStatus(error);
  if (status === null) {
    return null;
  }

  return DEFAULT_CODE_BY_STATUS[status] ?? "INTERNAL_ERROR";
};

export const getORPCErrorMessage = (error: unknown): string | null => {
  return getORPCErrorPayload(error)?.message ?? null;
};

export const parseApiErrorResponse = async (
  response: Response
): Promise<{ status: number; payload: ApiErrorPayload | null }> => {
  try {
    const payload = toApiErrorPayload(await response.json());

    return {
      status: response.status,
      payload: payload ?? (DEFAULT_CODE_BY_STATUS[response.status]
        ? { code: DEFAULT_CODE_BY_STATUS[response.status] }
        : null),
    };
  } catch {
    return {
      status: response.status,
      payload: DEFAULT_CODE_BY_STATUS[response.status]
        ? { code: DEFAULT_CODE_BY_STATUS[response.status] }
        : null,
    };
  }
};

export const resolveErrorPresentation = (params: {
  code: ApiErrorCode | null;
  source?: string;
  status?: number | null;
}): ErrorPresentation => {
  void params.source;
  void params.status;

  switch (params.code) {
    case "DAILY_ALREADY_PLAYED":
      return {
        action: "state-only",
        code: params.code,
        descriptionKey: null,
      };
    case "AUTH_REQUIRED":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "authRequired",
      };
    case "FORBIDDEN":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "forbidden",
      };
    case "GUEST_THEMED_TRIAL_EXHAUSTED":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "guestThemedTrialExhausted",
      };
    case "GAME_PREPARING":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "gamePreparing",
      };
    case "PREPARED_GAME_EXPIRED":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "preparedGameExpired",
      };
    case "REQUEST_SUPERSEDED":
      return {
        action: "silent",
        code: params.code,
        descriptionKey: null,
      };
    case "SESSION_NOT_FOUND":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "sessionNotFound",
      };
    case "SESSION_NOT_ACTIVE":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "sessionNotActive",
      };
    case "SESSION_NOT_OWNED":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "sessionNotOwned",
      };
    case "RATE_LIMIT_EXCEEDED":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "rateLimitExceeded",
      };
    case "PLAN_LIMIT_REACHED":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "planLimitReached",
      };
    case "INVALID_TOPIC":
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "invalidTopic",
      };
    default:
      return {
        action: "toast",
        code: params.code,
        descriptionKey: "message",
      };
  }
};
