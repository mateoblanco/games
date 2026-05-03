import { buildCrosswordScoreSnapshot } from '@/server/game-sessions/crossword-session/scoring';
import { CrosswordSessionRepository, SharedGameRepository } from '@/server/dataRepository';
import { canGuestAccessGameMode } from '@/config/games';
import {
  ConflictDomainError,
  NotFoundDomainError,
  SessionNotActiveDomainError,
  SessionNotFoundDomainError,
  SessionNotOwnedDomainError,
} from '@/server/domain/errors';
import { toPersistedUserInput, toPowerUpsState, toProgressPayload } from './utils';
import { isGuestActorId } from '@/server/auth/guest';
import { normalizeCrosswordCellInput } from '@/lib/crosswordText';
import { PublicGamesLogic } from '@/server/logic/publicGames';



const parseSessionOrThrow = async (
  sessionId: string
): Promise<CrosswordSessionRepository.CrosswordSession> => {
  const session = await CrosswordSessionRepository.getSession(sessionId);

  if (!session) {
    throw new SessionNotFoundDomainError('Crossword session not found or expired');
  }

  return session;
};

const assertSessionOwner = (
  session: CrosswordSessionRepository.CrosswordSession,
  userId: string
): void => {
  if (!CrosswordSessionRepository.isOwnedByUser(session, userId)) {
    throw new SessionNotOwnedDomainError('This crossword session does not belong to the current user');
  }
};

const assertSessionActive = (session: CrosswordSessionRepository.CrosswordSession): void => {
  if (session.status !== 'active') {
    throw new SessionNotActiveDomainError('Crossword session is no longer active');
  }
};

const assertGuestDailySession = (
  session: CrosswordSessionRepository.CrosswordSession,
  userId: string
): void => {
  if (isGuestActorId(userId) && !canGuestAccessGameMode("CROSSWORD", session.mode)) {
    throw new ConflictDomainError('Guest access is limited to daily crossword sessions');
  }
};

