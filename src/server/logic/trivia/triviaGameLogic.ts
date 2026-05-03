import { buildTriviaScoreSnapshot } from '@/server/game-sessions/trivia-session/scoring';
import { SharedGameRepository, TriviaSessionRepository } from '@/server/dataRepository';
import { canGuestAccessGameMode } from '@/config/games';
import {
  ConflictDomainError,
  NotFoundDomainError,
  SessionNotActiveDomainError,
  SessionNotFoundDomainError,
  SessionNotOwnedDomainError,
} from '@/server/domain/errors';
import { toTriviaProgressPayload, toTriviaSnapshot } from './utils';
import { isGuestActorId } from '@/server/auth/guest';
import { PublicGamesLogic } from '@/server/logic/publicGames';


const advanceTriviaSession = (
  session: TriviaSessionRepository.TriviaSession,
  answeredQuestionIndex: number
): { nextSession: TriviaSessionRepository.TriviaSession; nextQuestionIndex: number | null } => {
  if (answeredQuestionIndex >= session.questions.length - 1) {
    return {
      nextSession: {
        ...session,
        status: 'finished',
      },
      nextQuestionIndex: null,
    };
  }

  return {
    nextSession: {
      ...session,
      currentQuestionIndex: answeredQuestionIndex + 1,
    },
    nextQuestionIndex: answeredQuestionIndex + 1,
  };
};

const parseSessionOrThrow = async (
  sessionId: string
): Promise<TriviaSessionRepository.TriviaSession> => {
  const session = await TriviaSessionRepository.getSession(sessionId);

  if (!session) {
    throw new SessionNotFoundDomainError('Trivia session not found or expired');
  }

  return session;
};

const assertSessionOwner = (
  session: TriviaSessionRepository.TriviaSession,
  userId: string
): void => {
  if (!TriviaSessionRepository.isSessionOwnedByUser(session, userId)) {
    throw new SessionNotOwnedDomainError('This trivia session does not belong to the current user');
  }
};

const assertSessionActive = (
  session: TriviaSessionRepository.TriviaSession
): void => {
  if (session.status !== 'active') {
    throw new SessionNotActiveDomainError('Trivia session is no longer active');
  }
};

const assertGuestDailySession = (
  session: TriviaSessionRepository.TriviaSession,
  userId: string
): void => {
  if (isGuestActorId(userId) && !canGuestAccessGameMode("TRIVIA", session.mode)) {
    throw new ConflictDomainError('Guest access is limited to daily trivia sessions');
  }
};

const isQuestionCountedAsCorrect = (
  question: TriviaSessionRepository.TriviaSession["questions"][number]
): boolean => {
  const effectiveAnswerId = question.userRepeatAnswerId ?? question.userAnswerId;
  return effectiveAnswerId === question.correctAnswerId
    || (effectiveAnswerId === null && question.powerUp === "skip");
};

