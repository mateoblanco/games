import { useEffect, useState } from "react";
import CrosswordGrid from "./CrosswordGrid/CrosswordGrid";
import Clues from "./Clues/Clues";
import styles from "./Crossword.module.scss";
import Header from "../common/Header/Header";
import StartGame from "../common/StartGame/StartGame";
import { GameType } from "@/store/atoms/gameAtom";
import { FinishedGame } from "@/store/atoms/crosswordAtom";
import { useAtom } from "jotai";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import useCellHandlers from "./CrosswordGrid/Cell/useCellHandlers";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "./constants";

import { useTranslations } from "next-intl";
import { useSetEmptyData } from "@/store/atoms/setters";
import { CrosswordGameConfig, GameConfig, PowerUp, TimerMode } from "@/store/atoms/common";
import CrosswordEndGameModal from "./CrosswordEndGameModal";
import { usePowerUps } from "./usePowerUps";
import { useGameQueries } from "@/providers/GameQueriesProvider";
import PowerUpButton from "../common/PowerUpButton/PowerUpButton";



const Crossword = () => {
  const [crosswordHeight, setCrosswordHeight] = useState(0);
  const [startGame, setStartGame] = useState(false);
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
  const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
  const { isWordCompleteAndCorrect } = useCellHandlers();
  const t = useTranslations('Games.Crossword');
  const setEmptyData = useSetEmptyData();
  const { handleLetterPowerUp, handleWordPowerUp } = usePowerUps();
  const {
    isLoading,
  } = useGameQueries();

  // Check if the game is won
  useEffect(() => {
    if (crosswordData.finishedGame) return;
    if (!crosswordData.annotations.length) return;
    if (!crosswordData.gameConfig.autoCheck && !crosswordData.manualCheckActive) return;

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
    crosswordData.gameConfig.autoCheck,
    crosswordData.manualCheckActive,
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


  const handleClear = () => {
    setCrosswordData(prev => ({
      ...prev,
      userInput: [],
      powerUpLetterCells: [],
      powerUpWordIndexes: [],
    }));
  }

  const handleGiveUp = () => {
    setCrosswordData(prev => ({
      ...prev,
      finishedGame: FinishedGame.REVEALED,
    }));
  }

  const handleCheckResults = () => {
    setCrosswordData(prev => ({ ...prev, manualCheckActive: true }));
  }

  const headerMenuOptions = [
    ...(!crosswordData.gameConfig.autoCheck ? [{
      label: t('Header.Menu.check_results_label'),
      onClick: handleCheckResults,
      disabled: Boolean(crosswordData.finishedGame),
    }] : []),
    {
      label: t('Header.Menu.clear_label'),
      onClick: handleClear,
      disabled: Boolean(crosswordData.finishedGame),
    },
    {
      label: t('Header.Menu.give_up_label'),
      onClick: handleGiveUp,
      disabled: Boolean(crosswordData.finishedGame),
    }
  ]


  const setTime = (time: { minutes: number, seconds: number }) => {
    setCrosswordData(prev => ({
      ...prev,
      gameTime: time,
    }));
  }

  const renderPowerUp = (powerUp: PowerUp,) => {
    switch (powerUp.type) {
      case "letter": {
        return (
          <PowerUpButton
            key="letter-power-up"
            type="letter"
            onClick={handleLetterPowerUp}
            usesLeft={powerUp.uses}
            disabled={
              powerUp.uses <= 0 ||
              !crosswordData.activeCell ||
              !crosswordData.grid ||
              crosswordData.grid[crosswordData.activeCell.row]?.[crosswordData.activeCell.col] === '#'
            }
          />
        )
      }
      case "word": {
        return (
          <PowerUpButton
            key="word-power-up"
            type="word"
            onClick={handleWordPowerUp}
            usesLeft={powerUp.uses}
            disabled={
              powerUp.uses <= 0 ||
              !crosswordData.activeWord ||
              !crosswordData.grid
            }
          />

        )
      }
      default:
        return null;
    }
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
      return <>
        <Header
          isGameFinished={Boolean(crosswordData.finishedGame)}
          mode={TimerMode.STOPWATCH}
          setTime={setTime}
          initialTime={crosswordData.gameTime!}
          menu={{
            options: headerMenuOptions,
          }}
          timerActive={crosswordData.gameConfig.timer.active}

          powerUps={[
            ...crosswordData.gameConfig.powerUps
              .filter(powerUp => powerUp.active)
              .map(powerUp => ({
                render: renderPowerUp(powerUp),
              })),
          ]}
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

          <CrosswordEndGameModal
            openFinishedGameModal={openFinishedGameModal}
            setStartGame={setStartGame}
            setOpenFinishedGameModal={setOpenFinishedGameModal}
          />

        </div>
      </>
    } else {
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

  return (
    renderGame()
  );
};

export default Crossword;
