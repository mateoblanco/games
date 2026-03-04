import { ORPCError, implement } from "@orpc/server";
import { CrosswordLogic } from "@/app/api/_server/logic/crossword/crosswordLogic";
import { TriviaLogic } from "@/app/api/_server/logic/trivia/triviaLogic";
import { TopicsLogic } from "@/app/api/_server/logic/topics/topicLogic";
import { MOCK_USER } from "@/lib/auth/mockUser";
import { apiContract } from "./contract";

type ORPCContext = {
  sessionUserId: string | null;
};

const os = implement(apiContract).$context<ORPCContext>();

const assertAuthenticated = (context: ORPCContext) => {
  if (context.sessionUserId !== MOCK_USER.id) {
    throw new ORPCError("UNAUTHORIZED", {
      data: { message: "You must be logged in to generate games" },
    });
  }
};

export const apiRouter = {
  dailyTrivia: os.dailyTrivia.handler(async ({ input, context }) => {
    assertAuthenticated(context);
    return TriviaLogic.getDailyTrivia(input.locale);
  }),
  themedTrivia: os.themedTrivia.handler(async ({ input, context }) => {
    assertAuthenticated(context);
    return TriviaLogic.getThemedTrivia(input.topic, input.difficulty, input.locale);
  }),
  dailyCrossword: os.dailyCrossword.handler(async ({ input, context }) => {
    assertAuthenticated(context);

    const crossword = await CrosswordLogic.getDailyCrossword(input.locale, input.isMobile);

    return crossword ?? {
      grid: [],
      annotations: [],
      puzzleDensity: 0,
      placementStats: {
        placedCount: 0,
        placedThemeCount: 0,
        placedFillCount: 0,
        themeRatio: 1,
        targetReached: false,
        phaseReached: "core",
        attempts: 0,
        elapsedMs: 0,
        deadlineHit: false,
      },
    };
  }),
  themedCrossword: os.themedCrossword.handler(async ({ input, context }) => {
    assertAuthenticated(context);
    return CrosswordLogic.getThemedCrossword(input.topic, input.difficulty, input.locale, input.isMobile);
  }),
  topics: os.topics.handler(async ({ input }) => {
    return TopicsLogic.getTopics(input.locale);
  }),
};
