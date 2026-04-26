const sentryForcedOn = process.env.NEXT_PUBLIC_ENABLE_SENTRY === "true";

export const isSentryEnabled =
  process.env.NODE_ENV === "production" || sentryForcedOn;
