import { auth } from "@clerk/nextjs/server";
import {
  getDailyGameByKey,
  hasUserPlayedDailyGameReadOnly,
  upsertUserFromClerk,
} from "@/server/persistence";

const FALLBACK_LOCALE = "en";

const toUtcDateOnly = (value: Date): Date => {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
};

const resolveLocale = (request: Request): string => {
  const value = new URL(request.url).searchParams.get("locale")?.trim();
  return value && value.length > 0 ? value : FALLBACK_LOCALE;
};

export async function GET(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ message: "UNAUTHORIZED" }, { status: 401 });
  }

  const locale = resolveLocale(request);
  const persistentUser = await upsertUserFromClerk({
    clerkUserId: userId,
    preferredLocale: locale,
  });
  const dailyDate = toUtcDateOnly(new Date());

  const [dailyTrivia, dailyCrossword, dailyMiniCrossword] = await Promise.all([
    getDailyGameByKey({ gameType: "TRIVIA", locale, dailyDate }),
    getDailyGameByKey({ gameType: "CROSSWORD", locale, dailyDate }),
    getDailyGameByKey({ gameType: "MINI_CROSSWORD", locale, dailyDate }),
  ]);

  const [triviaPlayed, crosswordPlayed, miniPlayed] = await Promise.all([
    dailyTrivia
      ? hasUserPlayedDailyGameReadOnly({ userId: persistentUser.id, dailyGameId: dailyTrivia.id })
      : Promise.resolve(false),
    dailyCrossword
      ? hasUserPlayedDailyGameReadOnly({ userId: persistentUser.id, dailyGameId: dailyCrossword.id })
      : Promise.resolve(false),
    dailyMiniCrossword
      ? hasUserPlayedDailyGameReadOnly({ userId: persistentUser.id, dailyGameId: dailyMiniCrossword.id })
      : Promise.resolve(false),
  ]);

  return Response.json({
    dailyStatus: {
      locale,
      dailyDate: dailyDate.toISOString().slice(0, 10),
      triviaPlayed,
      crosswordPlayed,
      miniPlayed,
    },
  });
}
