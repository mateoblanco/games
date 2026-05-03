'use client';

import Crossword from "@/components/Crossword/Crossword";
import { CrosswordGameProvider } from "@/components/Crossword/CrosswordGameProvider";
import { CrosswordModeProvider } from "@/components/Crossword/CrosswordModeProvider";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import { useMiniCrosswordQueries } from "@/hooks/GameQueries/useMiniCrosswordQueries";
import { useUser } from "@/providers/UserProvider";
import { GameConfig, GameType, CrosswordGameConfig } from "@/store/atoms/common";
import { useSetEmptyData } from "@/store/atoms/setters";
import { useAtom } from "jotai";
import { useEffect } from "react";
import styles from './MiniCrosswordHome.module.scss';
import { uiAtom } from "@/store/atoms/uiAtom";
import { miniCrosswordDailyAtom } from "@/store/atoms/miniCrosswordAtom";
import DailyGames from "@/components/common/DailyGames/DailyGames";
import { useTranslations } from "next-intl";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useDeviceType } from "@/hooks/useDeviceType";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

const MiniCrosswordHome = () => {
  const [uiData, setUiData] = useAtom(uiAtom);
  const { dailyStatusLoaded,isAuthenticated } = useUser();
  const t = useTranslations('Prompt');

  const [dailyCrosswordData, setDailyCrosswordData] = useAtom(miniCrosswordDailyAtom);
  const setEmptyData = useSetEmptyData();

  const { daily } = useMiniCrosswordQueries();

  const setCrosswordData = setDailyCrosswordData;

  const hasGeneratedDailyCrossword =
    Boolean(dailyCrosswordData.game.grid?.length) && dailyCrosswordData.game.annotations.length > 0;
  const hasPreparedDailyCrossword = dailyCrosswordData.dailyAvailability === "available" || hasGeneratedDailyCrossword;
  const gameShouldBeShown = daily.isLoading || daily.isStarting || hasPreparedDailyCrossword;
  const dailyGamesShouldBeShown = !gameShouldBeShown;

  const { isMobile, isTablet } = useDeviceType();

  useEffect(() => {
    trackEvent({
      eventName: "AccessEvent",
      page: "MiniCrosswordHome",
      isGuest: !isAuthenticated,
      device: isMobile ? "Mobile" : isTablet ? "Tablet" : "Desktop",
    })
  }, [])

  useEffect(() => {
    setUiData(prev => ({ ...prev, gameActive: GameType.MINI_CROSSWORD, isPublicGame: false, isPlaying: false }));
  }, [setUiData]);

  const handleStartGameChange = (start: boolean) => {
    setUiData(prev => ({ ...prev, isPlaying: start }));
  };

  const handleStart = async () => {
    if (dailyCrosswordData.dailyAvailability !== "available") {
      return;
    }

    await daily.onStart?.();
    handleStartGameChange(true);
  };

  const handleCancel = () => {
    daily.cancel();
    setEmptyData("mini-crossword-daily");
    handleStartGameChange(false);
  };

  const handleConfigChange = (config: GameConfig) => {
    setCrosswordData(prev => ({
      ...prev,
      gameConfig: config as CrosswordGameConfig,
    }));
  };

  const renderDailyGame = () => {
    const gameAlreadyStarted = dailyCrosswordData.gameTime.minutes > 0 || dailyCrosswordData.gameTime.seconds > 0;

    if (uiData.isPlaying || gameAlreadyStarted) {
      return (
        <CrosswordGameProvider
          gameType={GameType.MINI_CROSSWORD}
          setStartGame={handleStartGameChange}
        >
          <CrosswordModeProvider mode="daily" gameType={GameType.MINI_CROSSWORD}>
            <Crossword />
          </CrosswordModeProvider>
        </CrosswordGameProvider>
      );
    }

    return (
      <StartDailyGame
        isLoading={daily.isLoading}
        isStarting={daily.isStarting}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.MINI_CROSSWORD}
        gameConfig={dailyCrosswordData.gameConfig}
        onConfigChange={handleConfigChange}
        dailyStatusLoaded={dailyStatusLoaded}
        language={dailyCrosswordData.language}
      />
    );
  };


  return (
    <LayoutGroup>
      <AnimatePresence mode="popLayout">

        <div className={styles.container}>
          {((!uiData.isPlaying && !gameShouldBeShown)) && <div className={styles.content}>

            {dailyGamesShouldBeShown && <motion.div className={styles.daily_games_container}>
             

              <DailyGames
                gameType={GameType.MINI_CROSSWORD}
                heading={t('heading_daily_mini_crossword')}
                dailyStatusLoaded={dailyStatusLoaded}
                dailyAvailability={dailyCrosswordData.dailyAvailability}
                playedByDateLocale={dailyCrosswordData.dailyPlayedByDateLocale}
                onSelectDate={(dateKey) => { void daily.onGetDaily(dateKey); }}
              />
            </motion.div>}
          </div>}
          {gameShouldBeShown && renderDailyGame()}
        </div>
      </AnimatePresence>
    </LayoutGroup>
  );
}

export default MiniCrosswordHome;
