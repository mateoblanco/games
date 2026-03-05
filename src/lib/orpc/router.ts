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

const withRateLimit = async (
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
    await withRateLimit(context, "check_word");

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
    await withRateLimit(context, "check_manual");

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
    await withRateLimit(context, "powerup");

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
    await withRateLimit(context, "powerup");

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
    await withRateLimit(context, "give_up");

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
