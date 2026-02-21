import { useCallback, useEffect, useState } from "react";
import CrosswordGrid from "./CrosswordGrid/CrosswordGrid";
import Clues from "./Clues/Clues";
import styles from "./Crossword.module.scss";
import GameHeader from "../common/GameHeader/GameHeader";
import { FinishedGame } from "@/store/atoms/crosswordAtom";
import { useAtom } from "jotai";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import useCellHandlers from "./CrosswordGrid/Cell/useCellHandlers";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "./constants";
import { useTranslations } from "next-intl";
import { PowerUp, TimerMode } from "@/store/atoms/common";
import CrosswordEndGameModal from "./CrosswordEndGameModal";
import { usePowerUps } from "./usePowerUps";
import PowerUpButton from "../common/PowerUpButton/PowerUpButton";


type Props = {
  setStartGame: (start: boolean) => void;
}

const Crossword = (props: Props) => {
  const { setStartGame } = props;
  const [crosswordHeight, setCrosswordHeight] = useState(0);
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
  const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
  const [prevFinishedGame, setPrevFinishedGame] = useState(crosswordData.finishedGame);
  const { isWordCompleteAndCorrect } = useCellHandlers();
  const t = useTranslations('Games.Crossword');
  const { handleLetterPowerUp, handleWordPowerUp } = usePowerUps();

  if (crosswordData.finishedGame !== prevFinishedGame) {
    setPrevFinishedGame(crosswordData.finishedGame);
    if (crosswordData.finishedGame) {
      setOpenFinishedGameModal(true);
    }
  }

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

  const handlePrint = async () => {
    const [{ pdf }, { default: MiniCrosswordPdfDocument }] = await Promise.all([
      import("@react-pdf/renderer"),
      import("./Pdf/MiniCrosswordPdfDocument"),
    ]);

    const blob = await pdf(<MiniCrosswordPdfDocument />).toBlob();
    const pdfUrl = URL.createObjectURL(blob);

    window.open(pdfUrl, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(pdfUrl), 60_000);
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
    },
    {
      label: t('Header.Menu.print_label'),
      onClick: handlePrint,
    }
  ]


  const setTime = useCallback((time: { minutes: number, seconds: number }) => {
    setCrosswordData(prev => {
      const currentTime = prev.gameTime;
      if (
        currentTime &&
        currentTime.minutes === time.minutes &&
        currentTime.seconds === time.seconds
      ) {
        return prev;
      }

      return {
        ...prev,
        gameTime: time,
      };
    });
  }, [setCrosswordData]);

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

  return (
    <>
      <GameHeader
        isGameFinished={Boolean(crosswordData.finishedGame)}
        setStartGame={setStartGame}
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
  );
};

export default Crossword;
