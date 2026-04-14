import { DomainError } from "@/server/domain/errors";
import { GameModeKey, requiresAuthenticatedGameMode } from "@/config/games";
import { apiContract } from "./contract";
import { ORPCError, implement } from "@orpc/server";

type ORPCContext = {
    userId: string | null;
    actorId: string | null;
    ip: string | null;
};

export const os = implement(apiContract).$context<ORPCContext>();

export const assertAuthenticated = (context: ORPCContext): string => {
  if (!context.userId) {
    throw new ORPCError("UNAUTHORIZED", {
      data: {
        code: "AUTH_REQUIRED",
        message: "You must be logged in to perform this action",
      },
    });
  }

  return context.userId;
};

export const assertActor = (context: ORPCContext): string => {
  if (!context.actorId) {
    throw new ORPCError("UNAUTHORIZED", {
      data: {
        code: "AUTH_REQUIRED",
        message: "You must be logged in to perform this action",
      },
    });
  }

  return context.actorId;
};

export const assertGameModeAccess = (
  context: ORPCContext,
  gameType: string,
  mode: GameModeKey
): string => {
  if (requiresAuthenticatedGameMode(gameType, mode)) {
    return assertAuthenticated(context);
  }

  return assertActor(context);
};

export const getRateLimitIdentifier = (context: ORPCContext): string =>
  context.actorId ?? context.ip ?? "anonymous";

export const throwMappedDomainError = (error: unknown): never => {
  if (error instanceof DomainError) {
    throw new ORPCError(error.httpStatus, {
      data: {
        code: error.code,
        ...(error.message ? { message: error.message } : {}),
      },
    });
  }

  throw error;
};

export const withDomainErrorMapping = <T>(handler: () => Promise<T>): Promise<T> =>
  handler().catch((error) => throwMappedDomainError(error));
