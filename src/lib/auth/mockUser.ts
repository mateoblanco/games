import type { PlanTier, ThemedGenerationQuotaStatus } from "@/config/plans";

export type UserStats = {
  country: string;
  countryName: string;
  streak: number;
  ranking: {
    country: number;
    worldwide: number;
  };
  medals: {
    star: number;
    gold: number;
    silver: number;
    bronze: number;
  };
  crosswordStats: {
    daily: number;
    themed: number;
  };
  miniCrosswordStats: {
    daily: number;
  };
  triviaStats: {
    daily: number;
    themed: number;
  };
  planTier: PlanTier | null;
  themedGenerationLimits: {
    crossword: ThemedGenerationQuotaStatus;
    trivia: ThemedGenerationQuotaStatus;
  };
};

export const MOCK_USER_STATS: UserStats = {
  country: "UY",
  countryName: "Uruguay",
  streak: 0,
  ranking: {
    country: 0,
    worldwide: 0,
  },
  medals: {
    star: 0,
    gold: 0,
    silver: 0,
    bronze: 0,
  },
  crosswordStats: {
    daily: 0,
    themed: 0,
  },
  miniCrosswordStats: {
    daily: 0,
  },
  triviaStats: {
    daily: 0,
    themed: 0,
  },
  planTier: null,
  themedGenerationLimits: {
    crossword: {
      used: 0,
      limit: 1,
      remaining: 1,
    },
    trivia: {
      used: 0,
      limit: 1,
      remaining: 1,
    },
  },
};
