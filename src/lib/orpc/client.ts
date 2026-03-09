"use client";

import { createORPCClient, ORPCError } from "@orpc/client";
import type { ContractRouterClient } from "@orpc/contract";
import { OpenAPILink } from "@orpc/openapi-client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { apiContract } from "./contract";

export type AppORPCClient = ContractRouterClient<typeof apiContract>;

const getORPCBaseUrl = () => {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/api`;
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    return `${process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/api`;
  }

  return "http://localhost:3000/api";
};

export const createAppORPC = () => {
  const link = new OpenAPILink(apiContract, {
    url: getORPCBaseUrl(),
    fetch: async (request, init) => {
      return fetch(request, {
        ...init,
        credentials: "include",
      });
    },
  });

  const client = createORPCClient<AppORPCClient>(link);
  const queryUtils = createTanstackQueryUtils(client);

  return {
    client,
    queryUtils,
  };
};

export const getORPCErrorStatus = (error: unknown): number | null => {
  if (error instanceof ORPCError) {
    return error.status;
  }

  return null;
};

export const getORPCErrorMessage = (error: unknown): string | null => {
  if (!(error instanceof ORPCError)) {
    return null;
  }

  const data = error.data as { message?: unknown } | undefined;
  return typeof data?.message === "string" ? data.message : null;
};

export const isUnauthorizedORPCError = (error: unknown): boolean => {
  return getORPCErrorStatus(error) === 401;
};

export const isNotFoundORPCError = (error: unknown): boolean => {
  return getORPCErrorStatus(error) === 404;
};

export const isConflictORPCError = (error: unknown): boolean => {
  return getORPCErrorStatus(error) === 409;
};

export const isRateLimitORPCError = (error: unknown): boolean => {
  return getORPCErrorStatus(error) === 429;
};
