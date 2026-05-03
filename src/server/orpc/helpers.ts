import { SharedGameRepository } from "@/server/dataRepository";
import { DomainError } from "@/server/domain/errors";
import { GameModeKey, requiresAuthenticatedGameMode } from "@/config/games";
import { apiContract } from "./contract";
import { ORPCError, implement } from "@orpc/server";
import { Prisma } from "@prisma/client";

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

export const assertAdmin = async (context: ORPCContext): Promise<string> => {
  const clerkUserId = assertAuthenticated(context);
  const user = await SharedGameRepository.findUserByClerkUserId(clerkUserId);

  if (!user?.isAdmin) {
    throw new ORPCError("FORBIDDEN", {
      data: {
        code: "FORBIDDEN",
        message: "You do not have permission to perform this action",
      },
    });
  }

  return clerkUserId;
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

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    throw new ORPCError("CONFLICT", {
      data: {
        code: "CONFLICT",
        message: "A conflicting record already exists",
      },
    });
  }

  throw error;
};

export const withDomainErrorMapping = <T>(handler: () => Promise<T>): Promise<T> =>
  handler().catch((error) => throwMappedDomainError(error));
