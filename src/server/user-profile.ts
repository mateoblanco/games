import "server-only";

import { currentUser } from "@clerk/nextjs/server";
import { getUserPlanTier } from "@/config/plans";
import type { UserProfileSnapshot } from "@/lib/user-profile";
import { getOptionalClerkUserId } from "@/server/auth/clerk";
import { getThemedGenerationQuotaByGame } from "@/server/logic/common/planQuota";
import { getOrCreateUserStats, upsertUserFromClerk } from "@/server/persistence";

const buildFullName = (params: {
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  email?: string | null;
}) => {
  return (
    params.fullName?.trim() ||
    [params.firstName, params.lastName].filter(Boolean).join(" ").trim() ||
    params.email ||
    ""
  );
};

export const getCurrentUserProfileSnapshot = async (): Promise<{
  clerkUserId: string;
  profile: UserProfileSnapshot;
} | null> => {
  const userId = await getOptionalClerkUserId();
  if (!userId) {
    return null;
  }

  const clerkUser = await currentUser();
  const email = clerkUser?.primaryEmailAddress?.emailAddress ?? null;
  const name = buildFullName({
    firstName: clerkUser?.firstName,
    lastName: clerkUser?.lastName,
    fullName: clerkUser?.fullName,
    email,
  });

  const user = await upsertUserFromClerk({
    clerkUserId: userId,
    email,
    name,
  });

  const planTier = getUserPlanTier(user);
  const [stats, themedGenerationLimits] = await Promise.all([
    getOrCreateUserStats(user.id),
    getThemedGenerationQuotaByGame({
      userId: user.id,
      planTier,
    }),
  ]);

  return {
    clerkUserId: userId,
    profile: {
      isAdmin: user.isAdmin,
      planTier,
      themedGenerationLimits,
      stats: {
        streakCurrent: stats.streakCurrent,
        streakBest: stats.streakBest,
        medalStar: stats.medalStar,
        medalGold: stats.medalGold,
        medalSilver: stats.medalSilver,
        medalBronze: stats.medalBronze,
        crosswordDailyCount: stats.crosswordDailyCount,
        miniCrosswordDailyCount: stats.miniCrosswordDailyCount,
        crosswordThemedCount: stats.crosswordThemedCount,
        triviaDailyCount: stats.triviaDailyCount,
        triviaThemedCount: stats.triviaThemedCount,
      },
    },
  };
};
