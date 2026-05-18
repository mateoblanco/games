import { auth } from "@clerk/nextjs/server";
import {
  getDailyGameByKey,
  hasUserPlayedDailyGameReadOnly,
  upsertUserFromClerk,
} from "@/server/persistence";
import { RateLimitExceededDomainError } from "@/server/domain/errors";
import {
  buildGuestDailyPlayKey,
  readGuestDailyPlaysFromRequest,
  readGuestIdFromRequest,
} from "@/server/auth/guest";
import { getGuestThemedTrialSnapshot } from "@/server/auth/guestThemedTrial";
import {
  buildApiRequestProtectionContext,
  createRateLimitApiResponse,
  enforceApiRequestRateLimit,
  finalizeApiProtectionResponse,
} from "@/server/security/api-protection";

const FALLBACK_LOCALE = "en";

const toUtcDateOnly = (value: Date): Date => {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
};

const toDateKey = (value: Date): string => value.toISOString().slice(0, 10);

const parseDateKey = (value: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() !== month - 1
    || parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return parsed;
};

const resolveDateKeys = (request: Request): string[] => {
  const searchParams = new URL(request.url).searchParams;
  const rawDates = searchParams.get("dates");
  if (!rawDates) {
    return [toDateKey(toUtcDateOnly(new Date()))];
  }

  const unique = new Set<string>();
  for (const part of rawDates.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const parsed = parseDateKey(trimmed);
    if (!parsed) continue;
    unique.add(toDateKey(parsed));
  }

  if (!unique.size) {
    return [toDateKey(toUtcDateOnly(new Date()))];
  }

  return Array.from(unique);
};

const resolveLocale = (request: Request): string => {
  const value = new URL(request.url).searchParams.get("locale")?.trim();
  return value && value.length > 0 ? value : FALLBACK_LOCALE;
};