export const createTriviaGameLogic = () => {
  // const startDaily = async (params: {
  //   userId: string;
  //   locale: string;
  //   powerUps: TriviaSessionRepository.TriviaSessionPowerUpsState;
  // }) => {
  //   const persistentUser = await SharedGameRepository.upsertUser({
  //     clerkUserId: params.userId,
  //     preferredLocale: params.locale,
  //   });
  //   const dailyDate = SharedGameRepository.getTodayUtcDate();

  //   let dailyGame = await SharedGameRepository.findDailyGameByKey({
  //     gameType: 'TRIVIA',
  //     locale: params.locale,
  //     dailyDate,
  //   });

  //   if (!dailyGame) {
  //     const trivia = await deps.getDailyTrivia(params.locale);
  //     dailyGame = await SharedGameRepository.createDailyGame({
  //       gameType: 'TRIVIA',
  //       locale: params.locale,
  //       dailyDate,
  //       payloadJson: trivia,
  //       metadataJson: {
  //         source: 'daily_trivia',
  //         locale: params.locale,
  //         generatedAt: new Date().toISOString(),
  //       },
  //     });
  //   }

  //   const alreadyPlayed = await SharedGameRepository.hasUserPlayedDaily({
  //     userId: persistentUser.id,
  //     dailyGameId: dailyGame.id,
  //   });

  //   if (alreadyPlayed) {
  //     throw new DailyAlreadyPlayedDomainError();
  //   }

  //   const parsedTrivia = TriviaQuestionsSchema.safeParse(dailyGame.payloadJson);
  //   if (!parsedTrivia.success) {
  //     throw new InternalDomainError('Invalid persisted daily trivia payload');
  //   }

  //   const { sessionId, session } = await TriviaSessionRepository.createSession({
  //     userId: params.userId,
  //     locale: params.locale,
  //     mode: 'daily',
  //     questions: parsedTrivia.data.questions,
  //     powerUps: params.powerUps,
  //   });

  //   await SharedGameRepository.createPersistentSession({
  //     sessionId,
  //     userId: persistentUser.id,
  //     gameType: 'TRIVIA',
  //     mode: 'DAILY',
  //     locale: params.locale,
  //     dailyGameId: dailyGame.id,
  //   });

  //   return toTriviaSnapshot(sessionId, session);
  // };

  

  const submitAnswer = async (params: {
    userId: string;
    rateLimitIdentifier: string;
    sessionId: string;
    questionId: string;
    answerId: string;
  }) => {
    await TriviaSessionRepository.assertRateLimit('submit_answer', params.rateLimitIdentifier);

    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);
    assertSessionActive(session);

    const currentQuestionRef = TriviaSessionRepository.getCurrentQuestion(session);
    if (!currentQuestionRef) {
      throw new ConflictDomainError('No active trivia question available');
    }

    if (currentQuestionRef.question.id !== params.questionId) {
      const found = TriviaSessionRepository.getQuestionById(session, params.questionId);
      if (!found) {
        throw new NotFoundDomainError('Question not found in trivia session');
      }

      if (!found.question.resolved) {
        throw new ConflictDomainError('Can only answer the current trivia question');
      }

      return {
        ...toTriviaProgressPayload(params.sessionId, session, {
          questionState: found.question,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        isCorrect: isQuestionCountedAsCorrect(found.question),
      };
    }

    const answerExists = currentQuestionRef.question.answers.some((answer) => answer.id === params.answerId);
    if (!answerExists) {
      throw new NotFoundDomainError('Answer not found for this trivia question');
    }

    if (currentQuestionRef.question.resolved) {
      return {
        ...toTriviaProgressPayload(params.sessionId, session, {
          questionState: currentQuestionRef.question,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        isCorrect: isQuestionCountedAsCorrect(currentQuestionRef.question),
      };
    }

    const currentQuestion = currentQuestionRef.question;
    const isRepeatPowerUp = currentQuestion.powerUp === 'repeat';
    const isFirstAttempt = currentQuestion.userAnswerId === null;
    const isCorrect = params.answerId === currentQuestion.correctAnswerId;

    let nextQuestion = currentQuestion;
    let shouldAdvance = false;

    if (isRepeatPowerUp && isFirstAttempt && !isCorrect) {
      nextQuestion = {
        ...currentQuestion,
        userAnswerId: params.answerId,
        status: 'idle',
        revealedCorrectAnswerId: null,
      };
    } else if (isRepeatPowerUp && !isFirstAttempt) {
      nextQuestion = {
        ...currentQuestion,
        userRepeatAnswerId: params.answerId,
        status: 'answered',
        revealedCorrectAnswerId: currentQuestion.correctAnswerId,
        resolved: true,
      };
      shouldAdvance = true;
    } else {
      nextQuestion = {
        ...currentQuestion,
        userAnswerId: params.answerId,
        status: 'answered',
        revealedCorrectAnswerId: currentQuestion.correctAnswerId,
        resolved: true,
      };
      shouldAdvance = true;
    }

    const nextQuestions = [...session.questions];
    nextQuestions[currentQuestionRef.index] = nextQuestion;

    let nextSession: TriviaSessionRepository.TriviaSession = {
      ...session,
      questions: nextQuestions,
    };
    let nextQuestionIndex: number | null = session.currentQuestionIndex;

    if (shouldAdvance) {
      const advanced = advanceTriviaSession(nextSession, currentQuestionRef.index);
      nextSession = advanced.nextSession;
      nextQuestionIndex = advanced.nextQuestionIndex;
    }

    await TriviaSessionRepository.saveSession(params.sessionId, nextSession);

    return {
      ...toTriviaProgressPayload(params.sessionId, nextSession, {
        questionState: nextQuestion,
        nextQuestionIndex,
        shouldAdvance,
      }),
      isCorrect,
    };
  };

  const applyPowerup = async (params: {
    userId: string;
    rateLimitIdentifier: string;
    sessionId: string;
    questionId: string;
    powerUp: TriviaSessionRepository.TriviaPowerUp;
  }) => {
    await TriviaSessionRepository.assertRateLimit('apply_powerup', params.rateLimitIdentifier);

    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);
    assertSessionActive(session);

    const currentQuestionRef = TriviaSessionRepository.getCurrentQuestion(session);
    if (!currentQuestionRef) {
      throw new ConflictDomainError('No active trivia question available');
    }

    if (currentQuestionRef.question.id !== params.questionId) {
      const found = TriviaSessionRepository.getQuestionById(session, params.questionId);
      if (!found) {
        throw new NotFoundDomainError('Question not found in trivia session');
      }

      if (!found.question.resolved) {
        throw new ConflictDomainError('Can only apply power-up to the current trivia question');
      }

      return {
        ...toTriviaProgressPayload(params.sessionId, session, {
          questionState: found.question,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        appliedPowerUp: params.powerUp,
      };
    }

    const currentQuestion = currentQuestionRef.question;
    if (currentQuestion.resolved) {
      return {
        ...toTriviaProgressPayload(params.sessionId, session, {
          questionState: currentQuestion,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        appliedPowerUp: params.powerUp,
      };
    }

    if (currentQuestion.powerUp && currentQuestion.powerUp !== params.powerUp) {
      throw new ConflictDomainError('This trivia question already has a different active power-up');
    }

    if (currentQuestion.powerUp === params.powerUp) {
      return {
        ...toTriviaProgressPayload(params.sessionId, session, {
          questionState: currentQuestion,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        appliedPowerUp: params.powerUp,
      };
    }

    const powerUpConfig = session.powerUps[params.powerUp];
    if (!powerUpConfig.enabled || powerUpConfig.remaining <= 0) {
      throw new ConflictDomainError(`${params.powerUp} power-up has no uses left`);
    }

    let nextQuestion = currentQuestion;
    let shouldAdvance = false;

    if (params.powerUp === 'bomb') {
      const candidateIds = currentQuestion.answers
        .filter((answer) => answer.id !== currentQuestion.correctAnswerId)
        .map((answer) => answer.id)
        .filter((answerId) => !currentQuestion.hiddenAnswerIds.includes(answerId));

      nextQuestion = {
        ...currentQuestion,
        powerUp: 'bomb',
        hiddenAnswerIds: Array.from(
          new Set([...currentQuestion.hiddenAnswerIds, ...candidateIds.slice(0, 1)])
        ).sort(),
      };
    } else if (params.powerUp === 'repeat') {
      nextQuestion = {
        ...currentQuestion,
        powerUp: 'repeat',
      };
    } else {
      nextQuestion = {
        ...currentQuestion,
        powerUp: 'skip',
        revealedCorrectAnswerId: currentQuestion.correctAnswerId,
        status: 'answered',
        resolved: true,
      };
      shouldAdvance = true;
    }

    const nextPowerUps = {
      ...session.powerUps,
      [params.powerUp]: {
        ...session.powerUps[params.powerUp],
        remaining: Math.max(session.powerUps[params.powerUp].remaining - 1, 0),
      },
    };

    const nextQuestions = [...session.questions];
    nextQuestions[currentQuestionRef.index] = nextQuestion;

    let nextSession: TriviaSessionRepository.TriviaSession = {
      ...session,
      questions: nextQuestions,
      powerUps: nextPowerUps,
      powerUpsUsedCount: session.powerUpsUsedCount + 1,
    };
    let nextQuestionIndex: number | null = session.currentQuestionIndex;

    if (shouldAdvance) {
      const advanced = advanceTriviaSession(nextSession, currentQuestionRef.index);
      nextSession = advanced.nextSession;
      nextQuestionIndex = advanced.nextQuestionIndex;
    }

    await TriviaSessionRepository.saveSession(params.sessionId, nextSession);

    return {
      ...toTriviaProgressPayload(params.sessionId, nextSession, {
        questionState: nextQuestion,
        nextQuestionIndex,
        shouldAdvance,
      }),
      appliedPowerUp: params.powerUp,
    };
  };

  const timeoutQuestion = async (params: {
    userId: string;
    rateLimitIdentifier: string;
    sessionId: string;
    questionId: string;
  }) => {
    await TriviaSessionRepository.assertRateLimit('timeout_question', params.rateLimitIdentifier);

    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);
    assertSessionActive(session);

    const currentQuestionRef = TriviaSessionRepository.getCurrentQuestion(session);
    if (!currentQuestionRef) {
      throw new ConflictDomainError('No active trivia question available');
    }

    if (currentQuestionRef.question.id !== params.questionId) {
      const found = TriviaSessionRepository.getQuestionById(session, params.questionId);
      if (!found) {
        throw new NotFoundDomainError('Question not found in trivia session');
      }

      return toTriviaProgressPayload(params.sessionId, session, {
        questionState: found.question,
        nextQuestionIndex: session.currentQuestionIndex,
        shouldAdvance: false,
      });
    }

    const currentQuestion = currentQuestionRef.question;
    if (currentQuestion.resolved) {
      return toTriviaProgressPayload(params.sessionId, session, {
        questionState: currentQuestion,
        nextQuestionIndex: session.currentQuestionIndex,
        shouldAdvance: false,
      });
    }

    const nextQuestion: TriviaSessionRepository.TriviaSession['questions'][number] = {
      ...currentQuestion,
      timeUp: true,
      status: 'timed_out',
      revealedCorrectAnswerId: currentQuestion.correctAnswerId,
      resolved: true,
    };

    const nextQuestions = [...session.questions];
    nextQuestions[currentQuestionRef.index] = nextQuestion;

    const nextSessionBase: TriviaSessionRepository.TriviaSession = {
      ...session,
      questions: nextQuestions,
    };

    const advanced = advanceTriviaSession(nextSessionBase, currentQuestionRef.index);
    await TriviaSessionRepository.saveSession(params.sessionId, advanced.nextSession);

    return toTriviaProgressPayload(params.sessionId, advanced.nextSession, {
      questionState: nextQuestion,
      nextQuestionIndex: advanced.nextQuestionIndex,
      shouldAdvance: true,
    });
  };

  const giveUp = async (params: {
    userId: string;
    rateLimitIdentifier: string;
    sessionId: string;
    events?: SharedGameRepository.BufferedClientGameEvent[];
  }) => {
    await TriviaSessionRepository.assertRateLimit('give_up', params.rateLimitIdentifier);

    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);

    const nextSession: TriviaSessionRepository.TriviaSession = {
      ...session,
      status: 'gave_up',
      questions: session.questions.map((question) => ({
        ...question,
        revealedCorrectAnswerId: question.correctAnswerId,
      })),
    };

    await TriviaSessionRepository.saveSession(params.sessionId, nextSession);

    if (session.mode === "public") {
      await SharedGameRepository.persistPublicGameAttemptOutcome({
        runtimeSessionId: params.sessionId,
        status: "GAVE_UP",
        scoreJson: buildTriviaScoreSnapshot(nextSession),
        powerUpsUsedCount: nextSession.powerUpsUsedCount,
      });
    } else if (!isGuestActorId(session.userId)) {
      await SharedGameRepository.persistFinishedSession({
        sessionId: params.sessionId,
        status: 'GAVE_UP',
        scoreSnapshot: buildTriviaScoreSnapshot(nextSession),
        powerUpsUsedCount: nextSession.powerUpsUsedCount,
        events: params.events,
      });

      if (session.mode === "themed") {
        try {
          await PublicGamesLogic.ensurePublicGameForCompletedSession({
            sessionId: params.sessionId,
          });
        } catch (error) {
          console.error("Ensure public trivia link failed", error);
        }
      }
    }

    return toTriviaProgressPayload(params.sessionId, nextSession, {
      questionState: null,
      nextQuestionIndex: null,
      shouldAdvance: false,
    });
  };

  const finalize = async (params: {
    userId: string;
    sessionId: string;
    events?: SharedGameRepository.BufferedClientGameEvent[];
  }) => {
    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);

    if (session.status !== 'finished') {
      throw new ConflictDomainError('Trivia session is not finished yet');
    }

    if (session.mode === "public") {
      await SharedGameRepository.persistPublicGameAttemptOutcome({
        runtimeSessionId: params.sessionId,
        status: "FINISHED",
        scoreJson: buildTriviaScoreSnapshot(session),
        powerUpsUsedCount: session.powerUpsUsedCount,
      });
    } else if (!isGuestActorId(session.userId)) {
      await SharedGameRepository.persistFinishedSession({
        sessionId: params.sessionId,
        status: 'FINISHED',
        scoreSnapshot: buildTriviaScoreSnapshot(session),
        powerUpsUsedCount: session.powerUpsUsedCount,
        events: params.events,
      });

      if (session.mode === "themed") {
        try {
          await PublicGamesLogic.ensurePublicGameForCompletedSession({
            sessionId: params.sessionId,
          });
        } catch (error) {
          console.error("Ensure public trivia link failed", error);
        }
      }
    }

    return toTriviaSnapshot(params.sessionId, session);
  };

  const getSessionState = async (params: { userId: string; sessionId: string }) => {
    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);

    return toTriviaSnapshot(params.sessionId, session);
  };

  return {
    submitAnswer,
    applyPowerup,
    timeoutQuestion,
    giveUp,
    finalize,
    getSessionState,
  };
};
