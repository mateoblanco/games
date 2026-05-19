'use client';

import Crossword from "@/components/Crossword/Crossword";
import { CrosswordGameProvider } from "@/components/Crossword/CrosswordGameProvider";
import { CrosswordModeProvider } from "@/components/Crossword/CrosswordModeProvider";
import Spinner from "@/components/base/Spinner/Spinner";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import ThemedMessage from "@/components/common/ThemedMessage/ThemedMessage";
import { useCrosswordQueries } from "@/hooks/GameQueries/useCrosswordQueries";
import {
  canRestorePreparedThemedState,
  readPreparedCrosswordState,
} from "@/lib/prepared-themed-game";
import { useUser } from "@/providers/UserProvider";
import { Difficulty } from "@/server/logic/types";
import { CrosswordGameConfig, GameConfig, GameType } from "@/store/atoms/common";
import { crosswordThemedAtom } from "@/store/atoms/crosswordAtom";
import { useSetEmptyData } from "@/store/atoms/setters";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useAtom } from "jotai";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./TopicLanding.module.scss";
import TopicLandingCard from "./TopicLandingCard/TopicLandingCard";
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

export default function CrosswordTopicLanding(props: Props) {
  const [uiData, setUiData] = useAtom(uiAtom);
  const [themedCrosswordData, setThemedCrosswordData] = useAtom(crosswordThemedAtom);
  const { themed } = useCrosswordQueries();
  const user = useUser();
  const tOnBoardingGames = useTranslations("Games.Crossword.OnBoardingGames");
  const setEmptyData = useSetEmptyData();
  const setEmptyDataRef = useRef(setEmptyData);
  const [selectedStarterGame, setSelectedStarterGame] = useState<SelectedStarterGame | null>(null);
  const hasTrackedGuestTrialShownRef = useRef(false);
  useTrackAccessEvent({ page: "CrosswordTopicLanding" });

  useEffect(() => {
    setEmptyDataRef.current = setEmptyData;
  }, [setEmptyData]);

  useLayoutEffect(() => {
    const canRestorePrepared = canRestorePreparedThemedState({
      isAuthenticated: user.isAuthenticated,
      dailyStatusLoaded: user.dailyStatusLoaded,
      guestThemedTrialAvailable: user.guestThemedTrial.available,
    });
    const preparedState = canRestorePrepared ? readPreparedCrosswordState() : null;
    const restoredState = preparedState?.topic === props.topic
      && preparedState?.language === props.locale
      ? preparedState
      : null;

    if (!restoredState) {
      setEmptyDataRef.current("crossword-themed");
    }

    setThemedCrosswordData((prev) => ({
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
      localEvents: restoredState ? [] : prev.localEvents,
      game: restoredState
        ? {
            ...prev.game,
            sessionId: null,
            grid: [],
            annotations: [],
          }
        : prev.game,
    }));
    setUiData((prev) => ({
      ...prev,
      gameActive: GameType.CROSSWORD,
      isPublicGame: false,
      isPlaying: false,
    }));
  }, [
    props.locale,
    props.topic,
    setThemedCrosswordData,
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
      gameType: GameType.CROSSWORD,
      isGuest: !user.isAuthenticated,
      mode: "themed",
      topic: props.topic,
      difficulty: themedCrosswordData.difficulty,
      language: themedCrosswordData.language,
    });
  };

  const handleStart = async () => {
    if (selectedStarterGame) {
      await themed.onGetStarter?.(selectedStarterGame);
      handleStartGameChange(true);
      setSelectedStarterGame(null);
      return;
    }

    if (!themedCrosswordData.preparedToken) {
      return;
    }
    await themed.onStart?.();
    handleStartGameChange(true);
  };

  const handleCancel = () => {
    const nextDifficulty = themedCrosswordData.difficulty;
    const nextLanguage = themedCrosswordData.language;
    const nextConfig = themedCrosswordData.gameConfig;

    themed.cancel();
    setSelectedStarterGame(null);
    setEmptyDataRef.current("crossword-themed");
    setThemedCrosswordData((prev) => ({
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
    setThemedCrosswordData((prev) => ({
      ...prev,
      topic: params.topic,
      language: params.locale,
      difficulty: params.difficulty,
    }));
  };

  const handleConfigChange = (config: GameConfig) => {
    setThemedCrosswordData((prev) => ({
      ...prev,
      gameConfig: config as CrosswordGameConfig,
    }));
  };

  const handleDifficultyChange = (difficulty: Difficulty) => {
    setThemedCrosswordData((prev) => ({
      ...prev,
      difficulty,
    }));
  };

  const handleLanguageChange = (language: string) => {
    setThemedCrosswordData((prev) => ({
      ...prev,
      language,
    }));
  };



  const themedLimitReached = user.isAuthenticated
    && user.themedGenerationLimits.crossword.remaining !== null
    && user.themedGenerationLimits.crossword.remaining <= 0;
  const guestTrialReady = !user.isAuthenticated && user.authLoaded && user.dailyStatusLoaded;
  const guestCanPlayThemed = guestTrialReady && user.guestThemedTrial.available;

  const hasPreparedCrossword = Boolean(themedCrosswordData.preparedToken)
    || (Boolean(themedCrosswordData.game.grid?.length) && themedCrosswordData.game.annotations.length > 0);

  const starterGameSelected = !user.isAuthenticated && selectedStarterGame !== null;
  const gameShouldBeShown = themed.isLoading || themed.isStarting || hasPreparedCrossword || starterGameSelected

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
      gameType: GameType.CROSSWORD,
      surface: "topic_landing",
    });
  }, [topicCardShouldBeShown, user.isAuthenticated]);

  const renderGame = () => {
    const gameAlreadyStarted = themedCrosswordData.gameTime.minutes > 0 || themedCrosswordData.gameTime.seconds > 0;

    if (uiData.isPlaying || gameAlreadyStarted) {
      return (
        <CrosswordGameProvider
          gameType={GameType.CROSSWORD}
          setStartGame={handleStartGameChange}
        >
          <CrosswordModeProvider mode="themed" gameType={GameType.CROSSWORD}>
            <Crossword />
          </CrosswordModeProvider>
        </CrosswordGameProvider>
      );
    }

    return (
      <StartThemedGame
        starterGame={selectedStarterGame !== null}
        isLoading={themed.isLoading}
        isStarting={themed.isStarting}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.CROSSWORD}
        gameConfig={themedCrosswordData.gameConfig}
        onConfigChange={handleConfigChange}
        difficulty={themedCrosswordData.difficulty}
        topic={themedCrosswordData.topic}
        language={themedCrosswordData.language}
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
                <ThemedMessage gameType={GameType.CROSSWORD} variant="limit-reached" />
              </motion.div>
            }

            {authLoadingShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <Spinner variant={GameType.CROSSWORD} size="large" />
              </motion.div>
            )}

            {topicCardShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <TopicLandingCard
                  gameType={GameType.CROSSWORD}
                  topic={props.topic}
                  difficulty={themedCrosswordData.difficulty}
                  language={themedCrosswordData.language}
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
                  gameType="CROSSWORD"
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
