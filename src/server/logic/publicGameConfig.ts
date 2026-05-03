import z from "zod";

const countdownTimerConfigSchema = z.object({
  active: z.boolean(),
  mode: z.literal("countdown"),
  seconds: z.number().int().min(0),
});

const stopwatchTimerConfigSchema = z.object({
  active: z.boolean(),
  mode: z.literal("stopwatch"),
});

const publicPowerUpConfigSchema = z.object({
  type: z.enum(["letter", "word", "bomb", "repeat", "skip"]),
  active: z.boolean(),
  uses: z.number().int().min(0),
});

const checkModeSchema = z.enum(["auto", "manual"]);

export const publicTriviaConfigSchema = z.object({
  timer: countdownTimerConfigSchema,
  powerUps: z.array(publicPowerUpConfigSchema).length(3),
});

export const publicCrosswordConfigSchema = z.object({
  timer: stopwatchTimerConfigSchema,
  powerUps: z.array(publicPowerUpConfigSchema).length(2),
  checkMode: checkModeSchema,
});

export type PublicTriviaConfig = z.infer<typeof publicTriviaConfigSchema>;
export type PublicCrosswordConfig = z.infer<typeof publicCrosswordConfigSchema>;

export const DEFAULT_PUBLIC_CROSSWORD_CONFIG: PublicCrosswordConfig = {
  timer: {
    active: false,
    mode: "stopwatch",
  },
  checkMode: "manual",
  powerUps: [
    {
      type: "letter",
      active: true,
      uses: 5,
    },
    {
      type: "word",
      active: true,
      uses: 3,
    },
  ],
};

export const DEFAULT_PUBLIC_TRIVIA_CONFIG: PublicTriviaConfig = {
  timer: {
    active: false,
    mode: "countdown",
    seconds: 20,
  },
  powerUps: [
    {
      type: "bomb",
      active: true,
      uses: 2,
    },
    {
      type: "repeat",
      active: true,
      uses: 2,
    },
    {
      type: "skip",
      active: true,
      uses: 1,
    },
  ],
};

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;

const asArray = (value: unknown): unknown[] | null => (
  Array.isArray(value) ? value : null
);

export const extractPublicSessionConfigCandidate = (value: unknown): Record<string, unknown> | null => {
  const record = asRecord(value);
  if (!record) {
    return null;
  }

  return asRecord(record.sessionConfig) ?? record;
};

const findPowerUpCandidate = (
  value: unknown,
  type: PublicTriviaConfig["powerUps"][number]["type"] | PublicCrosswordConfig["powerUps"][number]["type"]
) => {
  const powerUps = asArray(extractPublicSessionConfigCandidate(value)?.powerUps);
  if (!powerUps) {
    return null;
  }

  return powerUps
    .map((powerUp) => publicPowerUpConfigSchema.safeParse(powerUp))
    .find((parsed) => parsed.success && parsed.data.type === type)?.data ?? null;
};

const parseCountdownTimer = (value: unknown) => {
  const timer = extractPublicSessionConfigCandidate(value)?.timer;
  const parsed = countdownTimerConfigSchema.safeParse(timer);
  return parsed.success ? parsed.data : null;
};

const parseStopwatchTimer = (value: unknown) => {
  const timer = extractPublicSessionConfigCandidate(value)?.timer;
  const parsed = stopwatchTimerConfigSchema.safeParse(timer);
  return parsed.success ? parsed.data : null;
};

const parseCheckMode = (value: unknown) => {
  const parsed = checkModeSchema.safeParse(extractPublicSessionConfigCandidate(value)?.checkMode);
  return parsed.success ? parsed.data : null;
};

export const serializeTriviaPublicConfig = (params: {
  timer: PublicTriviaConfig["timer"];
  powerUps: {
    bomb: { enabled: boolean; remaining: number };
    repeat: { enabled: boolean; remaining: number };
    skip: { enabled: boolean; remaining: number };
  };
}): PublicTriviaConfig => ({
  timer: params.timer,
  powerUps: [
    {
      type: "bomb",
      active: params.powerUps.bomb.enabled,
      uses: params.powerUps.bomb.remaining,
    },
    {
      type: "repeat",
      active: params.powerUps.repeat.enabled,
      uses: params.powerUps.repeat.remaining,
    },
    {
      type: "skip",
      active: params.powerUps.skip.enabled,
      uses: params.powerUps.skip.remaining,
    },
  ],
});

export const serializeCrosswordPublicConfig = (params: {
  timer: PublicCrosswordConfig["timer"];
  checkMode: PublicCrosswordConfig["checkMode"];
  powerUps: {
    letter: { enabled: boolean; remaining: number };
    word: { enabled: boolean; remaining: number };
  };
}): PublicCrosswordConfig => ({
  timer: params.timer,
  checkMode: params.checkMode,
  powerUps: [
    {
      type: "letter",
      active: params.powerUps.letter.enabled,
      uses: params.powerUps.letter.remaining,
    },
    {
      type: "word",
      active: params.powerUps.word.enabled,
      uses: params.powerUps.word.remaining,
    },
  ],
});

export const parseTriviaPublicConfig = (params: {
  primaryValue: unknown;
  fallbackValue?: unknown;
}): PublicTriviaConfig => ({
  timer:
    parseCountdownTimer(params.primaryValue)
    ?? parseCountdownTimer(params.fallbackValue)
    ?? DEFAULT_PUBLIC_TRIVIA_CONFIG.timer,
  powerUps: [
    findPowerUpCandidate(params.primaryValue, "bomb")
    ?? findPowerUpCandidate(params.fallbackValue, "bomb")
    ?? DEFAULT_PUBLIC_TRIVIA_CONFIG.powerUps[0],
    findPowerUpCandidate(params.primaryValue, "repeat")
    ?? findPowerUpCandidate(params.fallbackValue, "repeat")
    ?? DEFAULT_PUBLIC_TRIVIA_CONFIG.powerUps[1],
    findPowerUpCandidate(params.primaryValue, "skip")
    ?? findPowerUpCandidate(params.fallbackValue, "skip")
    ?? DEFAULT_PUBLIC_TRIVIA_CONFIG.powerUps[2],
  ],
});

export const parseCrosswordPublicConfig = (params: {
  primaryValue: unknown;
  fallbackValue?: unknown;
}): PublicCrosswordConfig => ({
  timer:
    parseStopwatchTimer(params.primaryValue)
    ?? parseStopwatchTimer(params.fallbackValue)
    ?? DEFAULT_PUBLIC_CROSSWORD_CONFIG.timer,
  checkMode:
    parseCheckMode(params.primaryValue)
    ?? parseCheckMode(params.fallbackValue)
    ?? DEFAULT_PUBLIC_CROSSWORD_CONFIG.checkMode,
  powerUps: [
    findPowerUpCandidate(params.primaryValue, "letter")
    ?? findPowerUpCandidate(params.fallbackValue, "letter")
    ?? DEFAULT_PUBLIC_CROSSWORD_CONFIG.powerUps[0],
    findPowerUpCandidate(params.primaryValue, "word")
    ?? findPowerUpCandidate(params.fallbackValue, "word")
    ?? DEFAULT_PUBLIC_CROSSWORD_CONFIG.powerUps[1],
  ],
});
