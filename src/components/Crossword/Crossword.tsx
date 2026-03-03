import { useCallback, useEffect, useState } from "react";
import CrosswordGrid from "./CrosswordGrid/CrosswordGrid";
import Clues from "./Clues/Clues";
import styles from "./Crossword.module.scss";
import GameHeader from "../common/GameHeader/GameHeader";
import { CrosswordFinishedGame } from "@/store/atoms/crosswordAtom";
import { useAtom } from "jotai";
import useCellHandlers from "./CrosswordGrid/Cell/useCellHandlers";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "./constants";
import { useTranslations } from "next-intl";
import { CheckMode, GameType, PowerUp, TimerMode } from "@/store/atoms/common";
import CrosswordEndGameModal from "./CrosswordEndGameModal";
import { usePowerUps } from "./usePowerUps";
import PowerUpButton from "../common/PowerUpButton/PowerUpButton";
import { getCorrectWordCellKeys, getWordCellKeys } from "./CrosswordGrid/Cell/helpers";
import { MenuItemSection } from "../base/Menu/Menu";
import Select from "../base/Select/Select";
import Switch from "../base/Switch/Switch";
import { useScopedCrosswordAtom, useScopedCrosswordMode } from "./CrosswordModeProvider";


type Props = {
  setStartGame: (start: boolean) => void;
}

