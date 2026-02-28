'use client';

import Crossword from "@/components/Crossword/Crossword"
import Prompt from "@/components/Prompt/Prompt"
import { GameMode, GameType } from "@/store/atoms/common";
import { useAtom, } from "jotai";
import GameIcon from "@/components/common/GameIcon/GameIcon";
import { useTranslations } from "next-intl";
import Layout from "../../common/Layout/Layout";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { useState } from "react";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import { useSetEmptyData } from "@/store/atoms/setters";
import { CrosswordGameConfig, GameConfig } from "@/store/atoms/common";
import { Difficulty } from "@/app/api/_server/logic/types";
import ToggleGroup from "@/components/base/ToggleGroup/ToggleGroup";
import styles from './CrosswordHome.module.scss';
import { useCrosswordQueries } from "@/hooks/GameQueries/useCrosswordQueries";

const CrosswordHome = () => {
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
  const [startGame, setStartGame] = useState(false);
  const t = useTranslations('Prompt');
  const setEmptyData = useSetEmptyData();

  const { themed, daily } = useCrosswordQueries()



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

  const handleGameModeChange = (gameMode: GameMode) => {
    setCrosswordData(prev => ({
      ...prev,
      gameMode,
    }));
    // if (gameMode === 'daily') {
    //   onGenerateDailyCrossword();
    // }
  }


  const renderGame = () => {
    const gameAlreadyStarted = crosswordData.gameTime.minutes > 0 || crosswordData.gameTime.seconds > 0;
    if (startGame || gameAlreadyStarted) {
      return (
        <Crossword setStartGame={setStartGame} />
      )
    } else {
      return <StartThemedGame
        isLoading={themed.isLoading}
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
  const gameShouldBeShown = themed.isLoading || daily.isLoading || hasGeneratedCrossword;
  const promptShouldBeShown = !gameShouldBeShown;

  return (
    <Layout gameType={GameType.CROSSWORD} isPlaying={startGame} showNav={true}>
      <div className={styles.container}>

        {!startGame && <ToggleGroup
          value={crosswordData.gameMode}
          gameType={GameType.CROSSWORD}
          onChange={(value) => handleGameModeChange(value as GameMode)}
          options={[
            { label: t('game_mode_themed'), value: 'themed' },
            { label: t('game_mode_daily'), value: 'daily' },
          ]}
        />}

        {promptShouldBeShown && <Prompt
          onGenerateThemed={themed.onGenerate}
          heading={t('heading_crossword')}
          dailyGameLabel={t('daily_crossword')}
          dailyGameIcon={<GameIcon gameType={GameType.CROSSWORD} size={16} withBackground={true} />}
          gameType={GameType.CROSSWORD}
          difficulty={crosswordData.difficulty}
          topic={crosswordData.topic}
          exploreTopics={crosswordData.exploreTopics.topics}
          exploreTopicsLoaded={crosswordData.exploreTopics.loaded}
          onSetTopic={handleTopicChange}
          onSetDifficulty={handleDifficultyChange}
        />}

        {gameShouldBeShown && renderGame()}
      </div>

    </Layout >

  )
}

export default CrosswordHome
