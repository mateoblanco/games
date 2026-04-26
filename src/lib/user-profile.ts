import type { PlanTier, ThemedGenerationQuotaStatus } from "@/config/plans";

export type UserProfileStats = {
  streakCurrent: number;
  streakBest: number;
  medalStar: number;
  medalGold: number;
  medalSilver: number;
  medalBronze: number;
  crosswordDailyCount: number;
  miniCrosswordDailyCount: number;
  crosswordThemedCount: number;
  triviaDailyCount: number;
  triviaThemedCount: number;
};

export type UserProfileSnapshot = {
  isAdmin: boolean;
  planTier: PlanTier;
  themedGenerationLimits: {
    crossword: ThemedGenerationQuotaStatus;
    trivia: ThemedGenerationQuotaStatus;
  };
  stats: UserProfileStats;
};
