'use client';

import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import ThemedMessage from "@/components/common/ThemedMessage/ThemedMessage";
import Spinner from "@/components/base/Spinner/Spinner";
import Trivia from "@/components/Trivia/Trivia";
import { TriviaGameProvider } from "@/components/Trivia/TriviaGameProvider";
import { TriviaModeProvider } from "@/components/Trivia/TriviaModeProvider";
import { useTriviaQueries } from "@/hooks/GameQueries/useTriviaQueries";
import {
  canRestorePreparedThemedState,
  readPreparedTriviaState,
} from "@/lib/prepared-themed-game";
import { useUser } from "@/providers/UserProvider";
import { Difficulty } from "@/server/logic/types";
import { GameConfig, GameType, TriviaGameConfig } from "@/store/atoms/common";
import { triviaThemedAtom } from "@/store/atoms/triviaAtom";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useSetEmptyData } from "@/store/atoms/setters";
import { useAtom } from "jotai";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import TopicLandingCard from "./TopicLandingCard/TopicLandingCard";
import styles from "../Trivia/TriviaHome.module.scss";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useTrackAccessEvent } from "@/hooks/useTrackAccessEvent";
import OnBoardingGames from "@/components/common/OnBoardingGames/OnBoardingGames";
import { useTranslations } from "next-intl";

type Props = {
  topic: string;
  locale: string;
};

type SelectedStarterGame = {
  slug: string;
  locale: string;
  topic: string;
  difficulty: Difficulty;
};

