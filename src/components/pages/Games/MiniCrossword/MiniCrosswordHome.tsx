'use client';

import Crossword from "@/components/Crossword/Crossword";
import { CrosswordModeProvider } from "@/components/Crossword/CrosswordModeProvider";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import { useMiniCrosswordQueries } from "@/hooks/GameQueries/useMiniCrosswordQueries";
import { useUser } from "@/providers/UserProvider";
import { GameConfig, GameType, CrosswordGameConfig } from "@/store/atoms/common";

import { useSetEmptyData } from "@/store/atoms/setters";
import { useAtom } from "jotai";
import { useEffect, useRef } from "react";
import styles from './MiniCrosswordHome.module.scss';
import { uiAtom } from "@/store/atoms/uiAtom";
import { miniCrosswordDailyAtom } from "@/store/atoms/miniCrosswordAtom";

const MiniCrosswordHome = () => {
  const [uiData, setUiData] = useAtom(uiAtom);
  const { dailyStatusLoaded } = useUser();

  const [dailyCrosswordData, setDailyCrosswordData] = useAtom(miniCrosswordDailyAtom);
  const setEmptyData = useSetEmptyData();

  const {  daily } = useMiniCrosswordQueries();

  const dailyIsLoading = daily.isLoading;
  const onGetDaily = daily.onGetDaily;

  const crosswordData = dailyCrosswordData;
  const setCrosswordData = setDailyCrosswordData;
  const dailyAlreadyPlayed = dailyCrosswordData.dailyAlreadyPlayed;
  const hasRequestedDailyRef = useRef(false);


  useEffect(() => {
    setUiData(prev => ({ ...prev, gameActive: GameType.MINI_CROSSWORD, isPlaying: false }));
  }, [setUiData]);

  useEffect(() => {

    if (!dailyStatusLoaded) {
      return;
    }

    if (dailyAlreadyPlayed) {
      return;
    }

    const hasGeneratedDailyCrossword =
      Boolean(dailyCrosswordData.game.grid?.length) && dailyCrosswordData.game.annotations.length > 0;

    if (hasGeneratedDailyCrossword || dailyIsLoading) {
      return;
    }

    if (hasRequestedDailyRef.current) {
      return;
    }

    hasRequestedDailyRef.current = true;
    void onGetDaily();
  }, [
    dailyStatusLoaded,
    dailyAlreadyPlayed,
    dailyCrosswordData.game.grid,
    dailyCrosswordData.game.annotations.length,
    dailyIsLoading,
    onGetDaily,
  ]);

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
        difficulty={dailyCrosswordData.difficulty}
        alreadyPlayedToday={dailyAlreadyPlayed}
        dailyStatusLoaded={dailyStatusLoaded}
      />
    );
  };

  const hasGeneratedCrossword = Boolean(crosswordData.game.grid?.length) && crosswordData.game.annotations.length > 0;
  const gameShouldBeShown =
    dailyStatusLoaded ||
    dailyIsLoading ||
    hasGeneratedCrossword ||
    dailyAlreadyPlayed;

  return (
    <>
      <div className={styles.container}>
        {renderDailyGame()}
      </div>
    </ >
  );
}

export default MiniCrosswordHome;
