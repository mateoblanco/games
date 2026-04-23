import { useCallback, useEffect, useState } from "react";
import CrosswordGrid from "./CrosswordGrid/CrosswordGrid";
import Clues from "./Clues/Clues";
import styles from "./Crossword.module.scss";
import GameHeader from "../common/GameHeader/GameHeader";
import { useAtom, useSetAtom } from "jotai";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "./constants";
import { useTranslations } from "next-intl";
import { CheckMode, GameType, PowerUp, TimerMode } from "@/store/atoms/common";
import CrosswordEndGameModal from "./CrosswordEndGameModal";
import { usePowerUps } from "./usePowerUps";
import PowerUpButton from "../common/PowerUpButton/PowerUpButton";
import { getCompletedWordsFromUserInput, getWordCellKeys } from "./CrosswordGrid/Cell/helpers";
import { MenuItemSection } from "../base/Menu/Menu";
import Select from "../base/Select/Select";
import { useScopedCrosswordAtom, useScopedCrosswordMode } from "./CrosswordModeProvider";
import { useCrosswordQueries } from "@/hooks/GameQueries/useCrosswordQueries";
import { useMiniCrosswordQueries } from "@/hooks/GameQueries/useMiniCrosswordQueries";
import CheckAnswersIcon from "@/assets/icons/check_answers.svg";
import Popover from "../base/Popover/Popover";
import Spinner from "../base/Spinner/Spinner";
import { uiAtom } from "@/store/atoms/uiAtom";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useUser } from "@/providers/UserProvider";

type Props = {
  setStartGame: (start: boolean) => void;
  gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
}

