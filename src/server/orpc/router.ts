import { CrosswordLogic } from '@/server/logic/crossword/crosswordLogic';
import { PublicGamesLogic } from '@/server/logic/publicGames';
import { TriviaLogic } from '@/server/logic/trivia/triviaLogic';
import { SharedGameRepository } from '@/server/dataRepository';
import {
  assertActor,
  assertAuthenticated,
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
  publicGameLinkForSession: os.publicGameLinkForSession.handler(async ({ input, context }) => {
    const clerkUserId = assertAuthenticated(context);

    return withDomainErrorMapping(() =>
      PublicGamesLogic.getPublicGameLinkForSession({
        clerkUserId,
        sessionId: input.sessionId,
        gameType: input.gameType,
      })
    );
  }),
  publishPublicGameForSession: os.publishPublicGameForSession.handler(async ({ input, context }) => {
    const clerkUserId = assertAuthenticated(context);

    return withDomainErrorMapping(() =>
      PublicGamesLogic.publishPublicGameForSession({
        clerkUserId,
        sessionId: input.sessionId,
        gameType: input.gameType,
      })
    );
  }),
  publicGameDetail: os.publicGameDetail.handler(async ({ input, context }) => {
    return withDomainErrorMapping(() =>
      PublicGamesLogic.getDetail({
        publicGameId: input.publicGameId,
        actorId: context.actorId ?? null,
        locale: input.locale,
        gameType: input.gameType,
      })
    );
  }),
  publicGameAttemptStatus: os.publicGameAttemptStatus.handler(async ({ input, context }) => {
    const actorId = assertActor(context);

    return withDomainErrorMapping(async () => {
      const result = await PublicGamesLogic.getAttemptStatus({
        publicGameId: input.publicGameId,
        actorId,
        locale: input.locale,
        gameType: input.gameType,
      });

      return {
        status: result.status,
        runtimeSessionId: result.runtimeSessionId,
      };
    });
  }),
  publicTriviaStart: os.publicTriviaStart.handler(async ({ input, context }) => {
    const actorId = assertActor(context);

    return withDomainErrorMapping(() =>
      PublicGamesLogic.startTrivia({
        publicGameId: input.publicGameId,
        actorId,
        clerkUserId: context.userId ?? null,
        locale: input.locale,
        playerDisplayName: input.playerDisplayName,
      })
    );
  }),
  publicCrosswordStart: os.publicCrosswordStart.handler(async ({ input, context }) => {
    const actorId = assertActor(context);

    return withDomainErrorMapping(() =>
      PublicGamesLogic.startCrossword({
        publicGameId: input.publicGameId,
        actorId,
        clerkUserId: context.userId ?? null,
        locale: input.locale,
        playerDisplayName: input.playerDisplayName,
      })
    );
  }),
  dailyTrivia: os.dailyTrivia.handler(async ({ input, context }) => {
    const actorId = assertGameModeAccess(context, "TRIVIA", "daily");

    return withDomainErrorMapping(() =>
      TriviaLogic.prepareDailyTrivia({
        userId: actorId,
        locale: input.locale,
        dailyDate: input.dailyDate,
      })
    );
  }),
  dailyTriviaStart: os.dailyTriviaStart.handler(async ({ input, context }) => {
    const actorId = assertGameModeAccess(context, "TRIVIA", "daily");

    return withDomainErrorMapping(() =>
      TriviaLogic.startDailyTrivia({
        userId: actorId,
        locale: input.locale,
        dailyDate: input.dailyDate,
        timer: input.timer,
        powerUps: input.powerUps,
      })
    );
  }),
  themedTrivia: os.themedTrivia.handler(async ({ input, context }) => {
    const actorId = assertGameModeAccess(context, "TRIVIA", "themed");

    return withDomainErrorMapping(() =>
      TriviaLogic.prepareThemedTrivia({
        actorId,
        clerkUserId: context.userId ?? null,
        ip: context.ip ?? null,
        topic: input.topic,
        difficulty: input.difficulty,
        locale: input.locale,
      })
    );
  }),
  themedTriviaStart: os.themedTriviaStart.handler(async ({ input, context }) => {
    const actorId = assertGameModeAccess(context, "TRIVIA", "themed");

    return withDomainErrorMapping(() =>
      TriviaLogic.startPreparedThemedTrivia({
        actorId,
        clerkUserId: context.userId ?? null,
        preparedToken: input.preparedToken,
        timer: input.timer,
        powerUps: input.powerUps,
      })
    );
  }),
  themedTriviaCancel: os.themedTriviaCancel.handler(async ({ input, context }) => {
    const actorId = assertGameModeAccess(context, "TRIVIA", "themed");

    return withDomainErrorMapping(() =>
      TriviaLogic.cancelPreparedThemedTrivia({
        actorId,
        preparedToken: input.preparedToken,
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
      CrosswordLogic.prepareDailyCrossword({
        userId,
        locale: input.locale,
        isMobile: input.isMobile,
        dailyDate: input.dailyDate,
      })
    );
  }),
  dailyCrosswordStart: os.dailyCrosswordStart.handler(async ({ input, context }) => {
    const userId = assertGameModeAccess(context, "CROSSWORD", "daily");

    return withDomainErrorMapping(() =>
      CrosswordLogic.startDailyCrossword({
        userId,
        locale: input.locale,
        isMobile: input.isMobile,
        dailyDate: input.dailyDate,
        timer: input.timer,
        checkMode: input.checkMode,
        powerUps: input.powerUps,
      })
    );
  }),
  dailyMiniCrossword: os.dailyMiniCrossword.handler(async ({ input, context }) => {
    const userId = assertGameModeAccess(context, "MINI_CROSSWORD", "daily");

    return withDomainErrorMapping(() =>
      CrosswordLogic.prepareDailyMiniCrossword({
        userId,
        locale: input.locale,
        isMobile: input.isMobile,
        dailyDate: input.dailyDate,
      })
    );
  }),
  dailyMiniCrosswordStart: os.dailyMiniCrosswordStart.handler(async ({ input, context }) => {
    const userId = assertGameModeAccess(context, "MINI_CROSSWORD", "daily");

    return withDomainErrorMapping(() =>
      CrosswordLogic.startDailyMiniCrossword({
        userId,
        locale: input.locale,
        isMobile: input.isMobile,
        dailyDate: input.dailyDate,
        timer: input.timer,
        checkMode: input.checkMode,
        powerUps: input.powerUps,
      })
    );
  }),
  themedCrossword: os.themedCrossword.handler(async ({ input, context }) => {
    const actorId = assertGameModeAccess(context, "CROSSWORD", "themed");

    return withDomainErrorMapping(() =>
      CrosswordLogic.prepareThemedCrossword({
        actorId,
        clerkUserId: context.userId ?? null,
        ip: context.ip ?? null,
        topic: input.topic,
        difficulty: input.difficulty,
        locale: input.locale,
        isMobile: input.isMobile,
      })
    );
  }),
  themedCrosswordStart: os.themedCrosswordStart.handler(async ({ input, context }) => {
    const actorId = assertGameModeAccess(context, "CROSSWORD", "themed");

    return withDomainErrorMapping(() =>
      CrosswordLogic.startPreparedThemedCrossword({
        actorId,
        clerkUserId: context.userId ?? null,
        preparedToken: input.preparedToken,
        timer: input.timer,
        checkMode: input.checkMode,
        powerUps: input.powerUps,
      })
    );
  }),
  themedCrosswordCancel: os.themedCrosswordCancel.handler(async ({ input, context }) => {
    const actorId = assertGameModeAccess(context, "CROSSWORD", "themed");

    return withDomainErrorMapping(() =>
      CrosswordLogic.cancelPreparedThemedCrossword({
        actorId,
        preparedToken: input.preparedToken,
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
  crosswordSessionState: os.crosswordSessionState.handler(async ({ input, context }) => {
    const userId = assertActor(context);

    return withDomainErrorMapping(() =>
      CrosswordLogic.getSessionState({
        userId,
        sessionId: input.sessionId,
      })
    );
  }),
};
