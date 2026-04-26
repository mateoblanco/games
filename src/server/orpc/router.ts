import { CrosswordLogic } from '@/server/logic/crossword/crosswordLogic';
import { TriviaLogic } from '@/server/logic/trivia/triviaLogic';
import { SharedGameRepository } from '@/server/dataRepository';
import {
  assertActor,
  assertAdmin,
  assertGameModeAccess,
  os,
  withDomainErrorMapping,
  getRateLimitIdentifier,
} from './helpers';

export const apiRouter = {
  starterGames: os.starterGames.handler(async ({ input }) => {
    return withDomainErrorMapping(async () => ({
      games: await SharedGameRepository.findStarterGames({
        gameType: input.gameType,
        locale: input.locale,
      }),
    }));
  }),
  starterTrivia: os.starterTrivia.handler(async ({ input, context }) => {
    const userId = assertGameModeAccess(context, "TRIVIA", "starter");

    return withDomainErrorMapping(() =>
      TriviaLogic.getStarterTrivia({
        userId,
        slug: input.slug,
        locale: input.locale,
        powerUps: input.powerUps,
      })
    );
  }),
  starterCrossword: os.starterCrossword.handler(async ({ input, context }) => {
    const userId = assertGameModeAccess(context, "CROSSWORD", "starter");

    return withDomainErrorMapping(() =>
      CrosswordLogic.getStarterCrossword({
        userId,
        slug: input.slug,
        locale: input.locale,
        isMobile: input.isMobile,
        powerUps: input.powerUps,
      })
    );
  }),
  publishStarterFromSession: os.publishStarterFromSession.handler(async ({ input, context }) => {
    const userId = await assertAdmin(context);

    return withDomainErrorMapping(async () => {
      if (input.gameType === "TRIVIA") {
        return await TriviaLogic.publishStarterTriviaFromSession({
          userId,
          sessionId: input.sessionId,
          slug: input.slug,
          title: input.title,
          topic: input.topic,
          difficulty: input.difficulty,
          sortOrder: input.sortOrder,
          isPublished: input.isPublished,
        });
      }

      return await CrosswordLogic.publishStarterCrosswordFromSession({
        userId,
        sessionId: input.sessionId,
        slug: input.slug,
        title: input.title,
        topic: input.topic,
        difficulty: input.difficulty,
        sortOrder: input.sortOrder,
        isPublished: input.isPublished,
      });
    });
  }),
  dailyTrivia: os.dailyTrivia.handler(async ({ input, context }) => {
    const actorId = assertGameModeAccess(context, "TRIVIA", "daily");

    return withDomainErrorMapping(() =>
      TriviaLogic.getDailyTrivia({
        userId: actorId,
        locale: input.locale,
        powerUps: input.powerUps,
        dailyDate: input.dailyDate,
      })
    );
  }),
  themedTrivia: os.themedTrivia.handler(async ({ input, context }) => {
    const userId = assertGameModeAccess(context, "TRIVIA", "themed");

    return withDomainErrorMapping(() =>
      TriviaLogic.getThemedTrivia({
        userId,
        topic: input.topic,
        difficulty: input.difficulty,
        locale: input.locale,
        powerUps: input.powerUps,
      })
    );
  }),
  triviaSubmitAnswer: os.triviaSubmitAnswer.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      TriviaLogic.submitAnswer({
        userId,
        rateLimitIdentifier: getRateLimitIdentifier(context),
        sessionId: input.sessionId,
        questionId: input.questionId,
        answerId: input.answerId,
      })
    );
  }),
  triviaApplyPowerup: os.triviaApplyPowerup.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      TriviaLogic.applyPowerup({
        userId,
        rateLimitIdentifier: getRateLimitIdentifier(context),
        sessionId: input.sessionId,
        questionId: input.questionId,
        powerUp: input.powerUp,
      })
    );
  }),
  triviaTimeoutQuestion: os.triviaTimeoutQuestion.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      TriviaLogic.timeoutQuestion({
        userId,
        rateLimitIdentifier: getRateLimitIdentifier(context),
        sessionId: input.sessionId,
        questionId: input.questionId,
      })
    );
  }),
  triviaGiveUp: os.triviaGiveUp.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      TriviaLogic.giveUp({
        userId,
        rateLimitIdentifier: getRateLimitIdentifier(context),
        sessionId: input.sessionId,
        events: input.events,
      })
    );
  }),
  triviaFinalize: os.triviaFinalize.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      TriviaLogic.finalize({
        userId,
        sessionId: input.sessionId,
        events: input.events,
      })
    );
  }),
  triviaSessionState: os.triviaSessionState.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      TriviaLogic.getSessionState({
        userId,
        sessionId: input.sessionId,
      })
    );
  }),
  dailyCrossword: os.dailyCrossword.handler(async ({ input, context }) => {
    const userId = assertGameModeAccess(context, "CROSSWORD", "daily");

    return withDomainErrorMapping(() =>
      CrosswordLogic.getDailyCrossword({
        userId,
        locale: input.locale,
        isMobile: input.isMobile,
        powerUps: input.powerUps,
        dailyDate: input.dailyDate,
      })
    );
  }),
  dailyMiniCrossword: os.dailyMiniCrossword.handler(async ({ input, context }) => {
    const userId = assertGameModeAccess(context, "MINI_CROSSWORD", "daily");

    return withDomainErrorMapping(() =>
      CrosswordLogic.getDailyMiniCrossword({
        userId,
        locale: input.locale,
        isMobile: input.isMobile,
        powerUps: input.powerUps,
        dailyDate: input.dailyDate,
      })
    );
  }),
  themedCrossword: os.themedCrossword.handler(async ({ input, context }) => {
    const userId = assertGameModeAccess(context, "CROSSWORD", "themed");

    return withDomainErrorMapping(() =>
      CrosswordLogic.getThemedCrossword({
        userId,
        topic: input.topic,
        difficulty: input.difficulty,
        locale: input.locale,
        isMobile: input.isMobile,
        powerUps: input.powerUps,
      })
    );
  }),
  crosswordCheckWord: os.crosswordCheckWord.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      CrosswordLogic.checkWord({
        userId,
        rateLimitIdentifier: getRateLimitIdentifier(context),
        sessionId: input.sessionId,
        word: input.word,
      })
    );
  }),
  crosswordCheckManual: os.crosswordCheckManual.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      CrosswordLogic.checkManual({
        userId,
        rateLimitIdentifier: getRateLimitIdentifier(context),
        sessionId: input.sessionId,
        words: input.words,
      })
    );
  }),
  crosswordPowerupLetter: os.crosswordPowerupLetter.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      CrosswordLogic.powerupLetter({
        userId,
        rateLimitIdentifier: getRateLimitIdentifier(context),
        sessionId: input.sessionId,
        row: input.row,
        col: input.col,
      })
    );
  }),
  crosswordPowerupWord: os.crosswordPowerupWord.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      CrosswordLogic.powerupWord({
        userId,
        rateLimitIdentifier: getRateLimitIdentifier(context),
        sessionId: input.sessionId,
        index: input.index,
        vertical: input.vertical,
      })
    );
  }),
  crosswordFinalize: os.crosswordFinalize.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      CrosswordLogic.finalize({
        userId,
        sessionId: input.sessionId,
        events: input.events,
      })
    );
  }),
  crosswordGiveUp: os.crosswordGiveUp.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      CrosswordLogic.giveUp({
        userId,
        rateLimitIdentifier: getRateLimitIdentifier(context),
        sessionId: input.sessionId,
        events: input.events,
      })
    );
  }),
};
