import { ORPCError, implement } from "@orpc/server";
import { CrosswordLogic } from "@/app/api/_server/logic/crossword/crosswordLogic";
import { TriviaLogic } from "@/app/api/_server/logic/trivia/triviaLogic";
import { TopicsLogic } from "@/app/api/_server/logic/topics/topicLogic";
import {
  assertRateLimit,
  createCrosswordSession,
  getAnnotationByWordRef,
  getCrosswordSession,
  getWordCellKeys,
  getWordFromSolution,
  isSessionOwnedByUser,
  mergePowerUpLetterCell,
  mergePowerUpWord,
  normalizeAnswer,
  saveCrosswordSession,
  toAnswerAnnotations,
  toPublicAnnotations,
  toWordKey,
  updateSolvedWord,
  type CrosswordPowerUpsState,
  type CrosswordSession,
  type CrosswordSessionAnnotation,
} from "@/lib/crossword-session/session";
import { buildCrosswordScoreSnapshot } from "@/lib/crossword-session/scoring";
import {
  assertTriviaRateLimit,
  createTriviaSession,
  getCurrentTriviaQuestion,
  getTriviaQuestionById,
  getTriviaSession,
  isTriviaSessionOwnedByUser,
  saveTriviaSession,
  toPublicTriviaPowerUpsState,
  toPublicTriviaQuestion,
  toPublicTriviaQuestions,
  type TriviaSession,
} from "@/lib/trivia-session/session";
import { buildTriviaScoreSnapshot } from "@/lib/trivia-session/scoring";
import { apiContract } from "./contract";

type ORPCContext = {
  userId: string | null;
  ip: string | null;
};

const os = implement(apiContract).$context<ORPCContext>();

const assertAuthenticated = (context: ORPCContext): string => {
  if (!context.userId) {
    throw new ORPCError("UNAUTHORIZED", {
      data: { message: "You must be logged in to perform this action" },
    });
  }

  return context.userId;
};

const assertSessionOwner = (session: CrosswordSession, userId: string): void => {
  if (!isSessionOwnedByUser(session, userId)) {
    throw new ORPCError("UNAUTHORIZED", {
      data: { message: "This crossword session does not belong to the current user" },
    });
  }
};

const assertSessionActive = (session: CrosswordSession): void => {
  if (session.status !== "active") {
    throw new ORPCError("CONFLICT", {
      data: { message: "Crossword session is no longer active" },
    });
  }
};

const parseSessionOrThrow = async (sessionId: string): Promise<CrosswordSession> => {
  const session = await getCrosswordSession(sessionId);

  if (!session) {
    throw new ORPCError("NOT_FOUND", {
      data: { message: "Crossword session not found or expired" },
    });
  }

  return session;
};

const withCrosswordRateLimit = async (
  context: ORPCContext,
  action: "check_word" | "check_manual" | "powerup" | "give_up"
): Promise<void> => {
  const identifier = context.userId ?? context.ip ?? "anonymous";

  try {
    await assertRateLimit(action, identifier);
  } catch (error) {
    if (error instanceof Error && error.message === "RATE_LIMIT_EXCEEDED") {
      throw new ORPCError("TOO_MANY_REQUESTS", {
        data: { message: "Too many requests, please try again in a minute" },
      });
    }

    throw error;
  }
};

const toSessionAnnotations = (
  annotations: Array<{
    index: number;
    vertical: boolean;
    word: string;
    start: { x: number; y: number };
    clue?: string;
  }>
): CrosswordSessionAnnotation[] => {
  return annotations.map((annotation) => ({
    index: annotation.index,
    vertical: annotation.vertical,
    start: annotation.start,
    clue: annotation.clue,
    length: annotation.word.length,
    answer: annotation.word.toUpperCase(),
  }));
};

