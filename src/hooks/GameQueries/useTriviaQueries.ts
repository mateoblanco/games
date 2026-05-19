import {
  getORPCErrorCode,
  getORPCErrorPayload,
  getORPCErrorStatus,
  resolveErrorPresentation,
} from "@/lib/api-errors";
import {
  clearPreparedTriviaState,
  writePreparedTriviaState,
} from "@/lib/prepared-themed-game";
import { useOrpc } from "@/providers/OrpcProvider";
import { useUser } from "@/providers/UserProvider";
import { GameMode, GameType, PowerUp, TimerMode } from "@/store/atoms/common";
import {
  triviaDailyAtom,
  triviaPublicAtom,
  triviaThemedAtom,
  type TriviaBufferedEvent,
  TriviaFinishedGame,
  TriviaQuestion,
  TriviaScoreSnapshot,
} from "@/store/atoms/triviaAtom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useCallback, useEffect, useRef } from "react";
import { useAddErrorToast } from "./useAddErrorToast";
import { createDailyPlayKey, toUtcDateKey } from "@/store/atoms/commonCrosswordTypes";
import { TopicCategory } from "@/server/logic/types";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

type TriviaPowerUpsState = {
  bomb: { enabled: boolean; remaining: number };
  repeat: { enabled: boolean; remaining: number };
  skip: { enabled: boolean; remaining: number };
};

