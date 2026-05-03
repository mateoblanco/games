import { useCallback, useEffect, useRef, useState } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import Questions from "./Questions/Questions";
import GameHeader from "../common/GameHeader/GameHeader";
import { useTranslations } from "next-intl";
import { GameType, PowerUp, TimerMode } from "@/store/atoms/common";
import TriviaEndGameModal from "./TriviaEndGameModal";
import PowerUpButton from "../common/PowerUpButton/PowerUpButton";
import { useScopedTriviaAtom, useScopedTriviaMode } from "./TriviaModeProvider";
import { useTriviaQueries } from "@/hooks/GameQueries/useTriviaQueries";
import { Difficulty, type TopicCategory } from "@/server/logic/types";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useUser } from "@/providers/UserProvider";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useMutation } from "@tanstack/react-query";
import { useAddErrorToast } from "@/hooks/GameQueries/useAddErrorToast";
import Button from "../base/Button/Button";
import { EnvHelper } from "@/utils/EnvHelper";
import { createStarterGameSlug } from "@/lib/crosswordText";
import { usePublicGameLink } from "@/hooks/usePublicGameLink";
import { useOrpc } from "@/providers/OrpcProvider";
import { useTriviaGameContext } from "./TriviaGameProvider";

const FEEDBACK_DELAY_MS = 800;

