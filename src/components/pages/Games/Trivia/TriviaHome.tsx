'use client';

import Prompt from "@/components/Prompt/Prompt"
import { GameType } from "@/store/atoms/common";
import { useAtom, } from "jotai";
import { useGameQueries } from "@/providers/GameQueriesProvider";
import GameIcon from "@/components/common/GameIcon/GameIcon";
import { useTranslations } from "next-intl";
import GamesLayout from "../GamesLayout/GamesLayout";
import { useState } from "react";
import StartGame from "@/components/common/StartGame/StartGame";
import { useSetEmptyData } from "@/store/atoms/setters";
import { GameConfig, TriviaGameConfig } from "@/store/atoms/common";
import Trivia from "@/components/Trivia/Trivia";
import { triviaAtom } from "@/store/atoms/triviaAtom";
import { Difficulty } from "@/app/api/_server/logic/types";


const TriviaHome = () => {
  const [triviaData, setTriviaData] = useAtom(triviaAtom);
  const [startGame, setStartGame] = useState(false);
  const t = useTranslations('Prompt');
  const setEmptyData = useSetEmptyData();

  const {
    isLoading,
    onGenerateDailyTrivia,
    onGenerateThemedTrivia,
    onGenerateDailyTopicTrivia,
  } = useGameQueries().trivia;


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


  const renderGame = () => {
    const gameAlreadyStarted = triviaData.questions.some(question =>
      (question.userAnswerId !== null && question.userAnswerId !== undefined)
      || question.status === "timed_out"
      || question.powerUp === "skip"
    ) || triviaData.finishedGame;

    if (startGame || gameAlreadyStarted) {
      return (
        <Trivia setStartGame={setStartGame} />
      )
    } else {
      return <StartGame
        isLoading={isLoading}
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


  const hasGeneratedTrivia = triviaData.questions.length > 0;
  const gameShouldBeShown = isLoading || hasGeneratedTrivia;
  const promptShouldBeShown = !gameShouldBeShown;

  return (
    <GamesLayout gameType={GameType.TRIVIA} isPlaying={startGame}>

      {promptShouldBeShown && <Prompt
        onGenerateThemed={onGenerateThemedTrivia}
        onGenerateDaily={onGenerateDailyTrivia}
        onGenerateDailyTopic={onGenerateDailyTopicTrivia}
        heading={t('heading_trivia')}
        dailyGameLabel={t('daily_trivia')}
        dailyGameIcon={<GameIcon gameType={GameType.TRIVIA} size={16} withBackground={true} />}
        gameType={GameType.TRIVIA}
        difficulty={triviaData.difficulty}
        topic={triviaData.topic}
        dailyTopic={triviaData.homeTopics.dailyTopic}
        exploreTopics={triviaData.homeTopics.exploreTopics}
        homeTopicsLoaded={triviaData.homeTopics.loaded}
        onSetTopic={handleTopicChange}
        onSetDifficulty={handleDifficultyChange}
      />}

      {gameShouldBeShown && renderGame()}

    </GamesLayout >

  )
}

export default TriviaHome
