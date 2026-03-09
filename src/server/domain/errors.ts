export type DomainErrorCode =
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL_SERVER_ERROR';

export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

export class DailyAlreadyPlayedDomainError extends DomainError {
  constructor(message = 'DAILY_ALREADY_PLAYED') {
    super('CONFLICT', message);
    this.name = 'DailyAlreadyPlayedDomainError';
  }
}

export class SessionNotFoundDomainError extends DomainError {
  constructor(message: string) {
    super('NOT_FOUND', message);
    this.name = 'SessionNotFoundDomainError';
  }
}

export class SessionNotOwnedDomainError extends DomainError {
  constructor(message: string) {
    super('UNAUTHORIZED', message);
    this.name = 'SessionNotOwnedDomainError';
  }
}

export class SessionNotActiveDomainError extends DomainError {
  constructor(message: string) {
    super('CONFLICT', message);
    this.name = 'SessionNotActiveDomainError';
  }
}

export class RateLimitExceededDomainError extends DomainError {
  constructor(message = 'Too many requests, please try again in a minute') {
    super('TOO_MANY_REQUESTS', message);
    this.name = 'RateLimitExceededDomainError';
  }
}

export class NotFoundDomainError extends DomainError {
  constructor(message: string) {
    super('NOT_FOUND', message);
    this.name = 'NotFoundDomainError';
  }
}

export class ConflictDomainError extends DomainError {
  constructor(message: string) {
    super('CONFLICT', message);
    this.name = 'ConflictDomainError';
  }
}

export class InternalDomainError extends DomainError {
  constructor(message: string) {
    super('INTERNAL_SERVER_ERROR', message);
    this.name = 'InternalDomainError';
  }
}