export default function TriviaTopicLanding(props: Props) {
  const [uiData, setUiData] = useAtom(uiAtom);
  const [themedTriviaData, setThemedTriviaData] = useAtom(triviaThemedAtom);
  const { themed } = useTriviaQueries();
  const user = useUser();
  const tOnBoardingGames = useTranslations("Games.Trivia.OnBoardingGames");
  const setEmptyData = useSetEmptyData();
  const setEmptyDataRef = useRef(setEmptyData);
  const [selectedStarterGame, setSelectedStarterGame] = useState<SelectedStarterGame | null>(null);
  const hasTrackedGuestTrialShownRef = useRef(false);
  useTrackAccessEvent({ page: "TriviaTopicLanding" });

  useEffect(() => {
    setEmptyDataRef.current = setEmptyData;
  }, [setEmptyData]);

  useLayoutEffect(() => {
    const canRestorePrepared = canRestorePreparedThemedState({
      isAuthenticated: user.isAuthenticated,
      dailyStatusLoaded: user.dailyStatusLoaded,
      guestThemedTrialAvailable: user.guestThemedTrial.available,
    });
    const preparedState = canRestorePrepared ? readPreparedTriviaState() : null;
    const restoredState = preparedState?.topic === props.topic
      && preparedState?.language === props.locale
      ? preparedState
      : null;

    if (!restoredState) {
      setEmptyDataRef.current("themed");
    }

    setThemedTriviaData((prev) => ({
      ...prev,
      topic: restoredState
        ? restoredState.topic
        : props.topic,
      language: restoredState
        ? restoredState.language
        : props.locale,
      difficulty: restoredState
        ? restoredState.difficulty
        : prev.difficulty,
      gameConfig: restoredState
        ? restoredState.gameConfig
        : prev.gameConfig,
      preparedToken: restoredState
        ? restoredState.preparedToken
        : null,
      sessionId: restoredState ? null : prev.sessionId,
      localEvents: restoredState ? [] : prev.localEvents,
      questions: restoredState ? [] : prev.questions,
      currentQuestionIndex: restoredState ? 0 : prev.currentQuestionIndex,
      isSubmitting: restoredState ? false : prev.isSubmitting,
      finishedGame: restoredState ? null : prev.finishedGame,
    }));
    setUiData((prev) => ({
      ...prev,
      gameActive: GameType.TRIVIA,
      isPublicGame: false,
      isPlaying: false,
    }));
  }, [
    props.locale,
    props.topic,
    setThemedTriviaData,
    setUiData,
    user.dailyStatusLoaded,
    user.guestThemedTrial.available,
    user.isAuthenticated,
  ]);

  const handleStartGameChange = (start: boolean) => {
    setUiData((prev) => ({ ...prev, isPlaying: start }));
  };

  const handlePlay = async () => {
    await themed.onGenerate();
    trackEvent({
      eventName: "ClickCreateGameTopic",
      gameType: GameType.TRIVIA,
      isGuest: !user.isAuthenticated,
      mode: "themed",
      topic: props.topic,
      difficulty: themedTriviaData.difficulty,
      language: themedTriviaData.language,
    });
  };

  const handleStart = async () => {
    if (selectedStarterGame) {
      await themed.onGetStarter?.(selectedStarterGame);
      handleStartGameChange(true);
      setSelectedStarterGame(null);
      return;
    }

    if (!themedTriviaData.preparedToken) {
      return;
    }
    await themed.onStart?.();
    handleStartGameChange(true);
  };

  const handleCancel = () => {
    const nextDifficulty = themedTriviaData.difficulty;
    const nextLanguage = themedTriviaData.language;
    const nextConfig = themedTriviaData.gameConfig;

    themed.cancel();
    setSelectedStarterGame(null);
    setEmptyDataRef.current("themed");
    setThemedTriviaData((prev) => ({
      ...prev,
      topic: props.topic,
      language: nextLanguage,
      difficulty: nextDifficulty,
      gameConfig: nextConfig,
    }));
    handleStartGameChange(false);
  };

  const handleGetStarter = async (params: SelectedStarterGame) => {
    setSelectedStarterGame(params);
    setThemedTriviaData((prev) => ({
      ...prev,
      topic: params.topic,
      language: params.locale,
      difficulty: params.difficulty,
    }));
  };

  const handleConfigChange = (config: GameConfig) => {
    setThemedTriviaData((prev) => ({
      ...prev,
      gameConfig: config as TriviaGameConfig,
    }));
  };

  const handleDifficultyChange = (difficulty: Difficulty) => {
    setThemedTriviaData((prev) => ({
      ...prev,
      difficulty,
    }));
  };

  const handleLanguageChange = (language: string) => {
    setThemedTriviaData((prev) => ({
      ...prev,
      language,
    }));
  };


  const themedLimitReached = user.isAuthenticated
    && user.themedGenerationLimits.trivia.remaining !== null
    && user.themedGenerationLimits.trivia.remaining <= 0;
  const guestTrialReady = !user.isAuthenticated && user.authLoaded && user.dailyStatusLoaded;
  const guestCanPlayThemed = guestTrialReady && user.guestThemedTrial.available;

  const hasPreparedTrivia = Boolean(themedTriviaData.preparedToken) || themedTriviaData.questions.length > 0;

  const starterGameSelected = !user.isAuthenticated && selectedStarterGame !== null;
  const gameShouldBeShown = themed.isLoading || themed.isStarting || hasPreparedTrivia || starterGameSelected

  const limitReachedMessageShouldBeShown = themedLimitReached && !gameShouldBeShown;
  const authLoadingShouldBeShown =
    !gameShouldBeShown
    && !limitReachedMessageShouldBeShown
    && (!user.authLoaded || (!user.isAuthenticated && !user.dailyStatusLoaded));

  const topicCardShouldBeShown =
    !gameShouldBeShown && !limitReachedMessageShouldBeShown && user.authLoaded
    && (user.isAuthenticated || guestCanPlayThemed);
  const onBoardingGamesShouldBeShown =
    !gameShouldBeShown && !limitReachedMessageShouldBeShown && guestTrialReady && !user.guestThemedTrial.available;

  useEffect(() => {
    if (!topicCardShouldBeShown || user.isAuthenticated) {
      return;
    }

    if (hasTrackedGuestTrialShownRef.current) {
      return;
    }

    hasTrackedGuestTrialShownRef.current = true;
    void trackEvent({
      eventName: "GuestThemedTrialShown",
      gameType: GameType.TRIVIA,
      surface: "topic_landing",
    });
  }, [topicCardShouldBeShown, user.isAuthenticated]);

  const renderGame = () => {
    if (uiData.isPlaying) {
      return (
        <TriviaGameProvider gameType={GameType.TRIVIA} setStartGame={handleStartGameChange}>
          <TriviaModeProvider mode="themed">
            <Trivia />
          </TriviaModeProvider>
        </TriviaGameProvider>
      );
    }

    return (
      <StartThemedGame
        starterGame={selectedStarterGame !== null}
        isLoading={themed.isLoading}
        isStarting={themed.isStarting}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.TRIVIA}
        gameConfig={themedTriviaData.gameConfig}
        onConfigChange={handleConfigChange}
        difficulty={themedTriviaData.difficulty}
        topic={themedTriviaData.topic}
        language={themedTriviaData.language}
      />
    );
  };

  return (
    <div className={styles.container}>
      <LayoutGroup>
        <AnimatePresence mode="popLayout">


          {(topicCardShouldBeShown || (!uiData.isPlaying && !gameShouldBeShown)) && <div className={styles.content}>
            {limitReachedMessageShouldBeShown
              && <motion.div className={styles.prompt_container}>
                <ThemedMessage gameType={GameType.TRIVIA} variant="limit-reached" />
              </motion.div>
            }

            {authLoadingShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <Spinner variant={GameType.TRIVIA} size="large" />
              </motion.div>
            )}

            {topicCardShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <TopicLandingCard
                  gameType={GameType.TRIVIA}
                  topic={props.topic}
                  difficulty={themedTriviaData.difficulty}
                  language={themedTriviaData.language}
                  isAuthenticated={user.isAuthenticated}
                  onDifficultyChange={handleDifficultyChange}
                  onLanguageChange={handleLanguageChange}
                  onPlay={handlePlay}
                />
              </motion.div>
            )}

            {onBoardingGamesShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <OnBoardingGames
                  gameType="TRIVIA"
                  onGetStarter={handleGetStarter}
                  title={tOnBoardingGames("heading")}
                  subtitle={tOnBoardingGames("subtitle")}
                  guestThemedTrialFallback={true}
                  trackingSurface="topic_landing"
                />
              </motion.div>
            )}

          </div>}

          {gameShouldBeShown && renderGame()}

        </AnimatePresence>
      </LayoutGroup>
    </div>
  );
}