type TriviaSnapshotPayload = {
  sessionId: string;
  questions: Array<{
    id: string;
    category: TopicCategory | null;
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
  timer: {
    active: boolean;
    mode: "countdown";
    seconds: number;
  };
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

const isAbortError = (error: unknown): boolean => {
  if (error instanceof DOMException) {
    return error.name === "AbortError";
  }

  if (error instanceof Error) {
    return error.name === "AbortError" || error.message === "This operation was aborted";
  }

  return false;
};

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

const toTriviaPowerUpsRequest = (powerUps: PowerUp[]) => ({
  bomb: {
    enabled: powerUps.some((powerUp) => powerUp.type === "bomb" && powerUp.active),
    remaining: powerUps.find((powerUp) => powerUp.type === "bomb")?.uses ?? 0,
  },
  repeat: {
    enabled: powerUps.some((powerUp) => powerUp.type === "repeat" && powerUp.active),
    remaining: powerUps.find((powerUp) => powerUp.type === "repeat")?.uses ?? 0,
  },
  skip: {
    enabled: powerUps.some((powerUp) => powerUp.type === "skip" && powerUp.active),
    remaining: powerUps.find((powerUp) => powerUp.type === "skip")?.uses ?? 0,
  },
});

const mapServerQuestion = (question: TriviaSnapshotPayload["questions"][number]): TriviaQuestion => {
  const sortedAnswers = [...question.answers].sort((answerA, answerB) =>
    answerA.answer.localeCompare(answerB.answer)
  );

  return {
    id: question.id,
    category: question.category,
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
  const [publicTriviaData, setPublicTriviaData] = useAtom(triviaPublicAtom);
  const user = useUser();
  const { refreshStats } = user;
  const { client } = useOrpc();
  const queryClient = useQueryClient();
  const addErrorToast = useAddErrorToast();
  const themedRequestControllerRef = useRef<AbortController | null>(null);
  const dailyRequestControllerRef = useRef<AbortController | null>(null);
  const previousPreparedTokenRef = useRef<string | null>(null);
  const cancelPreparedThemedRef = useRef<((preparedToken: string) => void) | null>(null);

  useEffect(() => {
    if (!themedTriviaData.preparedToken) {
      clearPreparedTriviaState();
      return;
    }

    writePreparedTriviaState({
      preparedToken: themedTriviaData.preparedToken,
      topic: themedTriviaData.topic,
      language: themedTriviaData.language,
      difficulty: themedTriviaData.difficulty,
      gameConfig: themedTriviaData.gameConfig,
    });
  }, [
    themedTriviaData.preparedToken,
    themedTriviaData.topic,
    themedTriviaData.language,
    themedTriviaData.difficulty,
    themedTriviaData.gameConfig,
  ]);

  useEffect(() => {
    if (user.isAuthenticated || !user.dailyStatusLoaded) {
      return;
    }

    if (user.guestThemedTrial.available) {
      return;
    }

    clearPreparedTriviaState();
    setThemedTriviaData((prev) => (
      prev.preparedToken
        ? { ...prev, preparedToken: null }
        : prev
    ));
  }, [
    setThemedTriviaData,
    user.dailyStatusLoaded,
    user.guestThemedTrial.available,
    user.isAuthenticated,
  ]);

  const resolveDailyDateKey = useCallback((dailyDate?: string): string => {
    if (dailyDate && DAILY_DATE_KEY_REGEX.test(dailyDate)) {
      return dailyDate;
    }

    return toUtcDateKey(new Date());
  }, []);

  const getSetTriviaData = useCallback((mode: GameMode) => {
    if (mode === "daily") {
      return setDailyTriviaData;
    }
    if (mode === "public") {
      return setPublicTriviaData;
    }
    return setThemedTriviaData;
  }, [setDailyTriviaData, setPublicTriviaData, setThemedTriviaData]);

  const getTriviaData = useCallback((mode: GameMode) => {
    if (mode === "daily") {
      return dailyTriviaData;
    }
    if (mode === "public") {
      return publicTriviaData;
    }
    return themedTriviaData;
  }, [dailyTriviaData, publicTriviaData, themedTriviaData]);

  const resolveModeBySessionId = useCallback((sessionId: string): GameMode => {
    if (dailyTriviaData.sessionId === sessionId) {
      return "daily";
    }
    if (publicTriviaData.sessionId === sessionId) {
      return "public";
    }
    return "themed";
  }, [dailyTriviaData.sessionId, publicTriviaData.sessionId]);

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
        timer: {
          active: params.snapshot.timer.active,
          mode: TimerMode.COUNTDOWN,
          seconds: params.snapshot.timer.seconds,
        },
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
        [createDailyPlayKey(prev.language, prev.selectedDailyDate ?? toUtcDateKey(new Date()))]: true,
      },
      dailyAlreadyPlayed: true,
    }));
  }, [getSetTriviaData]);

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
    const payload = getORPCErrorPayload(error);
    const presentation = resolveErrorPresentation({
      code: payload?.code ?? getORPCErrorCode(error),
      source,
      status,
    });
    console.error(`${source} failed`, { status, code: payload?.code, message: payload?.message, error });

    if (presentation.action === "toast") {
      addErrorToast(presentation.descriptionKey);
    }

    return presentation;
  }, [addErrorToast]);

  const {
    mutateAsync: mutateThemedAsync,
    isPending: themedIsPending,
    error: themedError,
  } = useMutation({
    mutationFn: async (variables: {
      topic: string;
      difficulty: typeof themedTriviaData.difficulty;
      locale: string;
    }) => {
      themedRequestControllerRef.current?.abort();
      const controller = new AbortController();
      themedRequestControllerRef.current = controller;

      try {
        return await client.themedTrivia(variables, { signal: controller.signal });
      } finally {
        if (themedRequestControllerRef.current === controller) {
          themedRequestControllerRef.current = null;
        }
      }
    },
    mutationKey: ["fetchThemedTrivia", themedTriviaData.language],
    onSuccess: (data) => {
      setThemedTriviaData((prev) => ({
        ...prev,
        preparedToken: data.preparedToken,
        sessionId: null,
        localEvents: [],
        questions: [],
        currentQuestionIndex: 0,
        isSubmitting: false,
        finishedGame: null,
      }));
      void refreshStats();
      queryClient.invalidateQueries({ queryKey: ["fetchThemedTrivia"] });
    },
    onError: (error) => {
      if (isAbortError(error)) {
        return;
      }
      const presentation = handleError(error, "Generate themed trivia");
      if (
        presentation.code === "PLAN_LIMIT_REACHED"
        || presentation.code === "GUEST_THEMED_TRIAL_EXHAUSTED"
        || presentation.code === "GAME_PREPARING"
      ) {
        void refreshStats();
      }
    },
  });

  const {
    mutateAsync: mutateThemedStartAsync,
    isPending: themedStartIsPending,
  } = useMutation({
    mutationFn: async (variables: {
      preparedToken: string;
      timer: {
        active: boolean;
        mode: "countdown";
        seconds: number;
      };
      powerUps: {
        bomb: { enabled: boolean; remaining: number };
        repeat: { enabled: boolean; remaining: number };
        skip: { enabled: boolean; remaining: number };
      };
    }) => client.themedTriviaStart(variables),
    onSuccess: (data) => {
      clearPreparedTriviaState();
      setThemedTriviaData((prev) => ({
        ...prev,
        preparedToken: null,
        sessionId: data.sessionId,
        localEvents: [],
        questions: data.questions.map(mapServerQuestion),
        currentQuestionIndex: data.currentQuestionIndex,
        isSubmitting: false,
        finishedGame: toFinishedGame(data.finishedGame),
        scoreSnapshot: data.scoreSnapshot,
        gameConfig: {
          ...prev.gameConfig,
          timer: {
            active: data.timer.active,
            mode: TimerMode.COUNTDOWN,
            seconds: data.timer.seconds,
          },
          powerUps: syncTriviaPowerUps(prev.gameConfig.powerUps, data.powerUpsState),
        },
      }));
      if (!user.isAuthenticated) {
        void trackEvent({
          eventName: "GuestThemedTrialStarted",
          gameType: GameType.TRIVIA,
          topic: themedTriviaData.topic,
          difficulty: themedTriviaData.difficulty,
          language: themedTriviaData.language,
        });
      }
      void refreshStats();
    },
    onError: (error) => {
      const presentation = handleError(error, "Start themed trivia");

      if (presentation.code === "PREPARED_GAME_EXPIRED") {
        clearPreparedTriviaState();
        setThemedTriviaData((prev) => ({
          ...prev,
          preparedToken: null,
          sessionId: null,
          localEvents: [],
          questions: [],
          currentQuestionIndex: 0,
          isSubmitting: false,
          finishedGame: null,
        }));
      }

      if (
        presentation.code === "PREPARED_GAME_EXPIRED"
        || presentation.code === "GUEST_THEMED_TRIAL_EXHAUSTED"
      ) {
        void refreshStats();
      }
    },
  });

  const { mutateAsync: mutateThemedCancelAsync } = useMutation({
    mutationFn: async (variables: { preparedToken: string }) => client.themedTriviaCancel(variables),
    onSuccess: () => {
      void refreshStats();
    },
    onError: (error) => {
      console.error("Cancel themed trivia failed", error);
    },
  });

  cancelPreparedThemedRef.current = (preparedToken: string) => {
    void mutateThemedCancelAsync({ preparedToken });
  };

  useEffect(() => {
    const previousPreparedToken = previousPreparedTokenRef.current;
    previousPreparedTokenRef.current = themedTriviaData.preparedToken;

    if (
      previousPreparedToken
      && !themedTriviaData.preparedToken
      && !themedTriviaData.sessionId
    ) {
      cancelPreparedThemedRef.current?.(previousPreparedToken);
    }
  }, [themedTriviaData.preparedToken, themedTriviaData.sessionId]);

  const {
    mutateAsync: mutateStarterAsync,
    isPending: starterIsPending,
  } = useMutation({
    mutationFn: async (variables: {
      slug: string;
      locale: string;
      topic: string;
      difficulty: typeof themedTriviaData.difficulty;
      powerUps: {
        bomb: { enabled: boolean; remaining: number };
        repeat: { enabled: boolean; remaining: number };
        skip: { enabled: boolean; remaining: number };
      };
    }) => {
      return client.starterTrivia({
        slug: variables.slug,
        locale: variables.locale,
        powerUps: variables.powerUps,
      });
    },
    mutationKey: ["fetchStarterTrivia", themedTriviaData.language],
    onSuccess: (data, variables) => {
      setThemedTriviaData((prev) => ({
        ...prev,
        topic: variables.topic,
        difficulty: variables.difficulty,
        language: variables.locale,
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
    },
    onError: (error) => {
      handleError(error, "Generate starter trivia");
    },
  });

  const {
    mutateAsync: mutateDailyAsync,
    isPending: dailyIsPending,
    error: dailyError,
  } = useMutation({
    mutationFn: async (variables: {
      locale: string;
      dailyDate?: string;
    }) => {
      dailyRequestControllerRef.current?.abort();
      const controller = new AbortController();
      dailyRequestControllerRef.current = controller;

      try {
        return await client.dailyTrivia(variables, { signal: controller.signal });
      } finally {
        if (dailyRequestControllerRef.current === controller) {
          dailyRequestControllerRef.current = null;
        }
      }
    },
    mutationKey: ["fetchDailyTrivia", dailyTriviaData.language],
    onMutate: (variables) => {
      const selectedDailyDate = resolveDailyDateKey(variables.dailyDate);
      setDailyTriviaData((prev) => ({
        ...prev,
        selectedDailyDate,
        dailyAvailability: "unknown",
        dailyGameSelected: true,
        preparedToken: null,
      }));
    },
    onSuccess: (data, variables) => {
      const selectedDailyDate = resolveDailyDateKey(variables.dailyDate);
      const dailyPlayKey = createDailyPlayKey(dailyTriviaData.language, selectedDailyDate);

      if (!data.available) {
        setDailyTriviaData((prev) => ({
          ...prev,
          preparedToken: null,
          sessionId: null,
          questions: [],
          currentQuestionIndex: 0,
          finishedGame: null,
          isSubmitting: false,
          scoreSnapshot: {
            correctAnswers: 0,
            totalQuestions: 0,
            points: 0,
            result: "0/0",
            medal: null,
            powerUpsUsed: 0,
          },
          localEvents: [],
          dailyAlreadyPlayed: false,
          dailyAvailability: "unavailable",
          dailyGameSelected: false,
          selectedDailyDate,
          dailyPlayedByDateLocale: {
            ...prev.dailyPlayedByDateLocale,
            [dailyPlayKey]: false,
          },
        }));
        return;
      }

      setDailyTriviaData((prev) => ({
        ...prev,
        preparedToken: null,
        dailyAlreadyPlayed: false,
        dailyAvailability: "available",
        dailyGameSelected: true,
        selectedDailyDate,
        difficulty: data.difficulty ?? prev.difficulty,
        dailyPlayedByDateLocale: {
          ...prev.dailyPlayedByDateLocale,
          [dailyPlayKey]: false,
        },
        sessionId: null,
        localEvents: [],
        questions: [],
        currentQuestionIndex: 0,
        isSubmitting: false,
        finishedGame: null,
      }));
      queryClient.invalidateQueries({ queryKey: ["fetchDailyTrivia"] });
    },
    onError: (error, variables) => {
      if (isAbortError(error)) {
        return;
      }

      const errorCode = getORPCErrorCode(error);

      if (errorCode === "DAILY_ALREADY_PLAYED") {
        const selectedDailyDate = resolveDailyDateKey(variables.dailyDate);
        const dailyPlayKey = createDailyPlayKey(dailyTriviaData.language, selectedDailyDate);
        setDailyTriviaData((prev) => ({
          ...prev,
          selectedDailyDate,
          dailyAvailability: "available",
          dailyGameSelected: false,
          dailyPlayedByDateLocale: {
            ...prev.dailyPlayedByDateLocale,
            [dailyPlayKey]: true,
          },
          dailyAlreadyPlayed: true,
        }));
        return;
      }

      setDailyTriviaData((prev) => ({
        ...prev,
        dailyGameSelected: false,
      }));
      handleError(error, "Generate daily trivia");
    },
  });

  const {
    mutateAsync: mutateDailyStartAsync,
    isPending: dailyStartIsPending,
  } = useMutation({
    mutationFn: async (variables: {
      locale: string;
      dailyDate?: string;
      timer: {
        active: boolean;
        mode: "countdown";
        seconds: number;
      };
      powerUps: {
        bomb: { enabled: boolean; remaining: number };
        repeat: { enabled: boolean; remaining: number };
        skip: { enabled: boolean; remaining: number };
      };
    }) => client.dailyTriviaStart(variables),
    onSuccess: (data) => {
      const dailyPlayKey = createDailyPlayKey(data.locale, data.dailyDate);
      setDailyTriviaData((prev) => ({
        ...prev,
        preparedToken: null,
        sessionId: data.sessionId,
        localEvents: [],
        questions: data.questions.map(mapServerQuestion),
        currentQuestionIndex: data.currentQuestionIndex,
        isSubmitting: false,
        finishedGame: toFinishedGame(data.finishedGame),
        scoreSnapshot: data.scoreSnapshot,
        difficulty: data.difficulty ?? prev.difficulty,
        selectedDailyDate: data.dailyDate,
        dailyAvailability: "available",
        dailyGameSelected: true,
        dailyAlreadyPlayed: true,
        dailyPlayedByDateLocale: {
          ...prev.dailyPlayedByDateLocale,
          [dailyPlayKey]: true,
        },
        gameConfig: {
          ...prev.gameConfig,
          timer: {
            active: data.timer.active,
            mode: TimerMode.COUNTDOWN,
            seconds: data.timer.seconds,
          },
          powerUps: syncTriviaPowerUps(prev.gameConfig.powerUps, data.powerUpsState),
        },
      }));
    },
    onError: (error) => {
      if (getORPCErrorCode(error) === "DAILY_ALREADY_PLAYED") {
        setDailyTriviaData((prev) => ({
          ...prev,
          dailyGameSelected: false,
        }));
        markDailyAsPlayed("daily");
        return;
      }
      handleError(error, "Start daily trivia");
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
    try {
      await mutateThemedAsync({
        topic: themedTriviaData.topic,
        difficulty: themedTriviaData.difficulty,
        locale: themedTriviaData.language,
      });
    } catch (error) {
      if (!isAbortError(error)) {
        throw error;
      }
    }
  }, [mutateThemedAsync, themedTriviaData.difficulty, themedTriviaData.language, themedTriviaData.topic]);

  const onStartThemedTrivia = useCallback(async () => {
    if (!themedTriviaData.preparedToken) {
      return null;
    }

    return mutateThemedStartAsync({
      preparedToken: themedTriviaData.preparedToken,
      timer: {
        active: themedTriviaData.gameConfig.timer.active,
        mode: "countdown",
        seconds: themedTriviaData.gameConfig.timer.mode === TimerMode.COUNTDOWN
          ? themedTriviaData.gameConfig.timer.seconds
          : 20,
      },
      powerUps: toTriviaPowerUpsRequest(themedTriviaData.gameConfig.powerUps),
    });
  }, [mutateThemedStartAsync, themedTriviaData]);

  const onGetDailyTrivia = useCallback(async (dailyDate?: string) => {
    try {
      await mutateDailyAsync({
        locale: dailyTriviaData.language,
        dailyDate,
      });
    } catch (error) {
      if (!isAbortError(error)) {
        throw error;
      }
    }
  }, [dailyTriviaData.language, mutateDailyAsync]);

  const onStartDailyTrivia = useCallback(async () => {
    return mutateDailyStartAsync({
      locale: dailyTriviaData.language,
      dailyDate: dailyTriviaData.selectedDailyDate ?? undefined,
      timer: {
        active: dailyTriviaData.gameConfig.timer.active,
        mode: "countdown",
        seconds: dailyTriviaData.gameConfig.timer.mode === TimerMode.COUNTDOWN
          ? dailyTriviaData.gameConfig.timer.seconds
          : 20,
      },
      powerUps: toTriviaPowerUpsRequest(dailyTriviaData.gameConfig.powerUps),
    });
  }, [dailyTriviaData.gameConfig.powerUps, dailyTriviaData.gameConfig.timer, dailyTriviaData.language, dailyTriviaData.selectedDailyDate, mutateDailyStartAsync]);

  const onGetStarterTrivia = useCallback(async (params: {
    slug: string;
    locale: string;
    topic: string;
    difficulty: typeof themedTriviaData.difficulty;
  }) => {
    setThemedTriviaData((prev) => ({
      ...prev,
      topic: params.topic,
      difficulty: params.difficulty,
      language: params.locale,
    }));

    await mutateStarterAsync({
      slug: params.slug,
      locale: params.locale,
      topic: params.topic,
      difficulty: params.difficulty,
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
  }, [mutateStarterAsync, setThemedTriviaData, themedTriviaData]);

  const cancelThemedRequest = useCallback(() => {
    themedRequestControllerRef.current?.abort();
    themedRequestControllerRef.current = null;

    if (themedTriviaData.preparedToken) {
      void mutateThemedCancelAsync({
        preparedToken: themedTriviaData.preparedToken,
      });
    }
  }, [mutateThemedCancelAsync, themedTriviaData.preparedToken]);

  const cancelDailyRequest = useCallback(() => {
    dailyRequestControllerRef.current?.abort();
    dailyRequestControllerRef.current = null;
  }, []);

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
      if (mode !== "public") {
        await refreshStats();
      }
    } else if (mode === "themed") {
      void refreshStats();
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
      if (mode !== "public") {
        await refreshStats();
      }
    } else if (mode === "themed") {
      void refreshStats();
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
      if (mode !== "public") {
        await refreshStats();
      }
    } else if (mode === "themed") {
      void refreshStats();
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
    if (mode !== "public") {
      await refreshStats();
    }
    return response;
  }, [clearLocalEvents, getTriviaData, markDailyAsPlayed, mutateGiveUpAsync, refreshStats, resolveModeBySessionId]);

  const isActionPending =
    submitAnswerIsPending || applyPowerUpIsPending || timeoutQuestionIsPending || giveUpIsPending || finalizeIsPending;

  return {
    themed: {
      isLoading: themedIsPending || starterIsPending,
      isStarting: themedStartIsPending,
      onGenerate: onGenerateThemedTrivia,
      onStart: onStartThemedTrivia,
      onGetStarter: onGetStarterTrivia,
      cancel: cancelThemedRequest,
      error: themedError,
    },
    daily: {
      isLoading: dailyIsPending,
      isStarting: dailyStartIsPending,
      onGetDaily: onGetDailyTrivia,
      onStart: onStartDailyTrivia,
      cancel: cancelDailyRequest,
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
