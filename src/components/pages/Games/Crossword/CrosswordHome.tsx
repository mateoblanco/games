'use client';

import Crossword from "@/components/Crossword/Crossword"
import Prompt from "@/components/Prompt/Prompt"
import { GameType } from "@/store/atoms/common";
import { useAtom, } from "jotai";
import { useGameQueries } from "@/providers/GameQueriesProvider";
import GameIcon from "@/components/common/GameIcon/GameIcon";
import { useTranslations } from "next-intl";
import GamesLayout from "../GamesLayout/GamesLayout";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { useState } from "react";
import StartGame from "@/components/common/StartGame/StartGame";
import { useSetEmptyData } from "@/store/atoms/setters";
import { CrosswordGameConfig, GameConfig } from "@/store/atoms/common";
import { Difficulty } from "@/app/api/_server/logic/types";


const CrosswordHome = () => {
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
  const [startGame, setStartGame] = useState(false);
  const t = useTranslations('Prompt');
  const setEmptyData = useSetEmptyData();

  const {
    isLoading,
    onGenerateDailyCrossword,
    onGenerateThemedCrossword,
    onGenerateDailyCrosswordTopic,
  } = useGameQueries().crossword;


  const handleStart = () => {
    setStartGame(true);
  }

  const handleCancel = () => {
    setEmptyData();
    setStartGame(false);
  }

  const handleConfigChange = (config: GameConfig) => {
    setCrosswordData(prev => ({
      ...prev,
      gameConfig: config as CrosswordGameConfig,
    }));
  }

  const handleTopicChange = (topic: string) => {
    setCrosswordData(prev => ({
      ...prev,
      topic,
    }));
  }

  const handleDifficultyChange = (difficulty: Difficulty) => {
    setCrosswordData(prev => ({
      ...prev,
      difficulty,
    }));
  }


  const renderGame = () => {
    const gameAlreadyStarted = crosswordData.gameTime.minutes > 0 || crosswordData.gameTime.seconds > 0;
    if (startGame || gameAlreadyStarted) {
      return (
        <Crossword setStartGame={setStartGame} />
      )
    } else {
      return <StartGame
        isLoading={isLoading}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.CROSSWORD}
        gameConfig={crosswordData.gameConfig}
        onConfigChange={handleConfigChange}
        difficulty={crosswordData.difficulty}
        topic={crosswordData.topic}
      />;
    }

  }


  const hasGeneratedCrossword = !!crosswordData.game.grid?.length && crosswordData.game.annotations.length > 0;
  const gameShouldBeShown = isLoading || hasGeneratedCrossword;
  const promptShouldBeShown = !gameShouldBeShown;

  return (
    <GamesLayout gameType={GameType.CROSSWORD} isPlaying={startGame}>

      {promptShouldBeShown && <Prompt
        onGenerateThemed={onGenerateThemedCrossword}
        onGenerateDaily={onGenerateDailyCrossword}
        onGenerateDailyTopic={onGenerateDailyCrosswordTopic}
        heading={t('heading_crossword')}
        dailyGameLabel={t('daily_crossword')}
        dailyGameIcon={<GameIcon gameType={GameType.CROSSWORD} size={16} withBackground={true} />}
        gameType={GameType.CROSSWORD}
        difficulty={crosswordData.difficulty}
        topic={crosswordData.topic}
        dailyTopic={crosswordData.homeTopics.dailyTopic}
        exploreTopics={crosswordData.homeTopics.exploreTopics}
        homeTopicsLoaded={crosswordData.homeTopics.loaded}
        onSetTopic={handleTopicChange}
        onSetDifficulty={handleDifficultyChange}
      />}

      {gameShouldBeShown && renderGame()}

    </GamesLayout >

  )
}

export default CrosswordHome