export async function GET(request: Request) {
  const { userId } = await auth();
  const requestProtection = buildApiRequestProtectionContext(request, { userId });
  const actorId = userId ?? readGuestIdFromRequest(request);

  try {
    await enforceApiRequestRateLimit({
      endpoint: requestProtection.endpoint,
      pathname: new URL(request.url).pathname,
      userId: requestProtection.userId,
      actorId,
      ip: requestProtection.ip,
    });
  } catch (error) {
    if (error instanceof RateLimitExceededDomainError) {
      return finalizeApiProtectionResponse({
        request,
        response: createRateLimitApiResponse(requestProtection.endpoint),
        endpoint: requestProtection.endpoint,
        userId: requestProtection.userId,
        actorId,
        ip: requestProtection.ip,
      });
    }

    throw error;
  }

  const locale = resolveLocale(request);
  const todayUtcDate = toUtcDateOnly(new Date());
  const todayDateKey = toDateKey(todayUtcDate);
  const requestedDateKeys = resolveDateKeys(request);
  const [triviaGamesByDate, miniGamesByDate, crosswordGamesByDate] = await Promise.all([
    Promise.all(
      requestedDateKeys.map((dateKey) =>
        getDailyGameByKey({
          gameType: "TRIVIA",
          locale,
          dailyDate: parseDateKey(dateKey) ?? todayUtcDate,
        })
      )
    ),
    Promise.all(
      requestedDateKeys.map((dateKey) =>
        getDailyGameByKey({
          gameType: "MINI_CROSSWORD",
          locale,
          dailyDate: parseDateKey(dateKey) ?? todayUtcDate,
        })
      )
    ),
    Promise.all(
      requestedDateKeys.map((dateKey) =>
        getDailyGameByKey({
          gameType: "CROSSWORD",
          locale,
          dailyDate: parseDateKey(dateKey) ?? todayUtcDate,
        })
      )
    ),
  ]);
  const triviaAvailableByDate = Object.fromEntries(
    requestedDateKeys.map((dateKey, index) => [dateKey, Boolean(triviaGamesByDate[index])])
  );
  const miniAvailableByDate = Object.fromEntries(
    requestedDateKeys.map((dateKey, index) => [dateKey, Boolean(miniGamesByDate[index])])
  );
  const crosswordAvailableByDate = Object.fromEntries(
    requestedDateKeys.map((dateKey, index) => [dateKey, Boolean(crosswordGamesByDate[index])])
  );

  if (!userId) {
    const guestDailyPlays = readGuestDailyPlaysFromRequest(request);
    const guestThemedTrial = await getGuestThemedTrialSnapshot(actorId);
    const triviaPlayedByDate = Object.fromEntries(
      requestedDateKeys.map((dateKey) => [
        dateKey,
        guestDailyPlays.has(
          buildGuestDailyPlayKey({
            gameType: "TRIVIA",
            locale,
            dateKey,
          })
        ),
      ])
    );
    const miniPlayedByDate = Object.fromEntries(
      requestedDateKeys.map((dateKey) => [
        dateKey,
        guestDailyPlays.has(
          buildGuestDailyPlayKey({
            gameType: "MINI_CROSSWORD",
            locale,
            dateKey,
          })
        ),
      ])
    );
    const crosswordPlayedByDate = Object.fromEntries(
      requestedDateKeys.map((dateKey) => [
        dateKey,
        guestDailyPlays.has(
          buildGuestDailyPlayKey({
            gameType: "CROSSWORD",
            locale,
            dateKey,
          })
        ),
      ])
    );

    return finalizeApiProtectionResponse({
      request,
      response: Response.json({
        dailyStatus: {
          locale,
          dailyDate: todayDateKey,
          triviaPlayed: triviaPlayedByDate[todayDateKey] ?? false,
          triviaPlayedByDate,
          triviaAvailable: triviaAvailableByDate[todayDateKey] ?? false,
          triviaAvailableByDate,
          crosswordPlayed: crosswordPlayedByDate[todayDateKey] ?? false,
          crosswordAvailable: crosswordAvailableByDate[todayDateKey] ?? false,
          crosswordAvailableByDate,
          miniPlayed: miniPlayedByDate[todayDateKey] ?? false,
          miniAvailable: miniAvailableByDate[todayDateKey] ?? false,
          miniPlayedByDate,
          miniAvailableByDate,
          crosswordPlayedByDate,
          guestThemedTrial,
        },
      }),
      endpoint: requestProtection.endpoint,
      userId: requestProtection.userId,
      actorId,
      ip: requestProtection.ip,
    });
  }

  const persistentUser = await upsertUserFromClerk({
    clerkUserId: userId,
    preferredLocale: locale,
  });

  const [triviaPlayedByDateArray, miniPlayedByDateArray, crosswordPlayedByDateArray] = await Promise.all([
    Promise.all(
      triviaGamesByDate.map((dailyGame) =>
        dailyGame
          ? hasUserPlayedDailyGameReadOnly({ userId: persistentUser.id, dailyGameId: dailyGame.id })
          : Promise.resolve(false)
      )
    ),
    Promise.all(
      miniGamesByDate.map((dailyGame) =>
        dailyGame
          ? hasUserPlayedDailyGameReadOnly({ userId: persistentUser.id, dailyGameId: dailyGame.id })
          : Promise.resolve(false)
      )
    ),
    Promise.all(
      crosswordGamesByDate.map((dailyGame) =>
        dailyGame
          ? hasUserPlayedDailyGameReadOnly({ userId: persistentUser.id, dailyGameId: dailyGame.id })
          : Promise.resolve(false)
      )
    ),
  ]);

  const triviaPlayedByDate = Object.fromEntries(
    requestedDateKeys.map((dateKey, index) => [dateKey, triviaPlayedByDateArray[index] ?? false])
  );
  const triviaPlayed = triviaPlayedByDate[todayDateKey] ?? false;

  const miniPlayedByDate = Object.fromEntries(
    requestedDateKeys.map((dateKey, index) => [dateKey, miniPlayedByDateArray[index] ?? false])
  );
  const miniPlayed = miniPlayedByDate[todayDateKey] ?? false;

  const crosswordPlayedByDate = Object.fromEntries(
    requestedDateKeys.map((dateKey, index) => [dateKey, crosswordPlayedByDateArray[index] ?? false])
  );
  const crosswordPlayedToday = crosswordPlayedByDate[todayDateKey] ?? false;

  return finalizeApiProtectionResponse({
    request,
    response: Response.json({
      dailyStatus: {
        locale,
        dailyDate: todayDateKey,
        triviaPlayed,
        triviaPlayedByDate,
        triviaAvailable: triviaAvailableByDate[todayDateKey] ?? false,
        triviaAvailableByDate,
        crosswordPlayed: crosswordPlayedToday,
        crosswordAvailable: crosswordAvailableByDate[todayDateKey] ?? false,
        crosswordAvailableByDate,
        miniPlayed,
        miniAvailable: miniAvailableByDate[todayDateKey] ?? false,
        miniPlayedByDate,
        miniAvailableByDate,
        crosswordPlayedByDate,
      },
    }),
    endpoint: requestProtection.endpoint,
    userId: requestProtection.userId,
    actorId,
    ip: requestProtection.ip,
  });
}
