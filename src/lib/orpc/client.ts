"use client";

import { createORPCClient } from "@orpc/client";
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
