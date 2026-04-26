import * as Sentry from "@sentry/nextjs";
import { EnvHelper } from "@/utils/EnvHelper";
import { isSentryEnabled } from "@/utils/sentry";

export async function register() {
  if (!isSentryEnabled) {
    return;
  }

  if (EnvHelper.runtime.nextRuntime === "nodejs") {
    await import("../sentry.server.config");
  }

  if (EnvHelper.runtime.nextRuntime === "edge") {
    await import("../sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
