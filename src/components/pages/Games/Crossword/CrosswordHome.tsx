import Crossword from "@/components/Crossword/Crossword"
import Prompt from "@/components/Prompt/Prompt"
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { useAtom, useAtomValue } from "jotai";
import { useGameQueries } from "@/providers/GameQueriesProvider";
import GameIcon from "@/components/common/GameIcon/GameIcon";
import { useTranslations } from "next-intl";
import GamesLayout from "../GamesLayout/GamesLayout";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { useState } from "react";
import StartGame from "@/components/common/StartGame/StartGame";
import { useSetEmptyData } from "@/store/atoms/setters";
import { CrosswordGameConfig, GameConfig } from "@/store/atoms/common";


const CrosswordHome = () => {
  const gameData = useAtomValue(gameAtom);
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
  const [startGame, setStartGame] = useState(false);
  const t = useTranslations('Prompt');
  const setEmptyData = useSetEmptyData();

  const {
    isLoading,
    onGenerateDailyCrossword,
    onGenerateThemedCrossword,
    onGenerateDailyCrosswordTopic,
  } = useGameQueries();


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



  const renderGame = () => {
    const gameAlreadyStarted = crosswordData.gameTime.minutes > 0 || crosswordData.gameTime.seconds > 0;
    if (startGame || gameAlreadyStarted) {
      return (
        <Crossword setStartGame={setStartGame} />
      )
    } else if(gameData.activeGame){
      return <StartGame
        isLoading={isLoading || !crosswordData.grid}
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.CROSSWORD}
        gameConfig={crosswordData.gameConfig}
        onConfigChange={handleConfigChange}
      />;
    }

  }


  const promptShouldBeShown = !gameData.activeGame;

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
      />}

      {renderGame()}

    </GamesLayout >

  )
}

export default CrosswordHome
