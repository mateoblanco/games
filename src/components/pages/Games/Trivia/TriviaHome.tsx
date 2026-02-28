'use client';

import Prompt from "@/components/Prompt/Prompt"
import { GameMode, GameType } from "@/store/atoms/common";
import { useAtom, } from "jotai";
import GameIcon from "@/components/common/GameIcon/GameIcon";
import { useTranslations } from "next-intl";
import Layout from "../../common/Layout/Layout";
import { useState } from "react";
import StartThemedGame from "@/components/common/StartGame/StartThemedGame/StartThemedGame";
import StartDailyGame from "@/components/common/StartGame/StartDailyGame/StartDailyGame";
import { useSetEmptyData } from "@/store/atoms/setters";
import { GameConfig, TriviaGameConfig } from "@/store/atoms/common";
import Trivia from "@/components/Trivia/Trivia";
import { triviaAtom } from "@/store/atoms/triviaAtom";
import { Difficulty } from "@/app/api/_server/logic/types";
import ToggleGroup from "@/components/base/ToggleGroup/ToggleGroup";
import styles from './TriviaHome.module.scss';
import { useTriviaQueries } from "@/hooks/GameQueries/useTriviaQueries";

const TriviaHome = () => {
  const [triviaData, setTriviaData] = useAtom(triviaAtom);
  const [startGame, setStartGame] = useState(false);
  const t = useTranslations('Prompt');
  const setEmptyData = useSetEmptyData();

  const { themed, daily } = useTriviaQueries()

  const handleStart = () => {
    setStartGame(true);
  }

  const handleCancel = () => {
    setEmptyData();
    setStartGame(false);
  }

  const handleConfigChange = (config: GameConfig) => {
    setTriviaData(prev => ({
      ...prev,
      gameConfig: config as TriviaGameConfig,
    }));
  }

  const handleTopicChange = (topic: string) => {
    setTriviaData(prev => ({
      ...prev,
      topic,
    }));
  }

  const handleDifficultyChange = (difficulty: Difficulty) => {
    setTriviaData(prev => ({
      ...prev,
      difficulty,
    }));
  }

  const handleGameModeChange = (gameMode: GameMode) => {
    setTriviaData(prev => ({
      ...prev,
      gameMode,
    }));
  }


  const renderThemedGame = () => {
    if (startGame) {
      return <Trivia setStartGame={setStartGame} />
    } else {
      return <StartThemedGame
        isLoading={themed.isLoading}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.TRIVIA}
        gameConfig={triviaData.gameConfig}
        onConfigChange={handleConfigChange}
        difficulty={triviaData.difficulty}
        topic={triviaData.topic}
      />
    }
  }

  const renderDailyGame = () => {
    if (startGame) {
      return <Trivia setStartGame={setStartGame} />
    } else {
      return <StartDailyGame
        isLoading={daily.isLoading}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.TRIVIA}
        gameConfig={triviaData.gameConfig}
        onConfigChange={handleConfigChange}
        difficulty={triviaData.difficulty}
        topic={triviaData.topic}
      />
    }
  }

  const renderGame = () => {
    if (triviaData.gameMode === 'themed') {
      return renderThemedGame();
    } else if (triviaData.gameMode === 'daily') {
      return renderDailyGame();
    } else {
      return null;
    }
  }



  const hasGeneratedTrivia = triviaData.questions.length > 0;
  const gameShouldBeShown = themed.isLoading || daily.isLoading || hasGeneratedTrivia || triviaData.gameMode === 'daily';

  const promptShouldBeShown = !gameShouldBeShown;

  //como separar daily y themed?
  //teher un provider aca y pasarle el triviaData que se esa jugando?

  return (
    <Layout gameType={GameType.TRIVIA} isPlaying={startGame} showNav={true}>
      <div className={styles.container}>

        {!startGame && <ToggleGroup
          value={triviaData.gameMode}
          gameType={GameType.TRIVIA}
          onChange={(value) => handleGameModeChange(value as GameMode)}
          options={[
            { label: t('game_mode_themed'), value: 'themed' },
            { label: t('game_mode_daily'), value: 'daily' },
          ]}
        />}

        {promptShouldBeShown && <Prompt
          onGenerateThemed={themed.onGenerate}
          heading={t('heading_trivia')}
          dailyGameLabel={t('daily_trivia')}
          dailyGameIcon={<GameIcon gameType={GameType.TRIVIA} size={16} withBackground={true} />}
          gameType={GameType.TRIVIA}
          difficulty={triviaData.difficulty}
          topic={triviaData.topic}
          exploreTopics={triviaData.exploreTopics.topics}
          exploreTopicsLoaded={triviaData.exploreTopics.loaded}
          onSetTopic={handleTopicChange}
          onSetDifficulty={handleDifficultyChange}
        />}

        {gameShouldBeShown && renderGame()}

      </div>

    </Layout >

  )
}

export default TriviaHome
