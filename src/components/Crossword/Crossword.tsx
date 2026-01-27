import { useEffect, useState } from "react";
import CrosswordGrid from "./CrosswordGrid/CrosswordGrid";
import Clues from "./Clues/Clues";
import styles from "./Crossword.module.scss";
import Header from "../common/Header/Header";
import StartGame from "../common/StartGame/StartGame";
import { GameType } from "@/store/atoms/gameAtom";
import {  FinishedGame } from "@/store/atoms/crosswordAtom";
import { useAtom, useSetAtom } from "jotai";
import { gameAtom } from "@/store/atoms/gameAtom";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import useCellHandlers from "./CrosswordGrid/Cell/useCellHandlers";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "./constants";
import EndGameModal from "./EndGameModal/EndGameModal";
import { useTranslations } from "next-intl";
import { useSetEmptyData } from "@/store/atoms/setters";


const Crossword = () => {
  const [crosswordHeight, setCrosswordHeight] = useState(0);
  const [startGame, setStartGame] = useState(false);
  const setGameData = useSetAtom(gameAtom);
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
  const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
  const { isWordCompleteAndCorrect } = useCellHandlers();
  const t = useTranslations('Games.Crossword.Header.Menu');
  const setEmptyData = useSetEmptyData();
  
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
    setEmptyData();
  }


  const handleTryAnotherTopic = () => {
    setEmptyData();
    setStartGame(false);
    setOpenFinishedGameModal(false);
  }

  const handleClear = () => {
    setCrosswordData(prev => ({
      ...prev,
      userInput: [],
    }));
  }

  const handleReveal = () => {
    setCrosswordData(prev => ({
      ...prev,
      finishedGame: FinishedGame.REVEALED,
    }));
  }

  const headerMenuOptions = [
    {
      label: t('clear_label'),
      onClick: handleClear,
      disabled: Boolean(crosswordData.finishedGame),
    },
    {
      label: t('reveal_label'),
      onClick: handleReveal,
      disabled: Boolean(crosswordData.finishedGame),
    }
  ]


  const setTime = (time: { minutes: number, seconds: number }) => {
    setCrosswordData(prev => ({
      ...prev,
      gameTime: time,
    }));
  }



  const renderGame = () => {
    const gameAlreadyStarted = crosswordData.gameTime.minutes > 0 || crosswordData.gameTime.seconds > 0;

    if (startGame || gameAlreadyStarted) {
      return <>
        <Header
          isGameFinished={Boolean(crosswordData.finishedGame)}
          setTime={setTime}
          time={crosswordData.gameTime!}
          menu={{
            options: headerMenuOptions,
          }}
        />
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
