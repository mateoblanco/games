import { getORPCErrorMessage, getORPCErrorStatus, isConflictORPCError, isUnauthorizedORPCError } from "@/lib/orpc/client";
import { useOrpc } from "@/providers/OrpcProvider";
import { useUser } from "@/providers/UserProvider";
import { GameMode, PowerUp } from "@/store/atoms/common";
import {
  triviaDailyAtom,
  triviaThemedAtom,
  type TriviaBufferedEvent,
  TriviaFinishedGame,
  TriviaQuestion,
  TriviaScoreSnapshot,
} from "@/store/atoms/triviaAtom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useLocale } from "next-intl";
import { useCallback } from "react";
import { useAddErrorToast } from "./useAddErrorToast";
import { createDailyPlayKey, toUtcDateKey } from "@/store/atoms/commonCrosswordTypes";

type TriviaPowerUpsState = {
  bomb: { enabled: boolean; remaining: number };
  repeat: { enabled: boolean; remaining: number };
  skip: { enabled: boolean; remaining: number };
};

type TriviaSnapshotPayload = {
  sessionId: string;
  questions: Array<{
    id: string;
    question: string;
    answers: Array<{ id: string; answer: string }>;
    userAnswerId: string | null;
    userRepeatAnswerId: string | null;
    revealedCorrectAnswerId: string | null;
    hiddenAnswerIds: string[];
    timeUp: boolean;
    status: "idle" | "answered" | "timed_out" | "advancing";
    powerUp: "bomb" | "repeat" | "skip" | null;
    isResolved: boolean;
  }>;
  currentQuestionIndex: number;
  finishedGame: "finished" | "gave_up" | null;
  powerUpsState: TriviaPowerUpsState;
  scoreSnapshot: TriviaScoreSnapshot;
};

type OptimisticPowerUpToken = {
  questionId: string;
  previousQuestion: TriviaQuestion;
  previousPowerUps: PowerUp[];
};

const MAX_BUFFERED_GAME_EVENTS = 500;
const DAILY_DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const toFinishedGame = (value: "finished" | "gave_up" | null): TriviaFinishedGame | null => {
  if (value === "finished") return TriviaFinishedGame.FINISHED;
  if (value === "gave_up") return TriviaFinishedGame.GIVE_UP;
  return null;
};

const syncTriviaPowerUps = (powerUps: PowerUp[], powerUpsState: TriviaPowerUpsState) => {
  return powerUps.map((powerUp) => {
    if (powerUp.type === "bomb") {
      return {
        ...powerUp,
        active: powerUpsState.bomb.enabled,
        uses: powerUpsState.bomb.remaining,
      };
    }

    if (powerUp.type === "repeat") {
      return {
        ...powerUp,
        active: powerUpsState.repeat.enabled,
        uses: powerUpsState.repeat.remaining,
      };
    }

    if (powerUp.type === "skip") {
      return {
        ...powerUp,
        active: powerUpsState.skip.enabled,
        uses: powerUpsState.skip.remaining,
      };
    }

    return powerUp;
  });
};

const mapServerQuestion = (question: TriviaSnapshotPayload["questions"][number]): TriviaQuestion => {
  const sortedAnswers = [...question.answers].sort((answerA, answerB) =>
    answerA.answer.localeCompare(answerB.answer)
  );

  return {
    id: question.id,
    question: question.question,
    answers: sortedAnswers.map((answer) => ({
      ...answer,
      isCorrect: question.revealedCorrectAnswerId === answer.id,
    })),
    userAnswerId: question.userAnswerId,
    userRepeatAnswerId: question.userRepeatAnswerId,
    revealedCorrectAnswerId: question.revealedCorrectAnswerId,
    hiddenAnswerIds: question.hiddenAnswerIds,
    timeUp: question.timeUp,
    status: question.status,
    powerUp: question.powerUp,
    isResolved: question.isResolved,
  };
};

