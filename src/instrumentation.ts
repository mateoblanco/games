import * as Sentry from "@sentry/nextjs";
import { EnvHelper } from "@/utils/EnvHelper";

export async function register() {
  if (EnvHelper.runtime.nextRuntime === "nodejs") {
    await import("../sentry.server.config");
  }

  if (EnvHelper.runtime.nextRuntime === "edge") {
    await import("../sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
