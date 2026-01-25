import { useEffect, useState } from "react";
import CrosswordGrid from "./CrosswordGrid/CrosswordGrid";
import Clues from "./Clues/Clues";
import styles from "./Crossword.module.scss";
import Header from "./Header/Header";
import StartGame from "../common/StartGame/StartGame";
import { emptyGameData, GameType } from "@/store/atoms/gameAtom";
import { emptyCrosswordData, FinishedGame } from "@/store/atoms/crosswordAtom";
import { useAtom, useSetAtom } from "jotai";
import { gameAtom } from "@/store/atoms/gameAtom";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import useCellHandlers from "./CrosswordGrid/Cell/useCellHandlers";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "./constants";
import EndGameModal from "./EndGameModal/EndGameModal";


const Crossword = () => {
  const [crosswordHeight, setCrosswordHeight] = useState(0);
  const [startGame, setStartGame] = useState(false);
  const setGameData = useSetAtom(gameAtom);
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
  const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
  const { isWordCompleteAndCorrect } = useCellHandlers();

  // Check if the game is won
  useEffect(() => {
    if (crosswordData.finishedGame) return;
    if (!crosswordData.annotations.length) return;

    const allComplete = crosswordData.annotations.every((annotation) =>
      isWordCompleteAndCorrect(annotation)
    );

    if (allComplete) {
      setCrosswordData((prev) => ({
        ...prev,
        finishedGame: FinishedGame.WON,
        activeCell: null,
        activeWord: null,
      }));
    }
  }, [
    crosswordData.annotations,
    crosswordData.finishedGame,
    crosswordData.userInput,
    isWordCompleteAndCorrect,
    setCrosswordData,
  ]);

  useEffect(() => {
    if (crosswordData.finishedGame) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpenFinishedGameModal(true);
    }
  }, [crosswordData.finishedGame]);

  const handleStart = () => {
    setStartGame(true);
  }

  const handleCancel = () => {
    setGameData(emptyGameData);
    setCrosswordData(emptyCrosswordData);
  }


  const handleTryAnotherTopic = () => {
    setGameData(emptyGameData);
    setCrosswordData(emptyCrosswordData);
    setStartGame(false);
    setOpenFinishedGameModal(false);
  }


  const renderGame = () => {
    if (startGame) {
      return <>
        <Header />
        <div className={styles.container}
          style={{
            '--media-query-clues-breakpoint': `${MEDIA_QUERY_CLUES_BREAKPOINT}px`
          } as React.CSSProperties}
        >
          <div className={styles.gridItem}>
            <CrosswordGrid setCrosswordHeight={setCrosswordHeight} />
          </div>
          <div className={styles.cluesItem}>
            <Clues crosswordHeight={crosswordHeight} />
          </div>

          <EndGameModal
            openModal={openFinishedGameModal}
            onOpenChange={setOpenFinishedGameModal}
            onTryAnotherTopic={handleTryAnotherTopic}
          />

        </div>
      </>
    } else {
      return <StartGame
        onStart={handleStart}
        onCancel={handleCancel}
        gameType={GameType.CROSSWORD}
      />;
    }
  }

  return (
    renderGame()
  );
};

export default Crossword;
