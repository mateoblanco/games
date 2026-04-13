import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";
import { CrosswordLogic } from "@/server/logic/crossword/crosswordLogic";
import { TriviaLogic } from "@/server/logic/trivia/triviaLogic";

export const runtime = "nodejs";
export const maxDuration = 300;

type CronGenerationStatus = "created" | "already_exists" | "failed";
type CronGenerationItemResult = {
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  locale: "en" | "es";
  status: CronGenerationStatus;
  error?: string;
};

const DAILY_LOCALES: Array<"en" | "es"> = ["en", "es"];

const getTomorrowUtcDate = (): Date => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
};

const toDateKey = (value: Date): string => value.toISOString().slice(0, 10);

const isAuthorizedCronRequest = (request: Request): boolean => {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    throw new Error("Missing CRON_SECRET environment variable");
  }

  return request.headers.get("authorization") === `Bearer ${cronSecret}`;
};

const toErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Unknown error";
};

export async function GET(request: Request) {
  try {
    if (!isAuthorizedCronRequest(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  } catch (error) {
    Sentry.captureException(error);
    return NextResponse.json(
      { error: toErrorMessage(error) },
      { status: 500 }
    );
  }

  const targetDate = getTomorrowUtcDate();
  const dailyDate = toDateKey(targetDate);
  const results: CronGenerationItemResult[] = [];

  for (const locale of DAILY_LOCALES) {
    try {
      const result = await TriviaLogic.ensureDailyTriviaGame({
        locale,
        dailyDate,
        allowGenerateIfMissing: true,
      });

      results.push({
        gameType: "TRIVIA",
        locale,
        status: result.created ? "created" : "already_exists",
      });
    } catch (error) {
      Sentry.captureException(error);
      results.push({
        gameType: "TRIVIA",
        locale,
        status: "failed",
        error: toErrorMessage(error),
      });
    }

    try {
      const result = await CrosswordLogic.ensureDailyCrosswordGame({
        gameType: "CROSSWORD",
        variant: "classic",
        source: "daily_crossword",
        locale,
        isMobile: false,
        dailyDate,
        allowGenerateIfMissing: true,
      });

      results.push({
        gameType: "CROSSWORD",
        locale,
        status: result.created ? "created" : "already_exists",
      });
    } catch (error) {
      Sentry.captureException(error);
      results.push({
        gameType: "CROSSWORD",
        locale,
        status: "failed",
        error: toErrorMessage(error),
      });
    }

    try {
      const result = await CrosswordLogic.ensureDailyCrosswordGame({
        gameType: "MINI_CROSSWORD",
        variant: "mini",
        source: "daily_mini_crossword",
        locale,
        isMobile: false,
        dailyDate,
        allowGenerateIfMissing: true,
      });

      results.push({
        gameType: "MINI_CROSSWORD",
        locale,
        status: result.created ? "created" : "already_exists",
      });
    } catch (error) {
      Sentry.captureException(error);
      results.push({
        gameType: "MINI_CROSSWORD",
        locale,
        status: "failed",
        error: toErrorMessage(error),
      });
    }
  }

  const failedCount = results.filter((result) => result.status === "failed").length;
  const createdCount = results.filter((result) => result.status === "created").length;
  const alreadyExistsCount = results.filter((result) => result.status === "already_exists").length;

  return NextResponse.json(
    {
      ok: failedCount === 0,
      targetDailyDate: dailyDate,
      counts: {
        created: createdCount,
        alreadyExists: alreadyExistsCount,
        failed: failedCount,
      },
      results,
    },
    { status: failedCount === 0 ? 200 : 500 }
  );
}
