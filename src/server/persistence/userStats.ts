import "server-only";

import { GameMode, GameType, type Prisma } from "@prisma/client";

export const DAY_MS = 24 * 60 * 60 * 1000;
const MEDALS = new Set(["star", "gold", "silver", "bronze"] as const);

type MedalName = "star" | "gold" | "silver" | "bronze";

export type SessionForStats = {
  gameType: GameType;
  mode: GameMode;
  scoreJson: Prisma.JsonValue;
  dailyGame: {
    dailyDate: Date;
  } | null;
};

export type ComputedUserStats = {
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

export const toUtcDayKey = (value: Date): string => value.toISOString().slice(0, 10);

export const dayKeyToMs = (dayKey: string): number => Date.parse(`${dayKey}T00:00:00.000Z`);

export const getMedalFromScoreJson = (scoreJson: Prisma.JsonValue): MedalName | null => {
  if (!scoreJson || typeof scoreJson !== "object" || Array.isArray(scoreJson)) {
    return null;
  }

  const medal = (scoreJson as Prisma.JsonObject).medal;
  if (typeof medal !== "string") {
    return null;
  }

  return MEDALS.has(medal as MedalName) ? (medal as MedalName) : null;
};

export const getBestStreak = (sortedDayKeys: string[]): number => {
  if (sortedDayKeys.length === 0) {
    return 0;
  }

  let best = 1;
  let run = 1;

  for (let i = 1; i < sortedDayKeys.length; i += 1) {
    const previousMs = dayKeyToMs(sortedDayKeys[i - 1]);
    const currentMs = dayKeyToMs(sortedDayKeys[i]);
    if ((currentMs - previousMs) / DAY_MS === 1) {
      run += 1;
      best = Math.max(best, run);
      continue;
    }

    run = 1;
  }

  return best;
};

export const getCurrentStreak = (sortedDayKeys: string[], now = new Date()): number => {
  if (sortedDayKeys.length === 0) {
    return 0;
  }

  const latestKey = sortedDayKeys[sortedDayKeys.length - 1];
  const latestMs = dayKeyToMs(latestKey);
  const todayMs = dayKeyToMs(toUtcDayKey(now));

  if (latestMs > todayMs) {
    return 0;
  }

  const gapToToday = (todayMs - latestMs) / DAY_MS;
  if (gapToToday > 1) {
    return 0;
  }

  let streak = 1;
  for (let i = sortedDayKeys.length - 1; i > 0; i -= 1) {
    const currentMs = dayKeyToMs(sortedDayKeys[i]);
    const previousMs = dayKeyToMs(sortedDayKeys[i - 1]);
    if ((currentMs - previousMs) / DAY_MS !== 1) {
      break;
    }
    streak += 1;
  }

  return streak;
};

export const computeUserStatsFromSessions = (
  sessions: SessionForStats[],
  now = new Date()
): ComputedUserStats => {
  let medalStar = 0;
  let medalGold = 0;
  let medalSilver = 0;
  let medalBronze = 0;
  let crosswordDailyCount = 0;
  let miniCrosswordDailyCount = 0;
  let crosswordThemedCount = 0;
  let triviaDailyCount = 0;
  let triviaThemedCount = 0;
  const dailyKeys = new Set<string>();

  for (const session of sessions) {
    if (session.gameType === GameType.CROSSWORD) {
      if (session.mode === GameMode.DAILY) {
        crosswordDailyCount += 1;
      } else if (session.mode === GameMode.THEMED) {
        crosswordThemedCount += 1;
      }
    } else if (session.gameType === GameType.MINI_CROSSWORD) {
      if (session.mode === GameMode.DAILY) {
        miniCrosswordDailyCount += 1;
      }
    } else {
      if (session.mode === GameMode.DAILY) {
        triviaDailyCount += 1;
      } else if (session.mode === GameMode.THEMED) {
        triviaThemedCount += 1;
      }
    }

    const medal = getMedalFromScoreJson(session.scoreJson);
    if (medal === "star") medalStar += 1;
    if (medal === "gold") medalGold += 1;
    if (medal === "silver") medalSilver += 1;
    if (medal === "bronze") medalBronze += 1;

    if (session.mode === GameMode.DAILY && session.dailyGame?.dailyDate) {
      dailyKeys.add(toUtcDayKey(session.dailyGame.dailyDate));
    }
  }

  const sortedDayKeys = Array.from(dailyKeys).sort((a, b) => a.localeCompare(b));
  const streakBest = getBestStreak(sortedDayKeys);
  const streakCurrent = getCurrentStreak(sortedDayKeys, now);

  return {
    streakCurrent,
    streakBest,
    medalStar,
    medalGold,
    medalSilver,
    medalBronze,
    crosswordDailyCount,
    miniCrosswordDailyCount,
    crosswordThemedCount,
    triviaDailyCount,
    triviaThemedCount,
  };
};

export const isSessionExpired = (params: {
  status: "ACTIVE" | "FINISHED" | "GAVE_UP";
  expiresAt: Date;
  now?: Date;
}): boolean => {
  if (params.status !== "ACTIVE") {
    return false;
  }

  const now = params.now ?? new Date();
  return params.expiresAt.getTime() <= now.getTime();
};
