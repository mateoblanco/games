export type PlanTier = "FREE" | "PRO";
export type ThemedQuotaGameKey = "crossword" | "trivia";
export type ThemedQuotaGameType = "CROSSWORD" | "TRIVIA";
export type DailyQuotaLimit = number | null;

export type ThemedGenerationQuotaStatus = {
  used: number;
  limit: DailyQuotaLimit;
  remaining: number | null;
};

type PlanConfig = {
  themedDailyGenerationLimits: Record<ThemedQuotaGameKey, DailyQuotaLimit>;
};

export const plansConfig = {
  FREE: {
    themedDailyGenerationLimits: {
      crossword: 1,
      trivia: 1,
    },
  },
  PRO: {
    themedDailyGenerationLimits: {
      crossword: null,
      trivia: null,
    },
  },
} satisfies Record<PlanTier, PlanConfig>;

export const getUserPlanTier = (user?: { planTier?: string | null } | null): PlanTier => {
  return user?.planTier === "PRO" ? "PRO" : "FREE";
};

export const getThemedDailyLimit = (
  planTier: PlanTier,
  gameKey: ThemedQuotaGameKey
): DailyQuotaLimit => {
  return plansConfig[planTier].themedDailyGenerationLimits[gameKey];
};

export const isUnlimitedLimit = (limit: DailyQuotaLimit): limit is null => limit === null;

export const buildThemedGenerationQuotaStatus = (params: {
  used: number;
  limit: DailyQuotaLimit;
}): ThemedGenerationQuotaStatus => {
  return {
    used: params.used,
    limit: params.limit,
    remaining: isUnlimitedLimit(params.limit)
      ? null
      : Math.max(params.limit - params.used, 0),
  };
};

export const planGameTypeToQuotaKey = (
  gameType: ThemedQuotaGameType
): ThemedQuotaGameKey => {
  switch (gameType) {
    case "CROSSWORD":
      return "crossword";
    case "TRIVIA":
      return "trivia";
    default:
      throw new Error(`Unsupported plan game type: ${gameType}`);
  }
};
