import Prompt from "@/components/Prompt/Prompt"
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { useAtom, useAtomValue } from "jotai";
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


const TriviaHome = () => {
  const gameData = useAtomValue(gameAtom);
  const [triviaData, setTriviaData] = useAtom(triviaAtom);
  const [startGame, setStartGame] = useState(false);
  const t = useTranslations('Prompt');
  const setEmptyData = useSetEmptyData();

  const {
    isLoading,
    onGenerateDailyTrivia,
    onGenerateThemedTrivia,
    onGenerateDailyTopicTrivia,
  } = useGameQueries();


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


  const renderGame = () => {
    const gameAlreadyStarted = triviaData.questions.some(question => question.userAnswerIndex !== null && question.userAnswerIndex !== undefined) || triviaData.finishedGame;

    if (startGame || gameAlreadyStarted) {
      return (
        <Trivia setStartGame={setStartGame} />
      )
    } else if (gameData.activeGame) {
      return <StartGame
        isLoading={isLoading || !triviaData.questions.length}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.TRIVIA}
        gameConfig={triviaData.gameConfig}
        onConfigChange={handleConfigChange}
      />
    }

  }


  const promptShouldBeShown = !gameData.activeGame;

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
      />}

      {renderGame()}

    </GamesLayout >

  )
}

export default TriviaHome
