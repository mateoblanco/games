'use client';

import Crossword from "@/components/Crossword/Crossword";
import { CrosswordGameProvider } from "@/components/Crossword/CrosswordGameProvider";
import { CrosswordModeProvider } from "@/components/Crossword/CrosswordModeProvider";
import Spinner from "@/components/base/Spinner/Spinner";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import ThemedMessage from "@/components/common/ThemedMessage/ThemedMessage";
import { useCrosswordQueries } from "@/hooks/GameQueries/useCrosswordQueries";
import { useUser } from "@/providers/UserProvider";
import { Difficulty } from "@/server/logic/types";
import { CrosswordGameConfig, GameConfig, GameType } from "@/store/atoms/common";
import { crosswordThemedAtom } from "@/store/atoms/crosswordAtom";
import { useSetEmptyData } from "@/store/atoms/setters";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useAtom } from "jotai";
import { useEffect, useRef } from "react";
import styles from "./TopicLanding.module.scss";
import TopicLandingCard from "./TopicLandingCard/TopicLandingCard";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useDeviceType } from "@/hooks/useDeviceType";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

type Props = {
  topic: string;
  locale: string;
};

export default function CrosswordTopicLanding(props: Props) {
  const [uiData, setUiData] = useAtom(uiAtom);
  const [themedCrosswordData, setThemedCrosswordData] = useAtom(crosswordThemedAtom);
  const { themed } = useCrosswordQueries();
  const user = useUser();
  const setEmptyData = useSetEmptyData();
  const setEmptyDataRef = useRef(setEmptyData);

  const { isMobile, isTablet } = useDeviceType();
  
    useEffect(() => {
        trackEvent({
            eventName: "AccessEvent",
            page: "CrosswordTopicLanding",
            isGuest: !user.isAuthenticated,
            device: isMobile ? "Mobile" : isTablet ? "Tablet" : "Desktop",
        });
    }, []);

  useEffect(() => {
    setEmptyDataRef.current = setEmptyData;
  }, [setEmptyData]);

  useEffect(() => {
    setEmptyDataRef.current("crossword-themed");
    setThemedCrosswordData((prev) => ({
      ...prev,
      topic: props.topic,
      language: props.locale,
    }));
    setUiData((prev) => ({
      ...prev,
      gameActive: GameType.CROSSWORD,
      isPublicGame: false,
      isPlaying: false,
    }));
  }, [props.locale, props.topic, setThemedCrosswordData, setUiData]);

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

  const hasPreparedCrossword = Boolean(themedCrosswordData.preparedToken)
    || (Boolean(themedCrosswordData.game.grid?.length) && themedCrosswordData.game.annotations.length > 0);

  const gameShouldBeShown = themed.isLoading || themed.isStarting || hasPreparedCrossword

  const limitReachedMessageShouldBeShown = themedLimitReached && !gameShouldBeShown;
  const authLoadingShouldBeShown = !gameShouldBeShown && !limitReachedMessageShouldBeShown && !user.authLoaded

  const topicCardShouldBeShown =
    !gameShouldBeShown && !limitReachedMessageShouldBeShown && user.authLoaded;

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

          </div>}

          {gameShouldBeShown && renderGame()}

        </AnimatePresence>
      </LayoutGroup>
    </div>
  );
}
