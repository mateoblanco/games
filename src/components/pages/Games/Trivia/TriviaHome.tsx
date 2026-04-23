'use client';

import Prompt from "@/components/common/Prompt/Prompt";
import { GameConfig, GameMode, GameType, TriviaGameConfig } from "@/store/atoms/common";
import { useAtom } from "jotai";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import { useSetEmptyData } from "@/store/atoms/setters";
import Trivia from "@/components/Trivia/Trivia";
import { triviaDailyAtom, triviaThemedAtom } from "@/store/atoms/triviaAtom";
import { Difficulty } from "@/server/logic/types";
import ToggleGroup from "@/components/base/ToggleGroup/ToggleGroup";
import styles from './TriviaHome.module.scss';
import { useTriviaQueries } from "@/hooks/GameQueries/useTriviaQueries";
import { TriviaModeProvider } from "@/components/Trivia/TriviaModeProvider";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useUser } from "@/providers/UserProvider";
import DailyGames from "@/components/common/DailyGames/DailyGames";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { canGuestAccessGameMode } from "@/config/games";
import GuestThemedMessage from "@/components/common/ThemedMessage/ThemedMessage";
import { useDeviceType } from "@/hooks/useDeviceType";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

const TriviaHome = () => {
  const [uiData, setUiData] = useAtom(uiAtom);

  const [themedTriviaData, setThemedTriviaData] = useAtom(triviaThemedAtom);
  const [dailyTriviaData, setDailyTriviaData] = useAtom(triviaDailyAtom);
  const [mode, setMode] = useState<GameMode>("themed");
  const t = useTranslations("Prompt");
  const setEmptyData = useSetEmptyData();

  const { themed, daily } = useTriviaQueries();

  const triviaData = mode === "daily" ? dailyTriviaData : themedTriviaData;
  const setTriviaData = mode === "daily" ? setDailyTriviaData : setThemedTriviaData;
  const activeQuery = mode === "daily" ? daily : themed;
  const user = useUser();
  const { dailyStatusLoaded, isAuthenticated } = user;
  const [isPromptFocused, setIsPromptFocused] = useState(false);

  const { isMobile, isTablet } = useDeviceType();

  useEffect(() => {
    trackEvent({
      eventName: "AccessEvent",
      page: "TriviaHome",
      isGuest: !isAuthenticated,
      device: isMobile ? "Mobile" : isTablet ? "Tablet" : "Desktop",
    })
  }, [])

  useEffect(() => {
    setUiData(prev => ({ ...prev, gameActive: GameType.TRIVIA, isPlaying: false }));
  }, [setUiData]);

  const handleStartGameChange = (start: boolean) => {
    setUiData(prev => ({ ...prev, isPlaying: start }));
  };


  const handleStart = () => {
    if (mode === "daily" && dailyTriviaData.questions.length === 0) {
      return;
    }
    handleStartGameChange(true);
  };

  const handleCancel = () => {
    activeQuery.cancel();
    setEmptyData(mode);
    handleStartGameChange(false);
  };

  const handleConfigChange = (config: GameConfig) => {
    setTriviaData(prev => ({
      ...prev,
      gameConfig: config as TriviaGameConfig,
    }));
  };

  const handleTopicChange = (topic: string) => {
    setTriviaData(prev => ({
      ...prev,
      topic,
    }));
  };

  const handleDifficultyChange = (difficulty: Difficulty) => {
    setTriviaData(prev => ({
      ...prev,
      difficulty,
    }));
  };

  const handleLanguageChange = (language: string) => {
    setTriviaData(prev => ({
      ...prev,
      language,
    }));
  };

  const handleGameModeChange = (nextMode: GameMode) => {
    trackEvent({
      eventName: "ClickSwitchGameMode",
      gameType: GameType.TRIVIA,
      mode: nextMode,
      isGuest: !isAuthenticated,
    })
    setMode(nextMode);
    handleStartGameChange(false);
  };

  const renderThemedGame = () => {
    if (uiData.isPlaying) {
      return (
        <TriviaModeProvider mode="themed">
          <Trivia setStartGame={handleStartGameChange} />
        </TriviaModeProvider>
      );
    }

    return (
      <StartThemedGame
        isLoading={themed.isLoading}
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

  const renderDailyGame = () => {
    if (uiData.isPlaying) {
      return (
        <TriviaModeProvider mode="daily">
          <Trivia setStartGame={handleStartGameChange} />
        </TriviaModeProvider>
      );
    }

    return (
      <StartDailyGame
        isLoading={daily.isLoading}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.TRIVIA}
        gameConfig={dailyTriviaData.gameConfig}
        onConfigChange={handleConfigChange}
        dailyStatusLoaded={dailyStatusLoaded}
        language={dailyTriviaData.language}
      />
    );
  };

  const canCurrentUserAccessMode = isAuthenticated || canGuestAccessGameMode(GameType.TRIVIA, mode);
  const themedLimitReached = isAuthenticated
    && user.themedGenerationLimits.trivia.remaining !== null
    && user.themedGenerationLimits.trivia.remaining <= 0;
  const hasGeneratedTrivia = triviaData.questions.length > 0;
  const gameShouldBeShown = activeQuery.isLoading || hasGeneratedTrivia;
  const guestThemedMessageShouldBeShown = mode === "themed" && !canCurrentUserAccessMode && isPromptFocused;
  const limitReachedMessageShouldBeShown = mode === "themed" && themedLimitReached && !gameShouldBeShown;
  const promptShouldBeShown = mode === "themed" && !gameShouldBeShown && !guestThemedMessageShouldBeShown && !limitReachedMessageShouldBeShown;
  const dailyGamesShouldBeShown = mode === "daily" && !gameShouldBeShown;

  return (
    <LayoutGroup>
      <AnimatePresence mode="popLayout">

        <div className={styles.container}>
          {(promptShouldBeShown || (!uiData.isPlaying && !gameShouldBeShown)) && <div className={styles.content}>

            {!uiData.isPlaying && !gameShouldBeShown && (
              <motion.div initial={{
                opacity: 0,
                y: 20,
              }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  y: 20,
                }}
                transition={{
                  delay: 0.1,
                }}>

                <ToggleGroup
                  value={mode}
                  gameType={GameType.TRIVIA}
                  onChange={(value) => handleGameModeChange(value as GameMode)}
                  options={[
                    { label: t("game_mode_themed"), value: "themed" },
                    { label: t("game_mode_daily"), value: "daily" },
                  ]}
                />
              </motion.div>
            )}

            {guestThemedMessageShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <GuestThemedMessage gameType={GameType.TRIVIA} />
              </motion.div>
            )}

            {limitReachedMessageShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <GuestThemedMessage gameType={GameType.TRIVIA} variant="limit-reached" />
              </motion.div>
            )}

            {promptShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <motion.div className={styles.heading_container}

                  initial={{
                    opacity: 0,
                    y: 20,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  exit={{
                    opacity: 0,
                    y: 20,
                  }}
                  transition={{
                    delay: 0.1,
                  }}
                >
                  <h1 className={styles.heading}>{t('heading_trivia')}</h1>
                  {isAuthenticated && <p className={styles.subtitle}>{t('themed_quota_subtitle')}</p>}
                </motion.div>

                <Prompt
                  onGenerate={themed.onGenerate}
                  onSetTopic={handleTopicChange}
                  onSetDifficulty={handleDifficultyChange}
                  onSetLanguage={handleLanguageChange}
                  gameType={GameType.TRIVIA}
                  difficulty={themedTriviaData.difficulty}
                  topic={themedTriviaData.topic}
                  exploreTopics={themedTriviaData.exploreTopics.topics || []}
                  language={themedTriviaData.language}
                  isFocused={isPromptFocused}
                  setIsFocused={setIsPromptFocused}
                />
              </motion.div>
            )}

            {dailyGamesShouldBeShown && (
              <motion.div className={styles.prompt_container}>
                <motion.div className={styles.heading_container}
                  initial={{
                    opacity: 0,
                    y: 20,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  exit={{
                    opacity: 0,
                    y: 20,
                  }}
                  transition={{
                    delay: 0.1,
                  }}>
                  <h1 className={styles.heading}>{t('heading_daily_trivia')}</h1>
                </motion.div>
                <DailyGames
                  gameType={GameType.TRIVIA}
                  dailyStatusLoaded={dailyStatusLoaded}
                  dailyAvailability={dailyTriviaData.dailyAvailability}
                  playedByDateLocale={dailyTriviaData.dailyPlayedByDateLocale}
                  onSelectDate={(dateKey) => { void daily.onGetDaily(dateKey); }}
                />
              </motion.div>
            )}

          </div>}



          {gameShouldBeShown && (mode === "daily" ? renderDailyGame() : renderThemedGame())}
        </div>
      </AnimatePresence>
    </LayoutGroup>
  );
};

export default TriviaHome;