const Crossword = (props: Props) => {
  const { setStartGame } = props;
  const [crosswordHeight, setCrosswordHeight] = useState(0);
  const crosswordAtom = useScopedCrosswordAtom();
  const mode = useScopedCrosswordMode();
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
  const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
  const [prevFinishedGame, setPrevFinishedGame] = useState(crosswordData.finishedGame);
  const { isWordCompleteAndCorrect } = useCellHandlers();
  const t = useTranslations('Games.Crossword');
  const tStartGame = useTranslations('Games.Common.StartGame');

  const { handleLetterPowerUp, handleWordPowerUp } = usePowerUps();

  const mergeLockedCellKeys = useCallback((existingKeys: string[], newKeys: string[]) => {
    if (!newKeys.length) return existingKeys;
    const merged = Array.from(new Set([...existingKeys, ...newKeys]));
    return merged.length === existingKeys.length ? existingKeys : merged;
  }, []);

  if (crosswordData.finishedGame !== prevFinishedGame) {
    setPrevFinishedGame(crosswordData.finishedGame);
    if (crosswordData.finishedGame) {
      setOpenFinishedGameModal(true);
    }
  }

  // Check if the game is won
  useEffect(() => {
    if (crosswordData.finishedGame) return;
    if (!crosswordData.game.annotations.length) return;
    if (crosswordData.gameConfig.checkMode === 'manual' && !crosswordData.game.manualCheckActive) return;

    const allComplete = crosswordData.game.annotations.every((annotation) =>
      isWordCompleteAndCorrect(annotation)
    );

    if (allComplete) {
      setCrosswordData((prev) => ({
        ...prev,
        finishedGame: CrosswordFinishedGame.WON,
        game: {
          ...prev.game,
          activeCell: null,
          activeWord: null,
        },
      }));
    }
  }, [
    crosswordData.game.annotations,
    crosswordData.finishedGame,
    crosswordData.game.userInput,
    crosswordData.gameConfig.checkMode,
    crosswordData.game.manualCheckActive,
    isWordCompleteAndCorrect,
    setCrosswordData,
  ]);

  useEffect(() => {
    if (crosswordData.gameConfig.checkMode === 'auto') return;
    if (!crosswordData.game.annotations.length || !crosswordData.game.grid) return;

    const nextLockedCellKeys = getCorrectWordCellKeys(
      crosswordData.game.annotations,
      crosswordData.game.userInput || [],
      crosswordData.game.grid
    );

    if (!nextLockedCellKeys.length) return;

    setCrosswordData((prev) => {
      const mergedLockedCellKeys = mergeLockedCellKeys(prev.game.lockedCellKeys, nextLockedCellKeys);
      if (mergedLockedCellKeys === prev.game.lockedCellKeys) {
        return prev;
      }

      return {
        ...prev,
        game: {
          ...prev.game,
          lockedCellKeys: mergedLockedCellKeys,
        },
      };
    });
  }, [
    crosswordData.game.annotations,
    crosswordData.gameConfig.checkMode,
    crosswordData.game.grid,
    crosswordData.game.userInput,
    mergeLockedCellKeys,
    setCrosswordData,
  ]);


  const handleClear = () => {
    setCrosswordData(prev => {
      const preservedUserInput: string[][] = [];
      const lockedCellKeySet = new Set(prev.game.lockedCellKeys);

      prev.game.lockedCellKeys.forEach((cellKey) => {
        const [rowString, colString] = cellKey.split("-");
        const row = Number(rowString);
        const col = Number(colString);
        const currentCellValue = prev.game.userInput?.[row]?.[col];
        if (!currentCellValue) return;

        if (!preservedUserInput[row]) {
          preservedUserInput[row] = [];
        }
        preservedUserInput[row][col] = currentCellValue;
      });

      const lockedWordIndexes = new Set(
        prev.game.annotations
          .filter((annotation) => getWordCellKeys(annotation).every((cellKey) => lockedCellKeySet.has(cellKey)))
          .map((annotation) => annotation.index)
      );

      return {
        ...prev,
        game: {
          ...prev.game,
          userInput: preservedUserInput,
          powerUpLetterCells: prev.game.powerUpLetterCells.filter((cellKey) => lockedCellKeySet.has(cellKey)),
          powerUpWordIndexes: prev.game.powerUpWordIndexes.filter((wordIndex) => lockedWordIndexes.has(wordIndex)),
          manualCheckActive: false,
        },
      };
    });
  }

  const handleGiveUp = () => {
    setCrosswordData(prev => ({
      ...prev,
      finishedGame: CrosswordFinishedGame.GIVE_UP,
      game: {
        ...prev.game,
        lockedCellKeys: [],
      },
    }));
  }

  const handleCheckResults = () => {
    setCrosswordData((prev) => {
      if (!prev.game.grid) {
        return {
          ...prev,
          game: {
            ...prev.game,
            manualCheckActive: true,
          },
        };
      }

      const nextLockedCellKeys = getCorrectWordCellKeys(prev.game.annotations, prev.game.userInput || [], prev.game.grid);
      return {
        ...prev,
        game: {
          ...prev.game,
          manualCheckActive: true,
          lockedCellKeys: mergeLockedCellKeys(prev.game.lockedCellKeys, nextLockedCellKeys),
        },
      };
    });
  }

  // const handlePrint = async () => {
  //   const [{ pdf }, { default: MiniCrosswordPdfDocument }] = await Promise.all([
  //     import("@react-pdf/renderer"),
  //     import("./Pdf/MiniCrosswordPdfDocument"),
  //   ]);

  //   const blob = await pdf(<MiniCrosswordPdfDocument />).toBlob();
  //   const pdfUrl = URL.createObjectURL(blob);

  //   window.open(pdfUrl, "_blank", "noopener,noreferrer");
  //   setTimeout(() => URL.revokeObjectURL(pdfUrl), 60_000);
  // }

  const handleCheckModeConfigChange = (checkMode: CheckMode) => {

    setCrosswordData(prev => ({
      ...prev,
      gameConfig: {
        ...prev.gameConfig,
        checkMode,
      },
    }));
  }

  const handleTimerConfigChange = (timerActive: boolean) => {
    setCrosswordData(prev => ({
      ...prev,
      gameConfig: {
        ...prev.gameConfig,
        timer: { ...prev.gameConfig.timer, active: timerActive },
      },
    }));
  }

  const headerMenuOptions: MenuItemSection[] = [

    {
      items: [
        ...(crosswordData.gameConfig.checkMode === 'manual' ? [{
          type: "menu-item" as const,
          label: t('Header.Menu.check_results_label'),
          onClick: handleCheckResults,
          disabled: Boolean(crosswordData.finishedGame),
        }] : []),
        {
          type: "menu-item" as const,
          label: t('Header.Menu.clear_label'),
          onClick: handleClear,
          disabled: Boolean(crosswordData.finishedGame),
        },

      ],
    },
    {
      sectionTitle: "Game preferences",
      items: [{
        type: "menu-render",
        label: tStartGame('check_mode_label'),
        renderAction: <Select
          options={[{ label: tStartGame('auto_check_mode_label'), value: 'auto' }, { label: tStartGame('manual_check_mode_label'), value: 'manual' }]}
          value={crosswordData.gameConfig.checkMode}
          onValueChange={handleCheckModeConfigChange}
          config={{
            align: 'end',
          }}
        />
      },
      {
        type: "menu-render",
        renderAction: <Switch label={tStartGame('timer')} checked={crosswordData.gameConfig.timer.active} labelPosition="left" onChange={handleTimerConfigChange} />

      }],
    },
    {
      items: [
        {
          type: "menu-item",
          label: t('Header.Menu.give_up_label'),
          onClick: handleGiveUp,
          disabled: Boolean(crosswordData.finishedGame),
          danger: true,
        }
      ]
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
              !crosswordData.game.activeCell ||
              !crosswordData.game.grid ||
              crosswordData.game.grid[crosswordData.game.activeCell.row]?.[crosswordData.game.activeCell.col] === '#'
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
              !crosswordData.game.activeWord ||
              !crosswordData.game.grid
            }
          />

        )
      }
      default:
        return null;
    }
  }

  return (
    <div className={styles.wrapper}>
      <GameHeader
        topic={crosswordData.topic}
        gameMode={mode}
        gameType={GameType.CROSSWORD}
        isGameFinished={Boolean(crosswordData.finishedGame)}
        setStartGame={setStartGame}
        mode={TimerMode.STOPWATCH}
        setTime={setTime}
        initialTime={crosswordData.gameTime!}
        menu={{
          itemsSections: headerMenuOptions,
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
          gameMode={mode}

        />

      </div>
    </div>
  );
};

export default Crossword;