const Crossword = (props: Props) => {
  const { setStartGame } = props;
  const [crosswordHeight, setCrosswordHeight] = useState(0);
  const crosswordAtom = useScopedCrosswordAtom();
  const mode = useScopedCrosswordMode();
  const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
  const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
  const t = useTranslations('Games.Crossword');
  const tStartGame = useTranslations('Games.Common.StartGame');
  const tCommon = useTranslations('Games.Common');
  const setUiData = useSetAtom(uiAtom);
  const { crosswordActions: classicCrosswordActions } = useCrosswordQueries();
  const { crosswordActions: miniCrosswordActions } = useMiniCrosswordQueries();
  const crosswordActions =
    props.gameType === GameType.MINI_CROSSWORD ? miniCrosswordActions : classicCrosswordActions;

  const { handleLetterPowerUp, handleWordPowerUp, isApplyingPowerUp } = usePowerUps(crosswordActions);
  const isHeaderActionPending = crosswordActions.isHeaderActionPending;
  const isCheckingManual = crosswordActions.isCheckingManual;
  const isGivingUp = crosswordActions.isGivingUp;
  const { isAuthenticated } = useUser();

  useEffect(() => {
    if (!crosswordData.finishedGame) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpenFinishedGameModal(true);
    trackEvent({
      eventName: "FinishGame",
      gameType: GameType.CROSSWORD,
      isGuest: !isAuthenticated,
      mode: crosswordData.gameMode,
      resultAnswers: crosswordData.game.scoreSnapshot.result,
      resultTime: crosswordData.gameTime.minutes * 60 + crosswordData.gameTime.seconds,
      resultPowerUps: crosswordData.game.scoreSnapshot.powerUpsUsed,
      resultMedal: crosswordData.game.scoreSnapshot.medal,
    })
  }, [crosswordData.finishedGame, crosswordData.game.scoreSnapshot.medal, crosswordData.game.scoreSnapshot.powerUpsUsed, crosswordData.game.scoreSnapshot.result, crosswordData.gameMode, crosswordData.gameTime.minutes, crosswordData.gameTime.seconds, isAuthenticated]);

  const handleClear = () => {
    if (crosswordData.finishedGame || isHeaderActionPending) return;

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

      trackEvent({
        eventName: "ClickClearGrid",
        gameType: GameType.CROSSWORD,
        isGuest: !isAuthenticated,
        mode: crosswordData.gameMode,
      })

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
    const sessionId = crosswordData.game.sessionId;
    if (!sessionId || crosswordData.finishedGame || isHeaderActionPending) return;

    trackEvent({
      eventName: "ClickGiveUp",
      gameType: GameType.CROSSWORD,
      isGuest: !isAuthenticated,
      mode: crosswordData.gameMode,
      resultAnswers: crosswordData.game.scoreSnapshot.result,
      resultTime: crosswordData.gameTime.minutes * 60 + crosswordData.gameTime.seconds,
      resultPowerUps: crosswordData.game.scoreSnapshot.powerUpsUsed,
      resultMedal: crosswordData.game.scoreSnapshot.medal,
    })

    void crosswordActions.giveUp({
      mode,
      sessionId,
    });
  }

  const handleHeaderQuit = useCallback(async () => {
    const sessionId = crosswordData.game.sessionId;
    if (isHeaderActionPending) return;

    if (sessionId && !crosswordData.finishedGame) {
      try {
        await crosswordActions.giveUp({
          mode,
          sessionId,
        });
      } catch {
        return;
      }
    }

    setStartGame(false);
  }, [crosswordActions, crosswordData.finishedGame, crosswordData.game.sessionId, isHeaderActionPending, mode, setStartGame]);

  const handleCheckResults = () => {
    const sessionId = crosswordData.game.sessionId;
    if (!sessionId || crosswordData.finishedGame || isHeaderActionPending) return;

    const completedWords = getCompletedWordsFromUserInput(
      crosswordData.game.annotations,
      crosswordData.game.userInput || []
    );

    trackEvent({
      eventName: "ClickCheckAnswers",
      gameType: GameType.CROSSWORD,
      isGuest: !isAuthenticated,
      mode: crosswordData.gameMode,
    })

    setCrosswordData((prev) => ({
      ...prev,
      game: {
        ...prev.game,
        manualCheckActive: true,
      },
    }));

    void crosswordActions.checkManual({
      mode,
      sessionId,
      words: completedWords,
    });
  }

  const handleCheckModeConfigChange = (checkMode: CheckMode) => {
    if (isHeaderActionPending) return;

    setCrosswordData(prev => ({
      ...prev,
      gameConfig: {
        ...prev.gameConfig,
        checkMode,
      },
    }));
  }

  const handleFeedbackClick = () => {
    trackEvent({
      eventName: "ClickGiveFeedback",
      gameType: GameType.CROSSWORD,
      isGuest: !isAuthenticated,
      mode: crosswordData.gameMode,
    })
    setUiData(prev => ({ ...prev, feedbackModalOpen: true }));
  }

  const headerMenuOptions: MenuItemSection[] = [

    {
      items: [
        // ...(crosswordData.gameConfig.checkMode === 'manual' ? [{
        //   type: "menu-item" as const,
        //   label: t('Header.Menu.check_results_label'),
        //   onClick: handleCheckResults,
        //   disabled: Boolean(crosswordData.finishedGame) || isHeaderActionPending,
        //   isLoading: isCheckingManual,
        // }] : []),
        {
          type: "menu-item" as const,
          label: t('Header.Menu.clear_label'),
          onClick: handleClear,
          disabled: Boolean(crosswordData.finishedGame) || isHeaderActionPending,
        },

      ],
    },
    {
      sectionTitle: t('Header.Menu.game_preferences_label'),
      items: [{
        type: "menu-render",
        label: tStartGame('check_mode_label'),
        renderAction: <Select
          options={[{ label: tStartGame('auto_check_mode_label'), value: 'auto' }, { label: tStartGame('manual_check_mode_label'), value: 'manual' }]}
          value={crosswordData.gameConfig.checkMode}
          onValueChange={handleCheckModeConfigChange}
          disabled={isHeaderActionPending}
          config={{
            align: 'end',
          }}
        />
      },
        // {
        //   type: "menu-render",
        //   renderAction: <Switch label={tStartGame('timer')} checked={crosswordData.gameConfig.timer.active} labelPosition="left" onChange={handleTimerConfigChange} />

        // }
      ],
    },
    {
      items: [
        {
          type: "menu-item",
          label: tCommon("Header.Menu.give_feedback_label"),
          onClick: handleFeedbackClick,
          disabled: Boolean(crosswordData.finishedGame) || isHeaderActionPending,
        },
        {
          type: "menu-item",
          label: tCommon("Header.Menu.give_up_label"),
          onClick: handleGiveUp,
          disabled: Boolean(crosswordData.finishedGame) || isHeaderActionPending,
          danger: true,
          isLoading: isGivingUp,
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
            onClick={() => {
              void handleLetterPowerUp();
            }}
            usesLeft={powerUp.uses}
            disabled={
              powerUp.uses <= 0 ||
              isHeaderActionPending ||
              isApplyingPowerUp ||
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
            onClick={() => {
              void handleWordPowerUp();
            }}
            usesLeft={powerUp.uses}
            disabled={
              powerUp.uses <= 0 ||
              isHeaderActionPending ||
              isApplyingPowerUp ||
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

  const timeMessage = `${String(crosswordData.gameTime?.minutes).padStart(2, "0")}:${String(crosswordData.gameTime?.seconds).padStart(2, "0")}`


  return (
    <div className={styles.wrapper}>
      <GameHeader
        scoreSnapshot={crosswordData.game.scoreSnapshot}
        timeSnapshot={crosswordData
          .gameConfig.timer.active ? timeMessage : undefined}
        topic={crosswordData.topic}
        gameMode={mode}
        gameType={props.gameType}
        isGameFinished={Boolean(crosswordData.finishedGame)}
        setStartGame={setStartGame}
        onQuit={handleHeaderQuit}
        mode={TimerMode.STOPWATCH}
        setTime={setTime}
        initialTime={crosswordData.gameTime!}
        menu={{
          itemsSections: headerMenuOptions,
        }}
        timerActive={crosswordData.gameConfig.timer.active}
        disableNavigation={isHeaderActionPending}
        disableMenu={isHeaderActionPending}
        disablePowerUps={isHeaderActionPending}

        powerUps={[
          ...crosswordData.gameConfig.powerUps
            .filter(powerUp => powerUp.active)
            .map(powerUp => ({
              render: renderPowerUp(powerUp),
            })),
        ]}

        otherActions={
          crosswordData.gameConfig.checkMode === 'manual' ? <Popover description={t('Header.Menu.check_results_label')}
            onClick={handleCheckResults}
            disabled={Boolean(crosswordData.finishedGame) || isHeaderActionPending}
          >
            <div className={styles.game_custom_action}>

              {isCheckingManual ? <Spinner size="small" /> : <CheckAnswersIcon width={14} height={14} />}
            </div>

          </Popover> : null
        }
      />
      <div className={styles.container}
        style={{
          '--media-query-clues-breakpoint': `${MEDIA_QUERY_CLUES_BREAKPOINT}px`
        } as React.CSSProperties}
      >
        <div className={styles.gridItem}>
          <CrosswordGrid setCrosswordHeight={setCrosswordHeight} gameType={props.gameType} />
        </div>
        <div className={styles.cluesItem}>
          <Clues crosswordHeight={crosswordHeight} gameType={props.gameType} />
        </div>

        <CrosswordEndGameModal
          openFinishedGameModal={openFinishedGameModal}
          setStartGame={setStartGame}
          setOpenFinishedGameModal={setOpenFinishedGameModal}
          gameMode={mode}
          gameType={props.gameType}
        />

      </div>
    </div>
  );
};

export default Crossword;
