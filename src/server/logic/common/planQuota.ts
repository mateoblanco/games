import {
  buildThemedGenerationQuotaStatus,
  getThemedDailyLimit,
  getUserPlanTier,
  planGameTypeToQuotaKey,
  type PlanTier,
  type ThemedGenerationQuotaStatus,
  type ThemedQuotaGameType,
} from "@/config/plans";
import { PlanLimitReachedDomainError } from "@/server/domain/errors";
import * as SharedGameRepository from "@/server/dataRepository/shared/gameRepository";
import { EnvHelper } from "@/utils/EnvHelper";

const DAY_MS = 24 * 60 * 60 * 1000;
const areThemedDailyLimitsDisabled = (): boolean =>
  !EnvHelper.runtime.isProduction
  && EnvHelper.flags.disableThemedDailyLimits;

const getUtcDayWindow = (now = new Date()) => {
  const dayStart = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  ));

  return {
    startedAtGte: dayStart,
    startedAtLt: new Date(dayStart.getTime() + DAY_MS),
  };
};

const getUsage = async (params: {
  userId: string;
  planTier: PlanTier;
  gameType: ThemedQuotaGameType;
  now?: Date;
}): Promise<ThemedGenerationQuotaStatus> => {
  if (areThemedDailyLimitsDisabled()) {
    return buildThemedGenerationQuotaStatus({
      used: 0,
      limit: null,
    });
  }

  const limit = getThemedDailyLimit(params.planTier, planGameTypeToQuotaKey(params.gameType));
  const { startedAtGte, startedAtLt } = getUtcDayWindow(params.now);
  const used = await SharedGameRepository.countCreatedThemedSessionsInRange({
    userId: params.userId,
    gameType: params.gameType,
    startedAtGte,
    startedAtLt,
  });

  return buildThemedGenerationQuotaStatus({
    used,
    limit,
  });
};

export const getThemedGenerationQuotaByGame = async (params: {
  userId: string;
  planTier: PlanTier;
  now?: Date;
}) => {
  const [crossword, trivia] = await Promise.all([
    getUsage({
      userId: params.userId,
      planTier: params.planTier,
      gameType: "CROSSWORD",
      now: params.now,
    }),
    getUsage({
      userId: params.userId,
      planTier: params.planTier,
      gameType: "TRIVIA",
      now: params.now,
    }),
  ]);

  return {
    crossword,
    trivia,
  };
};

export const assertThemedGenerationQuota = async (params: {
  userId: string;
  planTier?: string | null;
  gameType: ThemedQuotaGameType;
  now?: Date;
}) => {
  const quota = await getUsage({
    userId: params.userId,
    planTier: getUserPlanTier({ planTier: params.planTier }),
    gameType: params.gameType,
    now: params.now,
  });

  if (quota.remaining !== null && quota.remaining <= 0) {
    throw new PlanLimitReachedDomainError();
  }

  return quota;
};
