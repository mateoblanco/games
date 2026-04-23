'use client';

import Crossword from "@/components/Crossword/Crossword";
import { CrosswordModeProvider } from "@/components/Crossword/CrosswordModeProvider";
import Prompt from "@/components/common/Prompt/Prompt";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import { canGuestAccessGameMode } from "@/config/games";
import { Difficulty } from "@/server/logic/types";
import ToggleGroup from "@/components/base/ToggleGroup/ToggleGroup";
import { useCrosswordQueries } from "@/hooks/GameQueries/useCrosswordQueries";
import { useUser } from "@/providers/UserProvider";
import { GameConfig, GameMode, GameType, CrosswordGameConfig } from "@/store/atoms/common";
import {
  crosswordDailyAtom,
  crosswordThemedAtom,
} from "@/store/atoms/crosswordAtom";
import { useSetEmptyData } from "@/store/atoms/setters";
import { useAtom } from "jotai";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import styles from './CrosswordHome.module.scss';
import { uiAtom } from "@/store/atoms/uiAtom";
import DailyGames from "@/components/common/DailyGames/DailyGames";
import GuestThemedMessage from "@/components/common/ThemedMessage/ThemedMessage";
import { useDeviceType } from "@/hooks/useDeviceType";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

const CrosswordHome = () => {

  const [uiData, setUiData] = useAtom(uiAtom);
  const user = useUser();
  const { dailyStatusLoaded, isAuthenticated } = user;

  const [themedCrosswordData, setThemedCrosswordData] = useAtom(crosswordThemedAtom);
  const [dailyCrosswordData, setDailyCrosswordData] = useAtom(crosswordDailyAtom);
  const [mode, setMode] = useState<GameMode>("themed");
  const t = useTranslations('Prompt');
  const setEmptyData = useSetEmptyData();

  const { themed, daily } = useCrosswordQueries();

  const crosswordData = mode === "daily" ? dailyCrosswordData : themedCrosswordData;
  const setCrosswordData = mode === "daily" ? setDailyCrosswordData : setThemedCrosswordData;
  const activeQuery = mode === "daily" ? daily : themed;
  const [isPromptFocused, setIsPromptFocused] = useState(false);

  const { isMobile, isTablet } = useDeviceType();

  useEffect(() => {
    trackEvent({
      eventName: "AccessEvent",
      page: "CrosswordHome",
      isGuest: !isAuthenticated,
      device: isMobile ? "Mobile" : isTablet ? "Tablet" : "Desktop",
    })
  }, [])


  useEffect(() => {
    setUiData(prev => ({ ...prev, gameActive: GameType.CROSSWORD, isPlaying: false }));
  }, [setUiData]);

  const handleStartGameChange = (start: boolean) => {
    setUiData(prev => ({ ...prev, isPlaying: start }));
  };

  const handleStart = () => {
    const hasGeneratedCrossword =
      Boolean(crosswordData.game.grid?.length) && crosswordData.game.annotations.length > 0;

    if (mode === "daily" && !hasGeneratedCrossword) {
      return;
    }

    handleStartGameChange(true);
  };

  const handleCancel = () => {
    activeQuery.cancel();
    setEmptyData(mode === "daily" ? "crossword-daily" : "crossword-themed");
    handleStartGameChange(false);
  };

  const handleConfigChange = (config: GameConfig) => {
    setCrosswordData(prev => ({
      ...prev,
      gameConfig: config as CrosswordGameConfig,
    }));
  };

  const handleTopicChange = (topic: string) => {
    setCrosswordData(prev => ({
      ...prev,
      topic,
    }));
  };

  const handleDifficultyChange = (difficulty: Difficulty) => {
    setCrosswordData(prev => ({
      ...prev,
      difficulty,
    }));
  };

  const handleLanguageChange = (language: string) => {
    setCrosswordData(prev => ({
      ...prev,
      language,
    }));
  };

  const handleGameModeChange = (nextMode: GameMode) => {
    trackEvent({
      eventName: "ClickSwitchGameMode",
      gameType: GameType.CROSSWORD,
      mode: nextMode,
      isGuest: !isAuthenticated,
    })
    setMode(nextMode);
    handleStartGameChange(false);
  };

  const renderThemedGame = () => {
    const gameAlreadyStarted = themedCrosswordData.gameTime.minutes > 0 || themedCrosswordData.gameTime.seconds > 0;

    if (uiData.isPlaying || gameAlreadyStarted) {
      return (
        <CrosswordModeProvider mode="themed" gameType={GameType.CROSSWORD}>
          <Crossword setStartGame={handleStartGameChange} gameType={GameType.CROSSWORD} />
        </CrosswordModeProvider>
      );
    }

    return (
      <StartThemedGame
        isLoading={themed.isLoading}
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

  const renderDailyGame = () => {
    const gameAlreadyStarted = dailyCrosswordData.gameTime.minutes > 0 || dailyCrosswordData.gameTime.seconds > 0;

    if (uiData.isPlaying || gameAlreadyStarted) {
      return (
        <CrosswordModeProvider mode="daily" gameType={GameType.CROSSWORD}>
          <Crossword setStartGame={handleStartGameChange} gameType={GameType.CROSSWORD} />
        </CrosswordModeProvider>
      );
    }

    return (
      <StartDailyGame
        isLoading={daily.isLoading}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.CROSSWORD}
        gameConfig={dailyCrosswordData.gameConfig}
        onConfigChange={handleConfigChange}
        dailyStatusLoaded={dailyStatusLoaded}
        language={dailyCrosswordData.language}
      />
    );
  };

  const canCurrentUserAccessMode = isAuthenticated || canGuestAccessGameMode(GameType.CROSSWORD, mode);
  const themedLimitReached = isAuthenticated
    && user.themedGenerationLimits.crossword.remaining !== null
    && user.themedGenerationLimits.crossword.remaining <= 0;
  const hasGeneratedCrossword = Boolean(crosswordData.game.grid?.length) && crosswordData.game.annotations.length > 0;
  const gameShouldBeShown = activeQuery.isLoading || hasGeneratedCrossword;
  const guestThemedMessageShouldBeShown = mode === "themed" && !canCurrentUserAccessMode && isPromptFocused;
  const limitReachedMessageShouldBeShown = mode === "themed" && themedLimitReached && !gameShouldBeShown;
  
  const promptShouldBeShown =
    mode === "themed" && !gameShouldBeShown && !guestThemedMessageShouldBeShown && !limitReachedMessageShouldBeShown;

  const dailyGamesShouldBeShown = mode === "daily" && !gameShouldBeShown;

  return (
    <div className={styles.container}>
      <LayoutGroup>
        <AnimatePresence mode="popLayout">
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
                  gameType={GameType.CROSSWORD}
                  onChange={(value) => handleGameModeChange(value as GameMode)}
                  options={[
                    { label: t('game_mode_themed'), value: 'themed' },
                    { label: t('game_mode_daily'), value: 'daily' },
                  ]}
                />
              </motion.div>
            )}

            {guestThemedMessageShouldBeShown
              && <motion.div className={styles.prompt_container}>
                <GuestThemedMessage gameType={GameType.CROSSWORD} />
              </motion.div>
            }

            {limitReachedMessageShouldBeShown
              && <motion.div className={styles.prompt_container}>
                <GuestThemedMessage gameType={GameType.CROSSWORD} variant="limit-reached" />
              </motion.div>
            }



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
                  <h1 className={styles.heading}>{t('heading_crossword')}</h1>
                  {isAuthenticated && <p className={styles.subtitle}>{t('themed_quota_subtitle')}</p>}
                </motion.div>

                <Prompt
                  onGenerate={themed.onGenerate}
                  onSetTopic={handleTopicChange}
                  onSetDifficulty={handleDifficultyChange}
                  onSetLanguage={handleLanguageChange}
                  gameType={GameType.CROSSWORD}
                  difficulty={themedCrosswordData.difficulty}
                  topic={themedCrosswordData.topic}
                  language={themedCrosswordData.language}
                  exploreTopics={themedCrosswordData.exploreTopics.topics || []}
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
                  }}
                >
                  <h1 className={styles.heading}>{t('heading_daily_crossword')}</h1>
                </motion.div>
                <DailyGames
                  gameType={GameType.CROSSWORD}
                  dailyStatusLoaded={dailyStatusLoaded}
                  dailyAvailability={dailyCrosswordData.dailyAvailability}
                  onSelectDate={(dateKey) => { void daily.onGetDaily(dateKey); }}
                  playedByDateLocale={dailyCrosswordData.dailyPlayedByDateLocale}
                />
              </motion.div>
            )}

          </div>}

          {gameShouldBeShown && (mode === "daily" ? renderDailyGame() : renderThemedGame())}
        </AnimatePresence>
      </LayoutGroup>
    </div>

  );
}

export default CrosswordHome;