export const createCrosswordGameLogic = () => {




  const checkWord = async (params: {
    userId: string;
    rateLimitIdentifier: string;
    sessionId: string;
    word: { index: number; vertical: boolean; value: string };
  }) => {
    await CrosswordSessionRepository.assertSessionRateLimit('check_word', params.rateLimitIdentifier);

    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);
    assertSessionActive(session);

    const annotation = CrosswordSessionRepository.getAnnotation(
      session.annotations,
      params.word.index,
      params.word.vertical
    );
    if (!annotation) {
      throw new NotFoundDomainError('Word not found in crossword session');
    }

    const checkedWordKey = CrosswordSessionRepository.toSessionWordKey(annotation.index, annotation.vertical);
    const expectedValue = CrosswordSessionRepository.normalizeWordAnswer(
      CrosswordSessionRepository.getWordFromGrid(session, annotation)
    );
    const receivedValue = CrosswordSessionRepository.normalizeWordAnswer(params.word.value);
    const isCorrect = receivedValue.length === annotation.length && receivedValue === expectedValue;

    const withAttemptedWord: CrosswordSessionRepository.CrosswordSession = {
      ...session,
      attemptedWordKeys: Array.from(new Set([...(session.attemptedWordKeys ?? []), checkedWordKey])),
    };

    const nextSession = isCorrect
      ? CrosswordSessionRepository.updateSolvedSessionWord(withAttemptedWord, checkedWordKey)
      : withAttemptedWord;

    await CrosswordSessionRepository.saveSession(params.sessionId, nextSession);

    return {
      checkedWordKey,
      isCorrect,
      ...toProgressPayload(nextSession),
    };
  };

  const checkManual = async (params: {
    userId: string;
    rateLimitIdentifier: string;
    sessionId: string;
    words: Array<{ index: number; vertical: boolean; value: string }>;
  }) => {
    await CrosswordSessionRepository.assertSessionRateLimit('check_manual', params.rateLimitIdentifier);

    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);
    assertSessionActive(session);

    let nextSession: CrosswordSessionRepository.CrosswordSession = {
      ...session,
      attemptedWordKeys: [...(session.attemptedWordKeys ?? [])],
    };

    for (const incomingWord of params.words) {
      const annotation = CrosswordSessionRepository.getAnnotation(
        nextSession.annotations,
        incomingWord.index,
        incomingWord.vertical
      );
      if (!annotation) {
        continue;
      }

      const wordKey = CrosswordSessionRepository.toSessionWordKey(annotation.index, annotation.vertical);
      nextSession = {
        ...nextSession,
        attemptedWordKeys: Array.from(new Set([...(nextSession.attemptedWordKeys ?? []), wordKey])),
      };

      const expectedValue = CrosswordSessionRepository.normalizeWordAnswer(
        CrosswordSessionRepository.getWordFromGrid(nextSession, annotation)
      );
      const receivedValue = CrosswordSessionRepository.normalizeWordAnswer(incomingWord.value);
      const isCorrect = receivedValue.length === annotation.length && receivedValue === expectedValue;

      if (!isCorrect) {
        continue;
      }

      nextSession = CrosswordSessionRepository.updateSolvedSessionWord(
        nextSession,
        wordKey
      );
    }

    await CrosswordSessionRepository.saveSession(params.sessionId, nextSession);

    return toProgressPayload(nextSession);
  };

  const powerupLetter = async (params: {
    userId: string;
    rateLimitIdentifier: string;
    sessionId: string;
    row: number;
    col: number;
  }) => {
    await CrosswordSessionRepository.assertSessionRateLimit('powerup', params.rateLimitIdentifier);

    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);
    assertSessionActive(session);

    const rowValue = session.gridSolution[params.row];

    if (!rowValue || params.col < 0 || params.col >= rowValue.length) {
      throw new NotFoundDomainError('Cell is outside crossword bounds');
    }

    const letter = normalizeCrosswordCellInput(rowValue[params.col] ?? '', session.locale);
    if (!letter || letter === '#') {
      throw new ConflictDomainError('Cannot use letter power-up on a blocked cell');
    }

    const cellKey = `${params.row}-${params.col}`;
    const hasCellAlready =
      session.powerUpLetterCells.includes(cellKey) || session.lockedCellKeys.includes(cellKey);

    let nextSession = session;

    if (!hasCellAlready) {
      if (!session.powerUps.letter.enabled || session.powerUps.letter.remaining <= 0) {
        throw new ConflictDomainError('Letter power-up has no uses left');
      }

      nextSession = CrosswordSessionRepository.mergeLetterCell(session, params.row, params.col);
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

      await CrosswordSessionRepository.saveSession(params.sessionId, nextSession);
    }

    return {
      row: params.row,
      col: params.col,
      letter,
      powerUpsState: toPowerUpsState(nextSession.powerUps),
      powerUpLetterCells: nextSession.powerUpLetterCells,
      powerUpWordIndexes: nextSession.powerUpWordIndexes,
      ...toProgressPayload(nextSession),
    };
  };

  const powerupWord = async (params: {
    userId: string;
    rateLimitIdentifier: string;
    sessionId: string;
    index: number;
    vertical: boolean;
  }) => {
    await CrosswordSessionRepository.assertSessionRateLimit('powerup', params.rateLimitIdentifier);

    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);
    assertSessionActive(session);

    const annotation = CrosswordSessionRepository.getAnnotation(
      session.annotations,
      params.index,
      params.vertical
    );
    if (!annotation) {
      throw new NotFoundDomainError('Word not found in crossword session');
    }

    const wordKey = CrosswordSessionRepository.toSessionWordKey(annotation.index, annotation.vertical);
    const isAlreadySolved = session.solvedWordKeys.includes(wordKey);

    let nextSession = session;

    if (!isAlreadySolved) {
      if (!session.powerUps.word.enabled || session.powerUps.word.remaining <= 0) {
        throw new ConflictDomainError('Word power-up has no uses left');
      }

      nextSession = CrosswordSessionRepository.mergeWord(session, annotation);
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

      await CrosswordSessionRepository.saveSession(params.sessionId, nextSession);
    }

    const cells = CrosswordSessionRepository.getWordCells(annotation).map((cellKey, index) => {
      const [rowStr, colStr] = cellKey.split('-');
      const row = Number(rowStr);
      const col = Number(colStr);
      const letter = annotation.answer[index] ?? '';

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
  };

  const finalize = async (params: {
    userId: string;
    sessionId: string;
    events?: SharedGameRepository.BufferedClientGameEvent[];
  }) => {
    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);

    if (session.status !== 'won') {
      throw new ConflictDomainError('Crossword session is not finished yet');
    }

    if (session.mode === "public") {
      await SharedGameRepository.persistPublicGameAttemptOutcome({
        runtimeSessionId: params.sessionId,
        status: "FINISHED",
        scoreJson: buildCrosswordScoreSnapshot(session),
        powerUpsUsedCount: session.powerUpsUsedCount,
      });
    } else if (!isGuestActorId(session.userId)) {
      await SharedGameRepository.persistFinishedSession({
        sessionId: params.sessionId,
        status: 'FINISHED',
        scoreSnapshot: buildCrosswordScoreSnapshot(session),
        powerUpsUsedCount: session.powerUpsUsedCount,
        events: params.events,
      });

      if (session.mode === "themed") {
        try {
          await PublicGamesLogic.ensurePublicGameForCompletedSession({
            sessionId: params.sessionId,
          });
        } catch (error) {
          console.error("Ensure public crossword link failed", error);
        }
      }
    }

    return toProgressPayload(session);
  };

  const giveUp = async (params: {
    userId: string;
    rateLimitIdentifier: string;
    sessionId: string;
    events?: SharedGameRepository.BufferedClientGameEvent[];
  }) => {
    await CrosswordSessionRepository.assertSessionRateLimit('give_up', params.rateLimitIdentifier);

    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);

    const scoreSnapshot = buildCrosswordScoreSnapshot({
      ...session,
      status: 'gave_up',
    });

    const nextSession: CrosswordSessionRepository.CrosswordSession = {
      ...session,
      status: 'gave_up',
      solvedWordKeys: [],
      lockedCellKeys: [],
      powerUpLetterCells: [],
      powerUpWordIndexes: [],
    };

    await CrosswordSessionRepository.saveSession(params.sessionId, nextSession);

    if (session.mode === "public") {
      await SharedGameRepository.persistPublicGameAttemptOutcome({
        runtimeSessionId: params.sessionId,
        status: "GAVE_UP",
        scoreJson: scoreSnapshot,
        powerUpsUsedCount: nextSession.powerUpsUsedCount,
      });
    } else if (!isGuestActorId(session.userId)) {
      await SharedGameRepository.persistFinishedSession({
        sessionId: params.sessionId,
        status: 'GAVE_UP',
        scoreSnapshot,
        powerUpsUsedCount: nextSession.powerUpsUsedCount,
        events: params.events,
      });

      if (session.mode === "themed") {
        try {
          await PublicGamesLogic.ensurePublicGameForCompletedSession({
            sessionId: params.sessionId,
          });
        } catch (error) {
          console.error("Ensure public crossword link failed", error);
        }
      }
    }

    return {
      solutionGrid: session.gridSolution,
      annotationsWithAnswer: CrosswordSessionRepository.toAnswerSessionAnnotations(session.annotations),
      scoreSnapshot,
    };
  };

  const getSessionState = async (params: { userId: string; sessionId: string }) => {
    const session = await parseSessionOrThrow(params.sessionId);
    assertSessionOwner(session, params.userId);
    assertGuestDailySession(session, params.userId);

    return {
      sessionId: params.sessionId,
      gridMask: session.gridMask,
      annotations: CrosswordSessionRepository.toPublicSessionAnnotations(session.annotations),
      timer: session.timer,
      userInput: toPersistedUserInput(session),
      powerUpsState: toPowerUpsState(session.powerUps),
      powerUpLetterCells: session.powerUpLetterCells,
      powerUpWordIndexes: session.powerUpWordIndexes,
      solutionGrid: session.status === "gave_up" ? session.gridSolution : null,
      annotationsWithAnswer: session.status === "gave_up"
        ? CrosswordSessionRepository.toAnswerSessionAnnotations(session.annotations)
        : null,
      ...toProgressPayload(session),
    };
  };

  return {
    checkWord,
    checkManual,
    powerupLetter,
    powerupWord,
    finalize,
    giveUp,
    getSessionState,
  };
};
