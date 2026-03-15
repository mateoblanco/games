'use client';

import Crossword from "@/components/Crossword/Crossword";
import { CrosswordModeProvider } from "@/components/Crossword/CrosswordModeProvider";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import { useMiniCrosswordQueries } from "@/hooks/GameQueries/useMiniCrosswordQueries";
import { useUser } from "@/providers/UserProvider";
import { GameConfig, GameType, CrosswordGameConfig } from "@/store/atoms/common";

import { useSetEmptyData } from "@/store/atoms/setters";
import { useAtom } from "jotai";
import { useLocale } from "next-intl";
import { useEffect, useMemo } from "react";
import styles from './MiniCrosswordHome.module.scss';
import { uiAtom } from "@/store/atoms/uiAtom";
import { miniCrosswordDailyAtom } from "@/store/atoms/miniCrosswordAtom";
import DailyGames from "@/components/common/DailyGames/DailyGames";
import { createDailyPlayKey, toUtcDateKey } from "@/store/atoms/commonCrosswordTypes";

const MiniCrosswordHome = () => {
  const [uiData, setUiData] = useAtom(uiAtom);
  const { dailyStatusLoaded } = useUser();

  const [dailyCrosswordData, setDailyCrosswordData] = useAtom(miniCrosswordDailyAtom);
  const setEmptyData = useSetEmptyData();
  const locale = useLocale();

  const {  daily } = useMiniCrosswordQueries();

  const crosswordData = dailyCrosswordData;
  const setCrosswordData = setDailyCrosswordData;
  const recentDailyDateKeys = useMemo(() => {
    const keys: string[] = [];
    const today = new Date();

    for (let index = 0; index < 4; index += 1) {
      const nextDate = new Date(today);
      nextDate.setUTCDate(today.getUTCDate() - index);
      keys.push(toUtcDateKey(nextDate));
    }

    return keys;
  }, []);
  const selectedDailyDate = dailyCrosswordData.selectedDailyDate ?? recentDailyDateKeys[0];
  const selectedDailyPlayKey = createDailyPlayKey(locale, selectedDailyDate);
  const dailyAlreadyPlayed = dailyCrosswordData.dailyPlayedByDateLocale[selectedDailyPlayKey] ?? false;
  const dailyCards = useMemo(() => {
    return recentDailyDateKeys.map((dateKey) => {
      const key = createDailyPlayKey(locale, dateKey);
      return {
        dateKey,
        played: dailyCrosswordData.dailyPlayedByDateLocale[key] ?? false,
      };
    });
  }, [dailyCrosswordData.dailyPlayedByDateLocale, locale, recentDailyDateKeys]);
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


  return (
    <>
      <div className={styles.container}>
        {dailyGamesShouldBeShown && (
          <DailyGames
            heading="Play a daily mini crossword"
            dailyGames={dailyCards}
            onSelectDate={(dateKey) => { void daily.onGetDaily(dateKey); }}
          />
        )}
        {gameShouldBeShown && renderDailyGame()}
      </div>
    </ >
  );
}

export default MiniCrosswordHome;
