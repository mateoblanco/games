const nodeEnv = process.env.NODE_ENV ?? "development";

export const EnvHelper = {
  public: {
    appUrl: process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, ""),
    formspreeProjectId: process.env.NEXT_PUBLIC_FORMSPREE_PROJECT_ID ?? "",
    mixpanelToken: process.env.NEXT_PUBLIC_MIXPANEL_TOKEN ?? "",
    enableStarterPublishing:
      process.env.NEXT_PUBLIC_ENABLE_STARTER_PUBLISHING === "true"
      || process.env.ENABLE_STARTER_PUBLISHING === "true",
  },
  runtime: {
    nodeEnv,
    isProduction: nodeEnv === "production",
    isCi: Boolean(process.env.CI),
    nextRuntime: process.env.NEXT_RUNTIME,
    
  },
  flags: {
    trustProxyHeaders: process.env.TRUST_PROXY_HEADERS === "true",
    disableApiRateLimit: process.env.DISABLE_API_RATE_LIMIT === "true",
    disableGameRateLimit: process.env.DISABLE_GAME_RATE_LIMIT === "true",
    disableDailyGenerationGate: process.env.DISABLE_DAILY_GENERATION_GATE === "true",
    disableThemedDailyLimits: process.env.DISABLE_THEMED_DAILY_LIMITS === "true",
    enableStarterPublishing:
      process.env.ENABLE_STARTER_PUBLISHING === "true"
      || process.env.NEXT_PUBLIC_ENABLE_STARTER_PUBLISHING === "true",
  },
  server: {
    databaseUrl: process.env.DATABASE_URL!,
    cronSecret: process.env.CRON_SECRET!,
    guestCookieSigningSecret:
      (process.env.GUEST_COOKIE_SIGNING_SECRET ?? process.env.CLERK_SECRET_KEY)!,
    upstashRedisRestUrl: process.env.UPSTASH_REDIS_REST_URL!,
    upstashRedisRestToken: process.env.UPSTASH_REDIS_REST_TOKEN!,
  },
} as const;
