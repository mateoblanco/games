'use client';

import Crossword from "@/components/Crossword/Crossword";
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

const MiniCrosswordHome = () => {
  const [uiData, setUiData] = useAtom(uiAtom);
  const { dailyStatusLoaded } = useUser();
  const t = useTranslations('Prompt');

  const [dailyCrosswordData, setDailyCrosswordData] = useAtom(miniCrosswordDailyAtom);
  const setEmptyData = useSetEmptyData();

  const { daily } = useMiniCrosswordQueries();

  const crosswordData = dailyCrosswordData;
  const setCrosswordData = setDailyCrosswordData;

  const hasGeneratedDailyCrossword =
    Boolean(dailyCrosswordData.game.grid?.length) && dailyCrosswordData.game.annotations.length > 0;
  const gameShouldBeShown = daily.isLoading || hasGeneratedDailyCrossword;
  const dailyGamesShouldBeShown = !gameShouldBeShown;

  useEffect(() => {
    setUiData(prev => ({ ...prev, gameActive: GameType.MINI_CROSSWORD, isPlaying: false }));
  }, [setUiData]);

  const handleStartGameChange = (start: boolean) => {
    setUiData(prev => ({ ...prev, isPlaying: start }));
  };

  const handleStart = () => {
    const hasGeneratedCrossword =
      Boolean(crosswordData.game.grid?.length) && crosswordData.game.annotations.length > 0;

    if (!hasGeneratedCrossword) {
      return;
    }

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
        <CrosswordModeProvider mode="daily" gameType={GameType.MINI_CROSSWORD}>
          <Crossword setStartGame={handleStartGameChange} gameType={GameType.MINI_CROSSWORD} />
        </CrosswordModeProvider>
      );
    }

    return (
      <StartDailyGame
        isLoading={daily.isLoading}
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
    <div className={styles.container}>
      <div className={styles.content}>

        {dailyGamesShouldBeShown && <div className={styles.daily_games_container}>
          <div className={styles.heading_container}>
            <h1 className={styles.heading}>{t('heading_daily_mini_crossword')}</h1>
          </div>
          <DailyGames
            gameType={GameType.MINI_CROSSWORD}
            dailyStatusLoaded={dailyStatusLoaded}
            playedByDateLocale={dailyCrosswordData.dailyPlayedByDateLocale}
            onSelectDate={(dateKey) => { void daily.onGetDaily(dateKey); }}
          />
        </div>}
      </div>
      {gameShouldBeShown && renderDailyGame()}
    </div>
  );
}

export default MiniCrosswordHome;
