import { auth, currentUser } from "@clerk/nextjs/server";
import { getOrCreateUserStats, upsertUserFromClerk } from "@/server/persistence";
import { createApiErrorResponse } from "@/server/api-errors";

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

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return createApiErrorResponse("AUTH_REQUIRED", 401, "You must be logged in to perform this action");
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

  const stats = await getOrCreateUserStats(user.id);

  return Response.json({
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
  });
}
