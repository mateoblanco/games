import type { ApiErrorCode } from "@/lib/api-error-contract";

export type DomainHttpStatus =
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "TOO_MANY_REQUESTS"
  | "INTERNAL_SERVER_ERROR";

export class DomainError extends Error {
  readonly httpStatus: DomainHttpStatus;
  readonly code: ApiErrorCode;

  constructor(params: {
    httpStatus: DomainHttpStatus;
    code: ApiErrorCode;
    message?: string;
  }) {
    super(params.message);
    this.name = "DomainError";
    this.httpStatus = params.httpStatus;
    this.code = params.code;
  }
}

export class DailyAlreadyPlayedDomainError extends DomainError {
  constructor(message = "Daily game already played") {
    super({ httpStatus: "CONFLICT", code: "DAILY_ALREADY_PLAYED", message });
    this.name = "DailyAlreadyPlayedDomainError";
  }
}

export class SessionNotFoundDomainError extends DomainError {
  constructor(message: string) {
    super({ httpStatus: "NOT_FOUND", code: "SESSION_NOT_FOUND", message });
    this.name = "SessionNotFoundDomainError";
  }
}

export class SessionNotOwnedDomainError extends DomainError {
  constructor(message: string) {
    super({ httpStatus: "UNAUTHORIZED", code: "SESSION_NOT_OWNED", message });
    this.name = "SessionNotOwnedDomainError";
  }
}

export class SessionNotActiveDomainError extends DomainError {
  constructor(message: string) {
    super({ httpStatus: "CONFLICT", code: "SESSION_NOT_ACTIVE", message });
    this.name = "SessionNotActiveDomainError";
  }
}

export class RateLimitExceededDomainError extends DomainError {
  constructor(message = "Too many requests, please try again in a minute") {
    super({ httpStatus: "TOO_MANY_REQUESTS", code: "RATE_LIMIT_EXCEEDED", message });
    this.name = "RateLimitExceededDomainError";
  }
}

export class PlanLimitReachedDomainError extends DomainError {
  constructor(message = "You reached today's themed game quota for this game and plan") {
    super({ httpStatus: "CONFLICT", code: "PLAN_LIMIT_REACHED", message });
    this.name = "PlanLimitReachedDomainError";
  }
}

export class GuestThemedTrialExhaustedDomainError extends DomainError {
  constructor(message = "You already used your guest themed game trial") {
    super({ httpStatus: "CONFLICT", code: "GUEST_THEMED_TRIAL_EXHAUSTED", message });
    this.name = "GuestThemedTrialExhaustedDomainError";
  }
}

export class NotFoundDomainError extends DomainError {
  constructor(message: string) {
    super({ httpStatus: "NOT_FOUND", code: "NOT_FOUND", message });
    this.name = "NotFoundDomainError";
  }
}

export class ConflictDomainError extends DomainError {
  constructor(message: string, code: ApiErrorCode = "CONFLICT") {
    super({ httpStatus: "CONFLICT", code, message });
    this.name = "ConflictDomainError";
  }
}

export class PublicGameAlreadyStartedDomainError extends ConflictDomainError {
  constructor(message = "This public game was already played by the current player") {
    super(message, "CONFLICT");
    this.name = "PublicGameAlreadyStartedDomainError";
  }
}

export class InternalDomainError extends DomainError {
  constructor(message: string, code: ApiErrorCode = "INTERNAL_ERROR") {
    super({ httpStatus: "INTERNAL_SERVER_ERROR", code, message });
    this.name = "InternalDomainError";
  }
}