const toProgressPayload = (session: CrosswordSession) => ({
  solvedWordKeys: session.solvedWordKeys,
  lockedCellKeys: session.lockedCellKeys,
  allSolved: session.status === "won" || session.solvedWordKeys.length >= session.annotations.length,
  scoreSnapshot: buildCrosswordScoreSnapshot(session),
});

const toPowerUpsState = (powerUps: CrosswordPowerUpsState) => ({
  letter: {
    enabled: powerUps.letter.enabled,
    remaining: powerUps.letter.remaining,
  },
  word: {
    enabled: powerUps.word.enabled,
    remaining: powerUps.word.remaining,
  },
});

const parseTriviaSessionOrThrow = async (sessionId: string): Promise<TriviaSession> => {
  const session = await getTriviaSession(sessionId);

  if (!session) {
    throw new ORPCError("NOT_FOUND", {
      data: { message: "Trivia session not found or expired" },
    });
  }

  return session;
};

const assertTriviaSessionOwner = (session: TriviaSession, userId: string): void => {
  if (!isTriviaSessionOwnedByUser(session, userId)) {
    throw new ORPCError("UNAUTHORIZED", {
      data: { message: "This trivia session does not belong to the current user" },
    });
  }
};

const assertTriviaSessionActive = (session: TriviaSession): void => {
  if (session.status !== "active") {
    throw new ORPCError("CONFLICT", {
      data: { message: "Trivia session is no longer active" },
    });
  }
};

const withTriviaRateLimit = async (
  context: ORPCContext,
  action: "submit_answer" | "apply_powerup" | "timeout_question" | "give_up"
): Promise<void> => {
  const identifier = context.userId ?? context.ip ?? "anonymous";

  try {
    await assertTriviaRateLimit(action, identifier);
  } catch (error) {
    if (error instanceof Error && error.message === "RATE_LIMIT_EXCEEDED") {
      throw new ORPCError("TOO_MANY_REQUESTS", {
        data: { message: "Too many requests, please try again in a minute" },
      });
    }

    throw error;
  }
};

const toTriviaFinishedGame = (status: TriviaSession["status"]): "finished" | "gave_up" | null => {
  if (status === "finished") return "finished";
  if (status === "gave_up") return "gave_up";
  return null;
};

const toTriviaSnapshot = (sessionId: string, session: TriviaSession) => ({
  sessionId,
  questions: toPublicTriviaQuestions(session.questions),
  currentQuestionIndex: session.currentQuestionIndex,
  finishedGame: toTriviaFinishedGame(session.status),
  powerUpsState: toPublicTriviaPowerUpsState(session.powerUps),
  scoreSnapshot: buildTriviaScoreSnapshot(session),
});

const toTriviaProgressPayload = (
  sessionId: string,
  session: TriviaSession,
  params: {
    questionState: TriviaSession["questions"][number] | null;
    nextQuestionIndex: number | null;
    shouldAdvance: boolean;
  }
) => ({
  ...toTriviaSnapshot(sessionId, session),
  questionState: params.questionState ? toPublicTriviaQuestion(params.questionState) : null,
  nextQuestionIndex: params.nextQuestionIndex,
  shouldAdvance: params.shouldAdvance,
});