export const useTriviaQueries = () => {
  const [themedTriviaData, setThemedTriviaData] = useAtom(triviaThemedAtom);
  const [dailyTriviaData, setDailyTriviaData] = useAtom(triviaDailyAtom);
  const { refreshStats } = useUser();
  const { queryUtils, client } = useOrpc();
  const queryClient = useQueryClient();
  const locale = useLocale();
  const addErrorToast = useAddErrorToast();

  const resolveDailyDateKey = useCallback((dailyDate?: string): string => {
    if (dailyDate && DAILY_DATE_KEY_REGEX.test(dailyDate)) {
      return dailyDate;
    }

    return toUtcDateKey(new Date());
  }, []);

  const getSetTriviaData = useCallback((mode: GameMode) => {
    return mode === "daily" ? setDailyTriviaData : setThemedTriviaData;
  }, [setDailyTriviaData, setThemedTriviaData]);

  const getTriviaData = useCallback((mode: GameMode) => {
    return mode === "daily" ? dailyTriviaData : themedTriviaData;
  }, [dailyTriviaData, themedTriviaData]);

  const resolveModeBySessionId = useCallback((sessionId: string): GameMode => {
    return dailyTriviaData.sessionId === sessionId ? "daily" : "themed";
  }, [dailyTriviaData.sessionId]);

  const applyServerSnapshot = useCallback((params: {
    mode: GameMode;
    snapshot: TriviaSnapshotPayload;
    currentQuestionIndexOverride?: number;
    isSubmitting?: boolean;
    finishedGameOverride?: TriviaFinishedGame | null;
  }) => {
    const setTriviaData = getSetTriviaData(params.mode);
    setTriviaData((prev) => ({
      ...prev,
      sessionId: params.snapshot.sessionId,
      questions: params.snapshot.questions.map(mapServerQuestion),
      currentQuestionIndex: params.currentQuestionIndexOverride ?? params.snapshot.currentQuestionIndex,
      isSubmitting: params.isSubmitting ?? prev.isSubmitting,
      finishedGame: params.finishedGameOverride ?? toFinishedGame(params.snapshot.finishedGame),
      scoreSnapshot: params.snapshot.scoreSnapshot,
      gameConfig: {
        ...prev.gameConfig,
        powerUps: syncTriviaPowerUps(prev.gameConfig.powerUps, params.snapshot.powerUpsState),
      },
    }));
  }, [getSetTriviaData]);

  const setTriviaSubmitting = useCallback((mode: GameMode, isSubmitting: boolean) => {
    const setTriviaData = getSetTriviaData(mode);
    setTriviaData((prev) => ({
      ...prev,
      isSubmitting,
    }));
  }, [getSetTriviaData]);

  const appendLocalEvent = useCallback((mode: GameMode, event: TriviaBufferedEvent): TriviaBufferedEvent[] => {
    const setTriviaData = getSetTriviaData(mode);
    let nextEvents: TriviaBufferedEvent[] = [];

    setTriviaData((prev) => {
      nextEvents = [...prev.localEvents, event].slice(-MAX_BUFFERED_GAME_EVENTS);
      return {
        ...prev,
        localEvents: nextEvents,
      };
    });

    return nextEvents;
  }, [getSetTriviaData]);

  const clearLocalEvents = useCallback((mode: GameMode) => {
    const setTriviaData = getSetTriviaData(mode);
    setTriviaData((prev) => ({
      ...prev,
      localEvents: [],
    }));
  }, [getSetTriviaData]);

  const markDailyAsPlayed = useCallback((mode: GameMode) => {
    if (mode !== "daily") return;

    const setTriviaData = getSetTriviaData(mode);
    setTriviaData((prev) => ({
      ...prev,
      dailyPlayedByDateLocale: {
        ...prev.dailyPlayedByDateLocale,
        [createDailyPlayKey(locale, prev.selectedDailyDate ?? toUtcDateKey(new Date()))]: true,
      },
      dailyAlreadyPlayed: true,
    }));
  }, [getSetTriviaData, locale]);

  const startOptimisticPowerUp = useCallback((params: {
    mode: GameMode;
    questionId: string;
    powerUp: "bomb" | "repeat";
  }): OptimisticPowerUpToken | null => {
    let token: OptimisticPowerUpToken | null = null;
    const setTriviaData = getSetTriviaData(params.mode);

    setTriviaData((prev) => {
      const questionIndex = prev.questions.findIndex((question) => question.id === params.questionId);
      if (questionIndex === -1) return prev;

      const question = prev.questions[questionIndex];
      if (question.isResolved) return prev;
      if (question.powerUp && question.powerUp !== params.powerUp) return prev;

      const powerUpConfig = prev.gameConfig.powerUps.find((powerUp) => powerUp.type === params.powerUp);
      if (!powerUpConfig || powerUpConfig.uses <= 0 || !powerUpConfig.active) return prev;

      let nextQuestion = question;
      if (params.powerUp === "bomb") {
        token = {
          questionId: params.questionId,
          previousQuestion: question,
          previousPowerUps: prev.gameConfig.powerUps,
        };

        nextQuestion = {
          ...question,
          powerUp: "bomb",
        };
      } else {
        token = {
          questionId: params.questionId,
          previousQuestion: question,
          previousPowerUps: prev.gameConfig.powerUps,
        };

        nextQuestion = {
          ...question,
          powerUp: "repeat",
        };
      }

      const nextQuestions = [...prev.questions];
      nextQuestions[questionIndex] = nextQuestion;

      return {
        ...prev,
        questions: nextQuestions,
        gameConfig: {
          ...prev.gameConfig,
          powerUps: prev.gameConfig.powerUps.map((powerUp) =>
            powerUp.type === params.powerUp
              ? { ...powerUp, uses: Math.max(powerUp.uses - 1, 0) }
              : powerUp
          ),
        },
      };
    });

    return token;
  }, [getSetTriviaData]);

  const rollbackOptimisticPowerUp = useCallback((params: {
    mode: GameMode;
    token: OptimisticPowerUpToken;
  }) => {
    const setTriviaData = getSetTriviaData(params.mode);

    setTriviaData((prev) => {
      const questionIndex = prev.questions.findIndex((question) => question.id === params.token.questionId);
      if (questionIndex === -1) return prev;

      const nextQuestions = [...prev.questions];
      nextQuestions[questionIndex] = params.token.previousQuestion;

      return {
        ...prev,
        questions: nextQuestions,
        gameConfig: {
          ...prev.gameConfig,
          powerUps: params.token.previousPowerUps,
        },
      };
    });
  }, [getSetTriviaData]);

  const handleError = useCallback((error: unknown, source: string) => {
    const status = getORPCErrorStatus(error);
    console.error(`${source} failed`, { status, error });
    addErrorToast();
  }, [addErrorToast]);

  const {
    mutateAsync: mutateThemedAsync,
    isPending: themedIsPending,
    error: themedError,
  } = useMutation({
    ...queryUtils.themedTrivia.mutationOptions({ mutationKey: ["fetchThemedTrivia", locale] }),
    mutationKey: ["fetchThemedTrivia", locale],
    onSuccess: (data) => {
      setThemedTriviaData((prev) => ({
        ...prev,
        topic: prev.topic,
        sessionId: data.sessionId,
        localEvents: [],
        questions: data.questions.map(mapServerQuestion),
        currentQuestionIndex: data.currentQuestionIndex,
        isSubmitting: false,
        finishedGame: toFinishedGame(data.finishedGame),
        scoreSnapshot: data.scoreSnapshot,
        gameConfig: {
          ...prev.gameConfig,
          powerUps: syncTriviaPowerUps(prev.gameConfig.powerUps, data.powerUpsState),
        },
      }));
      queryClient.invalidateQueries({ queryKey: ["fetchThemedTrivia"] });
    },
    onError: (error) => {
      if (isUnauthorizedORPCError(error)) {
        console.error("Unauthorized request when trying to generate themed trivia.");
      } else {
        console.error(error);
      }
      addErrorToast();
    },
  });

  const {
    mutateAsync: mutateDailyAsync,
    isPending: dailyIsPending,
    error: dailyError,
  } = useMutation({
    ...queryUtils.dailyTrivia.mutationOptions({ mutationKey: ["fetchDailyTrivia", locale] }),
    mutationKey: ["fetchDailyTrivia", locale],
    onSuccess: (data, variables) => {
      const selectedDailyDate = resolveDailyDateKey(variables.dailyDate);
      const dailyPlayKey = createDailyPlayKey(locale, selectedDailyDate);
      setDailyTriviaData((prev) => ({
        ...prev,
        dailyAlreadyPlayed: false,
        selectedDailyDate,
        dailyPlayedByDateLocale: {
          ...prev.dailyPlayedByDateLocale,
          [dailyPlayKey]: false,
        },
        sessionId: data.sessionId,
        localEvents: [],
        questions: data.questions.map(mapServerQuestion),
        currentQuestionIndex: data.currentQuestionIndex,
        isSubmitting: false,
        finishedGame: toFinishedGame(data.finishedGame),
        scoreSnapshot: data.scoreSnapshot,
        gameConfig: {
          ...prev.gameConfig,
          powerUps: syncTriviaPowerUps(prev.gameConfig.powerUps, data.powerUpsState),
        },
      }));
      queryClient.invalidateQueries({ queryKey: ["fetchDailyTrivia"] });
    },
    onError: (error, variables) => {
      if (isConflictORPCError(error) && getORPCErrorMessage(error) === "DAILY_ALREADY_PLAYED") {
        const selectedDailyDate = resolveDailyDateKey(variables.dailyDate);
        const dailyPlayKey = createDailyPlayKey(locale, selectedDailyDate);
        setDailyTriviaData((prev) => ({
          ...prev,
          selectedDailyDate,
          dailyPlayedByDateLocale: {
            ...prev.dailyPlayedByDateLocale,
            [dailyPlayKey]: true,
          },
          dailyAlreadyPlayed: true,
        }));
        return;
      }

      if (isUnauthorizedORPCError(error)) {
        console.error("Unauthorized request when trying to generate daily trivia.");
      } else {
        console.error(error);
      }
      addErrorToast();
    },
  });

  const { mutateAsync: mutateSubmitAnswerAsync, isPending: submitAnswerIsPending } = useMutation({
    mutationFn: async (variables: {
      sessionId: string;
      questionId: string;
      answerId: string;
    }) => {
      return client.triviaSubmitAnswer(variables);
    },
    onError: (error) => {
      handleError(error, "Trivia submit answer");
    },
  });

  const { mutateAsync: mutateApplyPowerUpAsync, isPending: applyPowerUpIsPending } = useMutation({
    mutationFn: async (variables: {
      sessionId: string;
      questionId: string;
      powerUp: "bomb" | "repeat" | "skip";
    }) => {
      return client.triviaApplyPowerup(variables);
    },
    onError: (error) => {
      handleError(error, "Trivia apply power-up");
    },
  });

  const { mutateAsync: mutateTimeoutQuestionAsync, isPending: timeoutQuestionIsPending } = useMutation({
    mutationFn: async (variables: {
      sessionId: string;
      questionId: string;
    }) => {
      return client.triviaTimeoutQuestion(variables);
    },
    onError: (error) => {
      handleError(error, "Trivia timeout question");
    },
  });

  const { mutateAsync: mutateGiveUpAsync, isPending: giveUpIsPending } = useMutation({
    mutationFn: async (variables: { sessionId: string; events: TriviaBufferedEvent[] }) => {
      return client.triviaGiveUp(variables);
    },
    onError: (error) => {
      handleError(error, "Trivia give up");
    },
  });

  const { mutateAsync: mutateFinalizeAsync, isPending: finalizeIsPending } = useMutation({
    mutationFn: async (variables: { sessionId: string; events: TriviaBufferedEvent[] }) => {
      return client.triviaFinalize(variables);
    },
    onError: (error) => {
      handleError(error, "Trivia finalize");
    },
  });

  const onGenerateThemedTrivia = useCallback(async () => {
    await mutateThemedAsync({
      topic: themedTriviaData.topic,
      difficulty: themedTriviaData.difficulty,
      locale,
      powerUps: {
        bomb: {
          enabled: themedTriviaData.gameConfig.powerUps.some((powerUp) => powerUp.type === "bomb" && powerUp.active),
          remaining: themedTriviaData.gameConfig.powerUps.find((powerUp) => powerUp.type === "bomb")?.uses ?? 0,
        },
        repeat: {
          enabled: themedTriviaData.gameConfig.powerUps.some((powerUp) => powerUp.type === "repeat" && powerUp.active),
          remaining: themedTriviaData.gameConfig.powerUps.find((powerUp) => powerUp.type === "repeat")?.uses ?? 0,
        },
        skip: {
          enabled: themedTriviaData.gameConfig.powerUps.some((powerUp) => powerUp.type === "skip" && powerUp.active),
          remaining: themedTriviaData.gameConfig.powerUps.find((powerUp) => powerUp.type === "skip")?.uses ?? 0,
        },
      },
    });
  }, [locale, mutateThemedAsync, themedTriviaData.difficulty, themedTriviaData.gameConfig.powerUps, themedTriviaData.topic]);

  const onGetDailyTrivia = useCallback(async (dailyDate?: string) => {
    await mutateDailyAsync({
      locale,
      dailyDate,
      powerUps: {
        bomb: {
          enabled: dailyTriviaData.gameConfig.powerUps.some((powerUp) => powerUp.type === "bomb" && powerUp.active),
          remaining: dailyTriviaData.gameConfig.powerUps.find((powerUp) => powerUp.type === "bomb")?.uses ?? 0,
        },
        repeat: {
          enabled: dailyTriviaData.gameConfig.powerUps.some((powerUp) => powerUp.type === "repeat" && powerUp.active),
          remaining: dailyTriviaData.gameConfig.powerUps.find((powerUp) => powerUp.type === "repeat")?.uses ?? 0,
        },
        skip: {
          enabled: dailyTriviaData.gameConfig.powerUps.some((powerUp) => powerUp.type === "skip" && powerUp.active),
          remaining: dailyTriviaData.gameConfig.powerUps.find((powerUp) => powerUp.type === "skip")?.uses ?? 0,
        },
      },
    });
  }, [dailyTriviaData.gameConfig.powerUps, locale, mutateDailyAsync]);

  const submitAnswer = useCallback(async (params: {
    sessionId: string;
    questionId: string;
    answerId: string;
  }) => {
    const mode = resolveModeBySessionId(params.sessionId);
    const response = await mutateSubmitAnswerAsync(params);

    const nextEvents = appendLocalEvent(mode, {
      eventType: "ANSWER_SUBMITTED",
      eventAt: new Date().toISOString(),
      payload: {
        questionId: params.questionId,
        answerId: params.answerId,
        isCorrect: response.isCorrect,
      },
    });

    if (response.finishedGame === "finished") {
      await mutateFinalizeAsync({
        sessionId: params.sessionId,
        events: nextEvents,
      });
      markDailyAsPlayed(mode);
      clearLocalEvents(mode);
      await refreshStats();
    }

    return response;
  }, [appendLocalEvent, clearLocalEvents, markDailyAsPlayed, mutateFinalizeAsync, mutateSubmitAnswerAsync, refreshStats, resolveModeBySessionId]);

  const applyPowerUp = useCallback(async (params: {
    sessionId: string;
    questionId: string;
    powerUp: "bomb" | "repeat" | "skip";
  }) => {
    const mode = resolveModeBySessionId(params.sessionId);
    const response = await mutateApplyPowerUpAsync(params);

    const nextEvents = appendLocalEvent(mode, {
      eventType: "POWERUP_USED",
      eventAt: new Date().toISOString(),
      payload: {
        questionId: params.questionId,
        powerUp: params.powerUp,
      },
    });

    if (response.finishedGame === "finished") {
      await mutateFinalizeAsync({
        sessionId: params.sessionId,
        events: nextEvents,
      });
      markDailyAsPlayed(mode);
      clearLocalEvents(mode);
      await refreshStats();
    }

    return response;
  }, [appendLocalEvent, clearLocalEvents, markDailyAsPlayed, mutateApplyPowerUpAsync, mutateFinalizeAsync, refreshStats, resolveModeBySessionId]);

  const timeoutQuestion = useCallback(async (params: {
    sessionId: string;
    questionId: string;
  }) => {
    const mode = resolveModeBySessionId(params.sessionId);
    const response = await mutateTimeoutQuestionAsync(params);

    const nextEvents = appendLocalEvent(mode, {
      eventType: "QUESTION_TIMEOUT",
      eventAt: new Date().toISOString(),
      payload: {
        questionId: params.questionId,
      },
    });

    if (response.finishedGame === "finished") {
      await mutateFinalizeAsync({
        sessionId: params.sessionId,
        events: nextEvents,
      });
      markDailyAsPlayed(mode);
      clearLocalEvents(mode);
      await refreshStats();
    }

    return response;
  }, [appendLocalEvent, clearLocalEvents, markDailyAsPlayed, mutateFinalizeAsync, mutateTimeoutQuestionAsync, refreshStats, resolveModeBySessionId]);

  const giveUp = useCallback(async (params: { sessionId: string }) => {
    const mode = resolveModeBySessionId(params.sessionId);
    const response = await mutateGiveUpAsync({
      sessionId: params.sessionId,
      events: getTriviaData(mode).localEvents,
    });
    markDailyAsPlayed(mode);
    clearLocalEvents(mode);
    await refreshStats();
    return response;
  }, [clearLocalEvents, getTriviaData, markDailyAsPlayed, mutateGiveUpAsync, refreshStats, resolveModeBySessionId]);

  const isActionPending =
    submitAnswerIsPending || applyPowerUpIsPending || timeoutQuestionIsPending || giveUpIsPending || finalizeIsPending;

  return {
    themed: {
      isLoading: themedIsPending,
      onGenerate: onGenerateThemedTrivia,
      error: themedError,
    },
    daily: {
      isLoading: dailyIsPending,
      onGetDaily: onGetDailyTrivia,
      error: dailyError,
    },
    triviaActions: {
      applyServerSnapshot,
      setTriviaSubmitting,
      startOptimisticPowerUp,
      rollbackOptimisticPowerUp,
      submitAnswer,
      applyPowerUp,
      timeoutQuestion,
      giveUp,
      isActionPending,
    },
  };
};
