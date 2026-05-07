'use client';

import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import ThemedMessage from "@/components/common/ThemedMessage/ThemedMessage";
import Spinner from "@/components/base/Spinner/Spinner";
import Trivia from "@/components/Trivia/Trivia";
import { TriviaGameProvider } from "@/components/Trivia/TriviaGameProvider";
import { TriviaModeProvider } from "@/components/Trivia/TriviaModeProvider";
import { useTriviaQueries } from "@/hooks/GameQueries/useTriviaQueries";
import { useUser } from "@/providers/UserProvider";
import { Difficulty } from "@/server/logic/types";
import { GameConfig, GameType, TriviaGameConfig } from "@/store/atoms/common";
import { triviaThemedAtom } from "@/store/atoms/triviaAtom";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useSetEmptyData } from "@/store/atoms/setters";
import { useAtom } from "jotai";
import { useEffect, useRef } from "react";
import TopicLandingCard from "./TopicLandingCard/TopicLandingCard";
import styles from "../Trivia/TriviaHome.module.scss";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useDeviceType } from "@/hooks/useDeviceType";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

type Props = {
  topic: string;
  locale: string;
};

export default function TriviaTopicLanding(props: Props) {
  const [uiData, setUiData] = useAtom(uiAtom);
  const [themedTriviaData, setThemedTriviaData] = useAtom(triviaThemedAtom);
  const { themed } = useTriviaQueries();
  const user = useUser();
  const setEmptyData = useSetEmptyData();
  const setEmptyDataRef = useRef(setEmptyData);
  const { isMobile, isTablet } = useDeviceType();
  
    useEffect(() => {
        trackEvent({
            eventName: "AccessEvent",
            page: "TriviaTopicLanding",
            isGuest: !user.isAuthenticated,
            device: isMobile ? "Mobile" : isTablet ? "Tablet" : "Desktop",
        });
    }, []);

  useEffect(() => {
    setEmptyDataRef.current = setEmptyData;
  }, [setEmptyData]);

  useEffect(() => {
    setEmptyDataRef.current("themed");
    setThemedTriviaData((prev) => ({
      ...prev,
      topic: props.topic,
      language: props.locale,
    }));
    setUiData((prev) => ({
      ...prev,
      gameActive: GameType.TRIVIA,
      isPublicGame: false,
      isPlaying: false,
    }));
  }, [props.locale, props.topic, setThemedTriviaData, setUiData]);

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

  const hasPreparedTrivia = Boolean(themedTriviaData.preparedToken) || themedTriviaData.questions.length > 0;

  const gameShouldBeShown = themed.isLoading || themed.isStarting || hasPreparedTrivia

  const limitReachedMessageShouldBeShown = themedLimitReached && !gameShouldBeShown;
  const authLoadingShouldBeShown = !gameShouldBeShown && !limitReachedMessageShouldBeShown && !user.authLoaded

  const topicCardShouldBeShown =
    !gameShouldBeShown && !limitReachedMessageShouldBeShown && user.authLoaded;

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

          </div>}

          {gameShouldBeShown && renderGame()}

        </AnimatePresence>
      </LayoutGroup>
    </div>
  );
}