const advanceTriviaSession = (
  session: TriviaSession,
  answeredQuestionIndex: number
): { nextSession: TriviaSession; nextQuestionIndex: number | null } => {
  if (answeredQuestionIndex >= session.questions.length - 1) {
    return {
      nextSession: {
        ...session,
        status: "finished",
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

export const apiRouter = {
  dailyTrivia: os.dailyTrivia.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    const trivia = await TriviaLogic.getDailyTrivia(input.locale);

    const { sessionId, session } = await createTriviaSession({
      userId,
      locale: input.locale,
      questions: trivia.questions,
      powerUps: input.powerUps,
    });

    return toTriviaSnapshot(sessionId, session);
  }),
  themedTrivia: os.themedTrivia.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    const trivia = await TriviaLogic.getThemedTrivia(input.topic, input.difficulty, input.locale);

    const { sessionId, session } = await createTriviaSession({
      userId,
      locale: input.locale,
      questions: trivia.questions,
      powerUps: input.powerUps,
    });

    return toTriviaSnapshot(sessionId, session);
  }),
  triviaSubmitAnswer: os.triviaSubmitAnswer.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    await withTriviaRateLimit(context, "submit_answer");

    const session = await parseTriviaSessionOrThrow(input.sessionId);
    assertTriviaSessionOwner(session, userId);
    assertTriviaSessionActive(session);

    const currentQuestionRef = getCurrentTriviaQuestion(session);
    if (!currentQuestionRef) {
      throw new ORPCError("CONFLICT", {
        data: { message: "No active trivia question available" },
      });
    }

    if (currentQuestionRef.question.id !== input.questionId) {
      const found = getTriviaQuestionById(session, input.questionId);
      if (!found) {
        throw new ORPCError("NOT_FOUND", {
          data: { message: "Question not found in trivia session" },
        });
      }

      if (!found.question.resolved) {
        throw new ORPCError("CONFLICT", {
          data: { message: "Can only answer the current trivia question" },
        });
      }

      const effectiveAnswerId = found.question.userRepeatAnswerId ?? found.question.userAnswerId;
      return {
        ...toTriviaProgressPayload(input.sessionId, session, {
          questionState: found.question,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        isCorrect: Boolean(effectiveAnswerId && effectiveAnswerId === found.question.correctAnswerId),
      };
    }

    const answerExists = currentQuestionRef.question.answers.some((answer) => answer.id === input.answerId);
    if (!answerExists) {
      throw new ORPCError("NOT_FOUND", {
        data: { message: "Answer not found for this trivia question" },
      });
    }

    if (currentQuestionRef.question.resolved) {
      const effectiveAnswerId = currentQuestionRef.question.userRepeatAnswerId ?? currentQuestionRef.question.userAnswerId;
      return {
        ...toTriviaProgressPayload(input.sessionId, session, {
          questionState: currentQuestionRef.question,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        isCorrect: Boolean(effectiveAnswerId && effectiveAnswerId === currentQuestionRef.question.correctAnswerId),
      };
    }

    const currentQuestion = currentQuestionRef.question;
    const isRepeatPowerUp = currentQuestion.powerUp === "repeat";
    const isFirstAttempt = currentQuestion.userAnswerId === null;
    const isCorrect = input.answerId === currentQuestion.correctAnswerId;

    let nextQuestion = currentQuestion;
    let shouldAdvance = false;

    if (isRepeatPowerUp && isFirstAttempt && !isCorrect) {
      nextQuestion = {
        ...currentQuestion,
        userAnswerId: input.answerId,
        status: "idle",
        revealedCorrectAnswerId: null,
      };
    } else if (isRepeatPowerUp && !isFirstAttempt) {
      nextQuestion = {
        ...currentQuestion,
        userRepeatAnswerId: input.answerId,
        status: "answered",
        revealedCorrectAnswerId: currentQuestion.correctAnswerId,
        resolved: true,
      };
      shouldAdvance = true;
    } else {
      nextQuestion = {
        ...currentQuestion,
        userAnswerId: input.answerId,
        status: "answered",
        revealedCorrectAnswerId: currentQuestion.correctAnswerId,
        resolved: true,
      };
      shouldAdvance = true;
    }

    const nextQuestions = [...session.questions];
    nextQuestions[currentQuestionRef.index] = nextQuestion;

    let nextSession: TriviaSession = {
      ...session,
      questions: nextQuestions,
    };
    let nextQuestionIndex: number | null = session.currentQuestionIndex;

    if (shouldAdvance) {
      const advanced = advanceTriviaSession(nextSession, currentQuestionRef.index);
      nextSession = advanced.nextSession;
      nextQuestionIndex = advanced.nextQuestionIndex;
    }

    await saveTriviaSession(input.sessionId, nextSession);

    return {
      ...toTriviaProgressPayload(input.sessionId, nextSession, {
        questionState: nextQuestion,
        nextQuestionIndex,
        shouldAdvance,
      }),
      isCorrect,
    };
  }),
  triviaApplyPowerup: os.triviaApplyPowerup.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    await withTriviaRateLimit(context, "apply_powerup");

    const session = await parseTriviaSessionOrThrow(input.sessionId);
    assertTriviaSessionOwner(session, userId);
    assertTriviaSessionActive(session);

    const currentQuestionRef = getCurrentTriviaQuestion(session);
    if (!currentQuestionRef) {
      throw new ORPCError("CONFLICT", {
        data: { message: "No active trivia question available" },
      });
    }

    if (currentQuestionRef.question.id !== input.questionId) {
      const found = getTriviaQuestionById(session, input.questionId);
      if (!found) {
        throw new ORPCError("NOT_FOUND", {
          data: { message: "Question not found in trivia session" },
        });
      }

      if (!found.question.resolved) {
        throw new ORPCError("CONFLICT", {
          data: { message: "Can only apply power-up to the current trivia question" },
        });
      }

      return {
        ...toTriviaProgressPayload(input.sessionId, session, {
          questionState: found.question,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        appliedPowerUp: input.powerUp,
      };
    }

    const currentQuestion = currentQuestionRef.question;
    if (currentQuestion.resolved) {
      return {
        ...toTriviaProgressPayload(input.sessionId, session, {
          questionState: currentQuestion,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        appliedPowerUp: input.powerUp,
      };
    }

    if (currentQuestion.powerUp && currentQuestion.powerUp !== input.powerUp) {
      throw new ORPCError("CONFLICT", {
        data: { message: "This trivia question already has a different active power-up" },
      });
    }

    if (currentQuestion.powerUp === input.powerUp) {
      return {
        ...toTriviaProgressPayload(input.sessionId, session, {
          questionState: currentQuestion,
          nextQuestionIndex: session.currentQuestionIndex,
          shouldAdvance: false,
        }),
        appliedPowerUp: input.powerUp,
      };
    }

    const powerUpConfig = session.powerUps[input.powerUp];
    if (!powerUpConfig.enabled || powerUpConfig.remaining <= 0) {
      throw new ORPCError("CONFLICT", {
        data: { message: `${input.powerUp} power-up has no uses left` },
      });
    }

    let nextQuestion = currentQuestion;
    let shouldAdvance = false;

    if (input.powerUp === "bomb") {
      const candidateIds = currentQuestion.answers
        .filter((answer) => answer.id !== currentQuestion.correctAnswerId)
        .map((answer) => answer.id)
        .filter((answerId) => !currentQuestion.hiddenAnswerIds.includes(answerId));

      nextQuestion = {
        ...currentQuestion,
        powerUp: "bomb",
        hiddenAnswerIds: Array.from(new Set([...currentQuestion.hiddenAnswerIds, ...candidateIds.slice(0, 1)])).sort(),
      };
    } else if (input.powerUp === "repeat") {
      nextQuestion = {
        ...currentQuestion,
        powerUp: "repeat",
      };
    } else {
      nextQuestion = {
        ...currentQuestion,
        powerUp: "skip",
        revealedCorrectAnswerId: currentQuestion.correctAnswerId,
        status: "answered",
        resolved: true,
      };
      shouldAdvance = true;
    }

    const nextPowerUps = {
      ...session.powerUps,
      [input.powerUp]: {
        ...session.powerUps[input.powerUp],
        remaining: Math.max(session.powerUps[input.powerUp].remaining - 1, 0),
      },
    };

    const nextQuestions = [...session.questions];
    nextQuestions[currentQuestionRef.index] = nextQuestion;

    let nextSession: TriviaSession = {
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

    await saveTriviaSession(input.sessionId, nextSession);

    return {
      ...toTriviaProgressPayload(input.sessionId, nextSession, {
        questionState: nextQuestion,
        nextQuestionIndex,
        shouldAdvance,
      }),
      appliedPowerUp: input.powerUp,
    };
  }),
  triviaTimeoutQuestion: os.triviaTimeoutQuestion.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    await withTriviaRateLimit(context, "timeout_question");

    const session = await parseTriviaSessionOrThrow(input.sessionId);
    assertTriviaSessionOwner(session, userId);
    assertTriviaSessionActive(session);

    const currentQuestionRef = getCurrentTriviaQuestion(session);
    if (!currentQuestionRef) {
      throw new ORPCError("CONFLICT", {
        data: { message: "No active trivia question available" },
      });
    }

    if (currentQuestionRef.question.id !== input.questionId) {
      const found = getTriviaQuestionById(session, input.questionId);
      if (!found) {
        throw new ORPCError("NOT_FOUND", {
          data: { message: "Question not found in trivia session" },
        });
      }

      return toTriviaProgressPayload(input.sessionId, session, {
        questionState: found.question,
        nextQuestionIndex: session.currentQuestionIndex,
        shouldAdvance: false,
      });
    }

    const currentQuestion = currentQuestionRef.question;
    if (currentQuestion.resolved) {
      return toTriviaProgressPayload(input.sessionId, session, {
        questionState: currentQuestion,
        nextQuestionIndex: session.currentQuestionIndex,
        shouldAdvance: false,
      });
    }

    const nextQuestion: TriviaSession["questions"][number] = {
      ...currentQuestion,
      timeUp: true,
      status: "timed_out",
      revealedCorrectAnswerId: currentQuestion.correctAnswerId,
      resolved: true,
    };

    const nextQuestions = [...session.questions];
    nextQuestions[currentQuestionRef.index] = nextQuestion;

    const nextSessionBase: TriviaSession = {
      ...session,
      questions: nextQuestions,
    };

    const advanced = advanceTriviaSession(nextSessionBase, currentQuestionRef.index);
    await saveTriviaSession(input.sessionId, advanced.nextSession);

    return toTriviaProgressPayload(input.sessionId, advanced.nextSession, {
      questionState: nextQuestion,
      nextQuestionIndex: advanced.nextQuestionIndex,
      shouldAdvance: true,
    });
  }),
  triviaGiveUp: os.triviaGiveUp.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    await withTriviaRateLimit(context, "give_up");

    const session = await parseTriviaSessionOrThrow(input.sessionId);
    assertTriviaSessionOwner(session, userId);

    const nextSession: TriviaSession = {
      ...session,
      status: "gave_up",
      questions: session.questions.map((question) => ({
        ...question,
        revealedCorrectAnswerId: question.correctAnswerId,
      })),
    };

    await saveTriviaSession(input.sessionId, nextSession);

    return toTriviaProgressPayload(input.sessionId, nextSession, {
      questionState: null,
      nextQuestionIndex: null,
      shouldAdvance: false,
    });
  }),
  triviaSessionState: os.triviaSessionState.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);

    const session = await parseTriviaSessionOrThrow(input.sessionId);
    assertTriviaSessionOwner(session, userId);

    return toTriviaSnapshot(input.sessionId, session);
  }),
  dailyCrossword: os.dailyCrossword.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);

    const crossword = await CrosswordLogic.getDailyCrossword(input.locale, input.isMobile);
    const annotations = toSessionAnnotations(crossword.annotations ?? []);

    const { sessionId, session } = await createCrosswordSession({
      userId,
      locale: input.locale,
      gridSolution: crossword.grid ?? [],
      annotations,
      powerUps: input.powerUps,
    });

    return {
      sessionId,
      gridMask: session.gridMask,
      annotations: toPublicAnnotations(session.annotations),
      puzzleDensity: crossword.puzzleDensity,
      placementStats: crossword.placementStats,
      powerUpsState: toPowerUpsState(session.powerUps),
    };
  }),
  themedCrossword: os.themedCrossword.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);

    const crossword = await CrosswordLogic.getThemedCrossword(input.topic, input.difficulty, input.locale, input.isMobile);
    const annotations = toSessionAnnotations(crossword.annotations ?? []);

    const { sessionId, session } = await createCrosswordSession({
      userId,
      locale: input.locale,
      gridSolution: crossword.grid ?? [],
      annotations,
      powerUps: input.powerUps,
    });

    return {
      sessionId,
      gridMask: session.gridMask,
      annotations: toPublicAnnotations(session.annotations),
      puzzleDensity: crossword.puzzleDensity,
      placementStats: crossword.placementStats,
      powerUpsState: toPowerUpsState(session.powerUps),
    };
  }),
  crosswordCheckWord: os.crosswordCheckWord.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    await withCrosswordRateLimit(context, "check_word");

    const session = await parseSessionOrThrow(input.sessionId);
    assertSessionOwner(session, userId);
    assertSessionActive(session);

    const annotation = getAnnotationByWordRef(session.annotations, input.word.index, input.word.vertical);
    if (!annotation) {
      throw new ORPCError("NOT_FOUND", {
        data: { message: "Word not found in crossword session" },
      });
    }

    const checkedWordKey = toWordKey(annotation.index, annotation.vertical);
    const expectedValue = normalizeAnswer(getWordFromSolution(session, annotation));
    const receivedValue = normalizeAnswer(input.word.value);
    const isCorrect = receivedValue.length === annotation.length && receivedValue === expectedValue;

    const nextSession = isCorrect ? updateSolvedWord(session, checkedWordKey) : session;

    if (isCorrect) {
      await saveCrosswordSession(input.sessionId, nextSession);
    }

    return {
      checkedWordKey,
      isCorrect,
      ...toProgressPayload(nextSession),
    };
  }),
  crosswordCheckManual: os.crosswordCheckManual.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    await withCrosswordRateLimit(context, "check_manual");

    const session = await parseSessionOrThrow(input.sessionId);
    assertSessionOwner(session, userId);
    assertSessionActive(session);

    let nextSession = session;

    for (const incomingWord of input.words) {
      const annotation = getAnnotationByWordRef(nextSession.annotations, incomingWord.index, incomingWord.vertical);
      if (!annotation) {
        continue;
      }

      const expectedValue = normalizeAnswer(getWordFromSolution(nextSession, annotation));
      const receivedValue = normalizeAnswer(incomingWord.value);
      const isCorrect = receivedValue.length === annotation.length && receivedValue === expectedValue;

      if (!isCorrect) {
        continue;
      }

      nextSession = updateSolvedWord(nextSession, toWordKey(annotation.index, annotation.vertical));
    }

    await saveCrosswordSession(input.sessionId, nextSession);

    return toProgressPayload(nextSession);
  }),
  crosswordPowerupLetter: os.crosswordPowerupLetter.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    await withCrosswordRateLimit(context, "powerup");

    const session = await parseSessionOrThrow(input.sessionId);
    assertSessionOwner(session, userId);
    assertSessionActive(session);

    const row = input.row;
    const col = input.col;
    const rowValue = session.gridSolution[row];

    if (!rowValue || col < 0 || col >= rowValue.length) {
      throw new ORPCError("NOT_FOUND", {
        data: { message: "Cell is outside crossword bounds" },
      });
    }

    const letter = rowValue[col]?.toUpperCase();
    if (!letter || letter === "#") {
      throw new ORPCError("CONFLICT", {
        data: { message: "Cannot use letter power-up on a blocked cell" },
      });
    }

    const cellKey = `${row}-${col}`;
    const hasCellAlready = session.powerUpLetterCells.includes(cellKey) || session.lockedCellKeys.includes(cellKey);

    let nextSession = session;

    if (!hasCellAlready) {
      if (!session.powerUps.letter.enabled || session.powerUps.letter.remaining <= 0) {
        throw new ORPCError("CONFLICT", {
          data: { message: "Letter power-up has no uses left" },
        });
      }

      nextSession = mergePowerUpLetterCell(session, row, col);
      nextSession = {
        ...nextSession,
        powerUpsUsedCount: nextSession.powerUpsUsedCount + 1,
        powerUps: {
          ...nextSession.powerUps,
          letter: {
            ...nextSession.powerUps.letter,
            remaining: Math.max(nextSession.powerUps.letter.remaining - 1, 0),
          },
        },
      };

      await saveCrosswordSession(input.sessionId, nextSession);
    }

    return {
      row,
      col,
      letter,
      powerUpsState: toPowerUpsState(nextSession.powerUps),
      powerUpLetterCells: nextSession.powerUpLetterCells,
      powerUpWordIndexes: nextSession.powerUpWordIndexes,
      ...toProgressPayload(nextSession),
    };
  }),
  crosswordPowerupWord: os.crosswordPowerupWord.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    await withCrosswordRateLimit(context, "powerup");

    const session = await parseSessionOrThrow(input.sessionId);
    assertSessionOwner(session, userId);
    assertSessionActive(session);

    const annotation = getAnnotationByWordRef(session.annotations, input.index, input.vertical);
    if (!annotation) {
      throw new ORPCError("NOT_FOUND", {
        data: { message: "Word not found in crossword session" },
      });
    }

    const wordKey = toWordKey(annotation.index, annotation.vertical);
    const isAlreadySolved = session.solvedWordKeys.includes(wordKey);

    let nextSession = session;

    if (!isAlreadySolved) {
      if (!session.powerUps.word.enabled || session.powerUps.word.remaining <= 0) {
        throw new ORPCError("CONFLICT", {
          data: { message: "Word power-up has no uses left" },
        });
      }

      nextSession = mergePowerUpWord(session, annotation);
      nextSession = {
        ...nextSession,
        powerUpsUsedCount: nextSession.powerUpsUsedCount + 1,
        powerUps: {
          ...nextSession.powerUps,
          word: {
            ...nextSession.powerUps.word,
            remaining: Math.max(nextSession.powerUps.word.remaining - 1, 0),
          },
        },
      };

      await saveCrosswordSession(input.sessionId, nextSession);
    }

    const cells = getWordCellKeys(annotation).map((cellKey, index) => {
      const [rowStr, colStr] = cellKey.split("-");
      const row = Number(rowStr);
      const col = Number(colStr);
      const letter = annotation.answer[index] ?? "";

      return {
        row,
        col,
        letter,
      };
    });

    return {
      cells,
      powerUpsState: toPowerUpsState(nextSession.powerUps),
      powerUpLetterCells: nextSession.powerUpLetterCells,
      powerUpWordIndexes: nextSession.powerUpWordIndexes,
      ...toProgressPayload(nextSession),
    };
  }),
  crosswordGiveUp: os.crosswordGiveUp.handler(async ({ input, context }) => {
    const userId = assertAuthenticated(context);
    await withCrosswordRateLimit(context, "give_up");

    const session = await parseSessionOrThrow(input.sessionId);
    assertSessionOwner(session, userId);

    const scoreSnapshot = buildCrosswordScoreSnapshot({
      ...session,
      status: "gave_up",
    });

    const nextSession: CrosswordSession = {
      ...session,
      status: "gave_up",
      solvedWordKeys: [],
      lockedCellKeys: [],
      powerUpLetterCells: [],
      powerUpWordIndexes: [],
    };

    await saveCrosswordSession(input.sessionId, nextSession);

    return {
      solutionGrid: session.gridSolution,
      annotationsWithAnswer: toAnswerAnnotations(session.annotations),
      scoreSnapshot,
    };
  }),
  topics: os.topics.handler(async ({ input }) => {
    return TopicsLogic.getTopics(input.locale);
  }),
};
