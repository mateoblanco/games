'use client';

import Crossword from "@/components/Crossword/Crossword";
import { CrosswordModeProvider } from "@/components/Crossword/CrosswordModeProvider";
import Prompt from "@/components/common/Prompt/Prompt";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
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
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import styles from './CrosswordHome.module.scss';
import { uiAtom } from "@/store/atoms/uiAtom";
import DailyGames from "@/components/common/DailyGames/DailyGames";
import { createDailyPlayKey, toUtcDateKey } from "@/store/atoms/commonCrosswordTypes";

const CrosswordHome = () => {
  const [uiData, setUiData] = useAtom(uiAtom);
  const { dailyStatusLoaded } = useUser();

  const [themedCrosswordData, setThemedCrosswordData] = useAtom(crosswordThemedAtom);
  const [dailyCrosswordData, setDailyCrosswordData] = useAtom(crosswordDailyAtom);
  const [mode, setMode] = useState<GameMode>("themed");
  const t = useTranslations('Prompt');
  const locale = useLocale();
  const setEmptyData = useSetEmptyData();

  const { themed, daily } = useCrosswordQueries();
  // const onGetDaily = daily.onGetDaily;

  const crosswordData = mode === "daily" ? dailyCrosswordData : themedCrosswordData;
  const setCrosswordData = mode === "daily" ? setDailyCrosswordData : setThemedCrosswordData;
  const activeQuery = mode === "daily" ? daily : themed;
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

  const handleGameModeChange = (nextMode: GameMode) => {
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
        difficulty={dailyCrosswordData.difficulty}
        alreadyPlayedToday={dailyAlreadyPlayed}
        dailyStatusLoaded={dailyStatusLoaded}
      />
    );
  };

  const hasGeneratedCrossword = Boolean(crosswordData.game.grid?.length) && crosswordData.game.annotations.length > 0;
  const gameShouldBeShown = activeQuery.isLoading || hasGeneratedCrossword;
  const promptShouldBeShown = mode === "themed" && !gameShouldBeShown;

  const dailyGamesShouldBeShown = mode === "daily" && !gameShouldBeShown;


  return (
    <>
      <div className={styles.container}>
        {!uiData.isPlaying && !gameShouldBeShown && (
          <ToggleGroup
            value={mode}
            gameType={GameType.CROSSWORD}
            onChange={(value) => handleGameModeChange(value as GameMode)}
            options={[
              { label: t('game_mode_themed'), value: 'themed' },
              { label: t('game_mode_daily'), value: 'daily' },
            ]}
          />
        )}

        {promptShouldBeShown && (
          <Prompt
            onGenerateThemed={themed.onGenerate}
            heading={t('heading_crossword')}
            gameType={GameType.CROSSWORD}
            difficulty={themedCrosswordData.difficulty}
            topic={themedCrosswordData.topic}
            exploreTopics={themedCrosswordData.exploreTopics.topics}
            exploreTopicsLoaded={themedCrosswordData.exploreTopics.loaded}
            onSetTopic={handleTopicChange}
            onSetDifficulty={handleDifficultyChange}
          />
        )}

        {dailyGamesShouldBeShown && (
          <DailyGames
            heading="Play a daily crossword"
            dailyGames={dailyCards}
            onSelectDate={(dateKey) => { void daily.onGetDaily(dateKey); }}
          />
        )}

        {gameShouldBeShown && (mode === "daily" ? renderDailyGame() : renderThemedGame())}
      </div>
    </ >
  );
}

export default CrosswordHome;