const Trivia = () => {
  const triviaAtom = useScopedTriviaAtom();
  const mode = useScopedTriviaMode();
  const { gameType, setStartGame } = useTriviaGameContext();
  const triviaData = useAtomValue(triviaAtom);
  const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
  const [timerResetKey, setTimerResetKey] = useState(0);
  const [pendingOptimisticPowerUp, setPendingOptimisticPowerUp] = useState<"bomb" | "repeat" | null>(null);
  const [isApplyingPowerUp, setIsApplyingPowerUp] = useState(false);
  const [pendingAnswerSelection, setPendingAnswerSelection] = useState<{
    questionId: string;
    answerId: string;
  } | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isApplyingPowerUpRef = useRef(false);
  const { isAuthenticated, isAdmin } = useUser();
  // const t = useTranslations("Games.Trivia");
  const tCommon = useTranslations('Games.Common');
  const setUiData = useSetAtom(uiAtom);
  const { client } = useOrpc();
  const addErrorToast = useAddErrorToast();
  const [lastPublishedStarter, setLastPublishedStarter] = useState<{
    sessionId: string;
    slug: string;
  } | null>(null);

  const { triviaActions } = useTriviaQueries();

  const currentQuestion = triviaData.questions[triviaData.currentQuestionIndex] ?? null;
  const sessionId = triviaData.sessionId;
  const canPublishStarter =
    EnvHelper.public.enableStarterPublishing
    && mode === "themed"
    && isAuthenticated
    && isAdmin
    && Boolean(sessionId)
    && Boolean(triviaData.topic.trim());
  const {
    canShowPublicLink,
    publicUrl,
    isPublic,
    enablePublicGame,
    handleCopyPublicLink,
    isLoadingPublicLink,
    isEnablingPublicGame,
    isCopiedPublicLink,
    hasPublicLinkError,
  } = usePublicGameLink({
    gameType,
    gameMode: mode,
    isAuthenticated,
    sessionId,
    open: openFinishedGameModal,
  });

  const clearPendingAdvance = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPendingAdvance();
    };
  }, [clearPendingAdvance]);

  useEffect(() => {
    if (!triviaData.finishedGame) return;
    trackEvent({
      eventName: "FinishGame",
      gameType: GameType.TRIVIA,
      isGuest: !isAuthenticated,
      mode: mode,
      resultAnswers: triviaData.scoreSnapshot.result,
      resultPowerUps: triviaData.scoreSnapshot.powerUpsUsed,
      resultMedal: triviaData.scoreSnapshot.medal,
    })
    setOpenFinishedGameModal(true);
  }, [triviaData.finishedGame, triviaData.scoreSnapshot.result, triviaData.scoreSnapshot.powerUpsUsed, triviaData.scoreSnapshot.medal, mode, isAuthenticated]);

  const createStarterSlug = useCallback((topic: string, difficulty: Difficulty) => (
    createStarterGameSlug(topic, difficulty)
  ), []);

  const { mutateAsync: publishStarterAsync, isPending: isPublishingStarter } = useMutation({
    mutationFn: async () => {
      const topic = triviaData.topic.trim();
      if (!sessionId || !topic) {
        throw new Error("Missing session or topic");
      }

      const slug = createStarterSlug(topic, triviaData.difficulty);

      const response = await client.publishStarterFromSession({
        gameType: "TRIVIA",
        sessionId,
        slug,
        title: topic,
        topic,
        difficulty: triviaData.difficulty,
        isPublished: true,
      });

      return {
        sessionId,
        slug: response.slug,
      };
    },
    onSuccess: (data) => {
      setLastPublishedStarter(data);
    },
    onError: (error) => {
      console.error("Publish starter trivia failed", error);
      addErrorToast();
    },
  });

  const applyProgressWithOptionalDelay = useCallback(
    (payload: {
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
      powerUpsState: {
        bomb: { enabled: boolean; remaining: number };
        repeat: { enabled: boolean; remaining: number };
        skip: { enabled: boolean; remaining: number };
      };
      scoreSnapshot: {
        correctAnswers: number;
        totalQuestions: number;
        points: number;
        result: string;
        medal: "star" | "gold" | "silver" | "bronze" | null;
        powerUpsUsed: number;
      };
      nextQuestionIndex: number | null;
      shouldAdvance: boolean;
    }) => {
      clearPendingAdvance();

      if (!payload.shouldAdvance) {
        setPendingAnswerSelection(null);
        triviaActions.applyServerSnapshot({
          mode,
          snapshot: payload,
          isSubmitting: false,
        });
        return;
      }

      triviaActions.applyServerSnapshot({
        mode,
        snapshot: payload,
        currentQuestionIndexOverride: triviaData.currentQuestionIndex,
        finishedGameOverride: null,
        isSubmitting: true,
      });

      timeoutRef.current = setTimeout(() => {
        timeoutRef.current = null;
        setPendingAnswerSelection(null);
        if (payload.nextQuestionIndex !== null) {
          setTimerResetKey((prev) => prev + 1);
        }
        triviaActions.applyServerSnapshot({
          mode,
          snapshot: payload,
          isSubmitting: false,
        });
      }, FEEDBACK_DELAY_MS);
    },
    [clearPendingAdvance, mode, triviaActions, triviaData.currentQuestionIndex]
  );

  const handleSelectAnswer = useCallback(
    async (answerId: string) => {

      trackEvent({
        eventName: "ClickAnswerOption",
        gameType: GameType.TRIVIA,
        isGuest: !isAuthenticated,
        mode: mode,
      })

      if (
        !sessionId ||
        !currentQuestion ||
        triviaData.finishedGame ||
        triviaData.isSubmitting ||
        pendingOptimisticPowerUp ||
        isApplyingPowerUpRef.current
      ) {
        return;
      }

      setPendingAnswerSelection({
        questionId: currentQuestion.id,
        answerId,
      });
      triviaActions.setTriviaSubmitting(mode, true);

      try {
        const response = await triviaActions.submitAnswer({
          sessionId,
          questionId: currentQuestion.id,
          answerId,
        });

        applyProgressWithOptionalDelay(response);
      } catch {
        setPendingAnswerSelection(null);
        triviaActions.setTriviaSubmitting(mode, false);
      }
    },
    [applyProgressWithOptionalDelay, currentQuestion, mode, pendingOptimisticPowerUp, sessionId, triviaActions, triviaData.finishedGame, triviaData.isSubmitting]
  );

  const handleApplyPowerUp = useCallback(
    async (powerUp: "bomb" | "repeat" | "skip") => {
      if (
        !sessionId ||
        !currentQuestion ||
        triviaData.finishedGame ||
        triviaData.isSubmitting ||
        pendingOptimisticPowerUp ||
        isApplyingPowerUpRef.current
      ) {
        return;
      }

      isApplyingPowerUpRef.current = true;
      setIsApplyingPowerUp(true);

      setPendingAnswerSelection(null);

      try {
        if (powerUp === "bomb" || powerUp === "repeat") {
          setPendingOptimisticPowerUp(powerUp);
          const rollbackToken = triviaActions.startOptimisticPowerUp({
            mode,
            questionId: currentQuestion.id,
            powerUp,
          });

          try {
            const response = await triviaActions.applyPowerUp({
              sessionId,
              questionId: currentQuestion.id,
              powerUp,
            });

            applyProgressWithOptionalDelay(response);
          } catch {
            if (rollbackToken) {
              triviaActions.rollbackOptimisticPowerUp({
                mode,
                token: rollbackToken,
              });
            }
          } finally {
            setPendingOptimisticPowerUp(null);
          }

          return;
        }

        triviaActions.setTriviaSubmitting(mode, true);

        const response = await triviaActions.applyPowerUp({
          sessionId,
          questionId: currentQuestion.id,
          powerUp,
        });

        applyProgressWithOptionalDelay(response);
      } catch {
        triviaActions.setTriviaSubmitting(mode, false);
      } finally {
        isApplyingPowerUpRef.current = false;
        setIsApplyingPowerUp(false);
      }
    },
    [applyProgressWithOptionalDelay, currentQuestion, mode, pendingOptimisticPowerUp, sessionId, triviaActions, triviaData.finishedGame, triviaData.isSubmitting]
  );

  const handleTimerReset = useCallback(async () => {
    if (!sessionId || !currentQuestion || triviaData.finishedGame || triviaData.isSubmitting) return;

    setPendingAnswerSelection(null);
    triviaActions.setTriviaSubmitting(mode, true);

    try {
      const response = await triviaActions.timeoutQuestion({
        sessionId,
        questionId: currentQuestion.id,
      });

      applyProgressWithOptionalDelay(response);
    } catch {
      triviaActions.setTriviaSubmitting(mode, false);
    }
  }, [applyProgressWithOptionalDelay, currentQuestion, mode, sessionId, triviaActions, triviaData.finishedGame, triviaData.isSubmitting]);

  const handleGiveUp = useCallback(async () => {
    if (!sessionId || triviaData.finishedGame || triviaData.isSubmitting) return;

    setPendingAnswerSelection(null);
    triviaActions.setTriviaSubmitting(mode, true);

    trackEvent({
      eventName: "ClickGiveUp",
      gameType: GameType.TRIVIA,
      isGuest: !isAuthenticated,
      mode: mode,
      resultAnswers: triviaData.scoreSnapshot.result,
      resultPowerUps: triviaData.scoreSnapshot.powerUpsUsed,
      resultMedal: triviaData.scoreSnapshot.medal,
    })

    try {
      const response = await triviaActions.giveUp({ sessionId });
      clearPendingAdvance();
      triviaActions.applyServerSnapshot({
        mode,
        snapshot: response,
        isSubmitting: false,
      });
    } catch {
      triviaActions.setTriviaSubmitting(mode, false);
    }
  }, [clearPendingAdvance, mode, sessionId, triviaActions, triviaData.finishedGame, triviaData.isSubmitting]);

  const handleHeaderQuit = useCallback(async () => {
    if (triviaData.isSubmitting) return;

    clearPendingAdvance();

    if (sessionId && !triviaData.finishedGame) {
      try {
        const response = await triviaActions.giveUp({ sessionId });
        triviaActions.applyServerSnapshot({
          mode,
          snapshot: response,
          isSubmitting: false,
        });
      } catch {
        return;
      }
    }

    setStartGame(false);
  }, [clearPendingAdvance, mode, sessionId, setStartGame, triviaActions, triviaData.finishedGame, triviaData.isSubmitting]);

  const handleFeedbackClick = () => {
    trackEvent({
      eventName: "ClickGiveFeedback",
      gameType: GameType.TRIVIA,
      isGuest: !isAuthenticated,
      mode: mode,
    })
    setUiData(prev => ({ ...prev, feedbackModalOpen: true }));
  }

  const handlePublishStarter = useCallback(() => {
    if (!canPublishStarter || isPublishingStarter) {
      return;
    }

    void publishStarterAsync();
  }, [canPublishStarter, isPublishingStarter, publishStarterAsync]);

  const renderPowerUp = (powerUp: PowerUp) => {
    const disabled =
      powerUp.uses <= 0 ||
      !currentQuestion ||
      Boolean(currentQuestion.powerUp) ||
      Boolean(triviaData.finishedGame) ||
      triviaData.isSubmitting ||
      Boolean(pendingOptimisticPowerUp) ||
      isApplyingPowerUp;

    switch (powerUp.type) {
      case "bomb":
        return (
          <PowerUpButton
            key="bomb-power-up"
            usesLeft={powerUp.uses}
            type="bomb"
            disabled={disabled}
            onClick={() => handleApplyPowerUp("bomb")}
          />
        );
      case "repeat":
        return (
          <PowerUpButton
            usesLeft={powerUp.uses}
            type="repeat"
            key="repeat-power-up"
            disabled={disabled}
            onClick={() => handleApplyPowerUp("repeat")}
          />
        );
      case "skip":
        return (
          <PowerUpButton
            usesLeft={powerUp.uses}
            key="skip-power-up"
            type="skip"
            disabled={disabled}
            onClick={() => handleApplyPowerUp("skip")}
          />
        );
      default:
        return null;
    }
  };

  const currentStarterSlug = triviaData.topic.trim()
    ? createStarterSlug(triviaData.topic, triviaData.difficulty)
    : null;
  const isStarterSaved = Boolean(
    currentStarterSlug
    && sessionId
    && lastPublishedStarter?.sessionId === sessionId
    && lastPublishedStarter.slug === currentStarterSlug
  );
  return (
    <>
      <GameHeader
        scoreSnapshot={triviaData.scoreSnapshot}
        topic={triviaData.topic}
        gameMode={mode}
        gameType={gameType}
        isGameFinished={Boolean(triviaData.finishedGame)}
        mode={TimerMode.COUNTDOWN}
        setStartGame={setStartGame}
        onQuit={handleHeaderQuit}
        timeLimit={{
          minutes: 0,
          seconds: triviaData.gameConfig.timer.mode === TimerMode.COUNTDOWN ? triviaData.gameConfig.timer.seconds : 0,
        }}
        onResetTimer={() => {
          void handleTimerReset();
        }}
        resetKey={timerResetKey}
        menu={{
          itemsSections: [
            {
              items: [
                {
                  type: "menu-item",
                  label: tCommon("Header.Menu.give_feedback_label"),
                  onClick: handleFeedbackClick,
                  disabled: Boolean(triviaData.isSubmitting),
                },
                {
                  label: tCommon("Header.Menu.give_up_label"),
                  onClick: () => {
                    void handleGiveUp();
                  },
                  disabled: Boolean(triviaData.finishedGame) || triviaData.isSubmitting,
                  danger: true,
                  type: "menu-item",
                  isLoading: triviaData.isSubmitting,
                },
              ],
            },
          ],
        }}
        timerActive={triviaData.gameConfig.timer.active}
        otherActions={
          canPublishStarter ? (
            <Button
              type="button"
              variant="secondary"
              label={isStarterSaved ? tCommon("saved_starter_label") : tCommon("save_starter_label")}
              onClick={handlePublishStarter}
              isLoading={isPublishingStarter}
              disabled={Boolean(triviaData.finishedGame) || triviaData.isSubmitting}
            />
          ) : null
        }
        powerUps={[
          ...triviaData.gameConfig.powerUps
            .filter((powerUp) => powerUp.active)
            .map((powerUp) => ({
              render: renderPowerUp(powerUp),
            })),
        ]}
        publicLink={canShowPublicLink ? {
          url: publicUrl,
          isPublic,
          onEnable: enablePublicGame,
          onCopy: handleCopyPublicLink,
          isEnabling: isEnablingPublicGame,
          isLoading: isLoadingPublicLink,
          isCopied: isCopiedPublicLink,
          hasError: hasPublicLinkError,
        } : undefined}
      />

      <Questions
        dailyGame={mode === "daily"}
        finishedGame={Boolean(triviaData.finishedGame)}
        currentQuestion={currentQuestion}
        currentQuestionIndex={triviaData.currentQuestionIndex}
        totalQuestions={triviaData.questions.length}
        onSelectAnswer={handleSelectAnswer}
        disabled={triviaData.isSubmitting || Boolean(pendingOptimisticPowerUp) || isApplyingPowerUp}
        pendingAnswerId={
          pendingAnswerSelection?.questionId === currentQuestion?.id
            ? pendingAnswerSelection.answerId
            : null
        }
      />

      <TriviaEndGameModal
        openFinishedGameModal={openFinishedGameModal}
        setOpenFinishedGameModal={setOpenFinishedGameModal}
        publicLink={canShowPublicLink ? {
          url: publicUrl,
          isPublic,
          onEnable: enablePublicGame,
          onCopy: handleCopyPublicLink,
          isEnabling: isEnablingPublicGame,
          isLoading: isLoadingPublicLink,
          isCopied: isCopiedPublicLink,
          hasError: hasPublicLinkError,
        } : undefined}
      />
    </>
  );
};

export default Trivia;
