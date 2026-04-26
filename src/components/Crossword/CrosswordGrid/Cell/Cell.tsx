import { CrosswordData, CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { GameType } from "@/store/atoms/common";
import classNames from "classnames";
import { useAtom } from "jotai";
import { useCallback, useMemo } from "react";
import { useScopedCrosswordAtom } from "../../CrosswordModeProvider";
import { useActiveWordHighlightWave } from "../ActiveWordHighlightWaveContext";
import { useCorrectWordWave } from "../CorrectWordWaveContext";
import AnimatedCellShell from "./AnimatedCellShell";
import { getWordKey } from "./helpers";
import styles from "./Cell.module.scss";
import useCellAnimation from "./useCellAnimation";
import useCellAutoCheck from "./useCellAutoCheck";
import useCellHandlers from "./useCellHandlers";
import useCellSelection from "./useCellSelection";

type Props = {
    isBlockedCell: boolean;
    row: number;
    col: number;
    inputRefs: React.RefObject<{ [key: string]: HTMLInputElement | null }>;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
}

const Cell = (props: Props) => {
    const { inputRefs } = props;
    const { wave: activeWordHighlightWave, bumpWave: bumpActiveWordHighlightWave } = useActiveWordHighlightWave();
    const { payload: correctWordPayload } = useCorrectWordWave();
    const crosswordAtom = useScopedCrosswordAtom();
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);

    const grid = crosswordData.game.grid!;
    const currentDirection = crosswordData.game.currentDirection!;
    const userInput = useMemo(() => crosswordData.game.userInput || [], [crosswordData.game.userInput]);
    const activeCell = crosswordData.game.activeCell || null;
    const activeWord = crosswordData.game.activeWord || null;
    const solvedWordKeys = useMemo(() => crosswordData.game.solvedWordKeys || [], [crosswordData.game.solvedWordKeys]);
    const solvedWordKeySet = useMemo(() => new Set(solvedWordKeys), [solvedWordKeys]);
    const pendingWordKeys = useMemo(() => crosswordData.game.pendingWordKeys || [], [crosswordData.game.pendingWordKeys]);
    const pendingCellKeys = useMemo(() => crosswordData.game.pendingCellKeys || [], [crosswordData.game.pendingCellKeys]);
    const pendingWordKeySet = useMemo(() => new Set(pendingWordKeys), [pendingWordKeys]);
    const pendingCellKeySet = useMemo(() => new Set(pendingCellKeys), [pendingCellKeys]);
    const isFinishedGame = crosswordData.finishedGame === CrosswordFinishedGame.GIVE_UP || crosswordData.finishedGame === CrosswordFinishedGame.WON || crosswordData.finishedGame === CrosswordFinishedGame.LOST;

    const {
        getWordsAtCell,
        getWordAtCell,
        getNextCell,
        getPrevCell,
        isBlocked,
        getWordStartIndexes,
        getCellValue,
        isActiveCell,
        isInActiveWord,
        isInCompleteCorrectWord,
        isCellLocked,
        isCellSolvedWithLetterPowerUp,
        isCellInWordSolvedWithWordPowerUp,
    } = useCellHandlers();

    const wordStartIndexes = getWordStartIndexes(props.row, props.col);
    const wordStartLabel = wordStartIndexes.length ? wordStartIndexes.join("/") : null;
    const cellValue = getCellValue(props.row, props.col);
    const isActive = isActiveCell(props.row, props.col);
    const inActiveWord = isInActiveWord(props.row, props.col);
    const shouldCheck = crosswordData.gameConfig.checkMode === "auto" || crosswordData.game.manualCheckActive;
    const inCompleteCorrectWord = shouldCheck ? isInCompleteCorrectWord(props.row, props.col) : false;
    const lockedCell = isCellLocked(props.row, props.col);
    const solvedWithLetterPowerUp = isCellSolvedWithLetterPowerUp(props.row, props.col);
    const inWordSolvedWithWordPowerUp = isCellInWordSolvedWithWordPowerUp(props.row, props.col);

    const isCellProtected = useCallback((row: number, col: number) => {
        if (isCellLocked(row, col)) return true;
        if (!shouldCheck) return false;
        return isInCompleteCorrectWord(row, col);
    }, [isCellLocked, shouldCheck, isInCompleteCorrectWord]);

    const isCellSelectable = useCallback((row: number, col: number) => {
        if (isBlocked(row, col)) return false;

        const wordsAtCell = getWordsAtCell(row, col);
        if (!wordsAtCell.length) return false;

        const hasIncompleteWord = wordsAtCell.some((word) => !solvedWordKeySet.has(getWordKey(word)));
        if (hasIncompleteWord) return true;

        if (isCellLocked(row, col)) return false;
        if (!shouldCheck) return true;

        return !isInCompleteCorrectWord(row, col);
    }, [getWordsAtCell, isBlocked, isCellLocked, isInCompleteCorrectWord, shouldCheck, solvedWordKeySet]);

    const getCellKey = useCallback((row: number, col: number) => `${row}-${col}`, []);
    const clearPowerUpMarksAtCell = useCallback((
        prevData: CrosswordData,
        row: number,
        col: number,
    ) => {
        const cellKey = getCellKey(row, col);
        const wordIndexesAtCell = new Set(getWordsAtCell(row, col).map((word) => word.index));

        return {
            powerUpLetterCells: prevData.game.powerUpLetterCells.filter((key) => key !== cellKey),
            powerUpWordIndexes: prevData.game.powerUpWordIndexes.filter((index) => !wordIndexesAtCell.has(index)),
        };
    }, [getCellKey, getWordsAtCell]);

    const { scheduleAutoCheckForWord, resetAutoCheckCacheAtCell } = useCellAutoCheck({
        crosswordData,
        setCrosswordData,
        getWordsAtCell,
    });

    const isPendingValidation = useMemo(() => {
        if (props.isBlockedCell) return false;

        const cellKey = `${props.row}-${props.col}`;
        if (pendingCellKeySet.has(cellKey)) {
            return true;
        }

        return getWordsAtCell(props.row, props.col).some((word) => pendingWordKeySet.has(getWordKey(word)));
    }, [getWordsAtCell, pendingCellKeySet, pendingWordKeySet, props.col, props.isBlockedCell, props.row]);

    const {
        motionKey,
        motionInitial,
        motionAnimate,
        shouldStaggerActiveWordHighlight,
        shouldMotionCorrectWordWave,
    } = useCellAnimation({
        row: props.row,
        col: props.col,
        gameType: props.gameType,
        activeWord,
        activeCell,
        activeWordHighlightWave,
        correctWordPayload,
        inActiveWord,
        isActive,
        inCompleteCorrectWord,
        lockedCell,
        solvedWithLetterPowerUp,
        shouldCheck,
        isPendingValidation,
        getWordsAtCell,
    });

    const {
        handleCellClick,
        handleFocus,
        handleKeyDown,
    } = useCellSelection({
        row: props.row,
        col: props.col,
        isCurrentCellActive: isActive,
        isBlockedCell: props.isBlockedCell,
        restoreFocusKey: motionKey,
        inputRefs,
        crosswordData,
        setCrosswordData,
        grid,
        currentDirection,
        activeCell,
        activeWord,
        userInput,
        solvedWordKeys,
        getWordsAtCell,
        getWordAtCell,
        getNextCell,
        getPrevCell,
        isBlocked,
        isCellProtected,
        isCellSelectable,
        clearPowerUpMarksAtCell,
        resetAutoCheckCacheAtCell,
        scheduleAutoCheckForWord,
        bumpActiveWordHighlightWave,
    });

    const cellClasses = classNames(styles.cell, {
        [styles.crossword_cell]: props.gameType === GameType.CROSSWORD,
        [styles.mini_crossword_cell]: props.gameType === GameType.MINI_CROSSWORD,
        [styles.blocked]: props.isBlockedCell,
        [styles.active_word]:
            inActiveWord && !inCompleteCorrectWord && !lockedCell && !shouldStaggerActiveWordHighlight,
        [styles.active_cell]: isActive && !inCompleteCorrectWord && !lockedCell,
        [styles.active_cell_layer]:
            shouldStaggerActiveWordHighlight && isActive && !inCompleteCorrectWord && !lockedCell,
        [styles.correct_word]: inCompleteCorrectWord && !shouldMotionCorrectWordWave,
        [styles.locked]: lockedCell && !shouldMotionCorrectWordWave,
        [styles.powerup_word]: inWordSolvedWithWordPowerUp,
        [styles.powerup_letter]: solvedWithLetterPowerUp && !inWordSolvedWithWordPowerUp,
        [styles.pending_validation]: isPendingValidation,
        [styles.disabled]: isFinishedGame,
    });

    const inputClasses = classNames(styles.input, {
        [styles.big_font]: props.gameType === GameType.MINI_CROSSWORD,
    });

    const cellInner = (
        <>
            {wordStartLabel !== null && (
                <div className={styles.index}>
                    {wordStartLabel}
                </div>
            )}
            {props.isBlockedCell ? (
                <div />
            ) : (
                <input
                    ref={(element) => {
                        // eslint-disable-next-line react-hooks/immutability
                        inputRefs.current[`${props.row}-${props.col}`] = element;
                    }}
                    disabled={isFinishedGame}
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    type="text"
                    value={cellValue}
                    onChange={() => { }}
                    onKeyDown={handleKeyDown}
                    onClick={handleCellClick}
                    onFocus={handleFocus}
                    className={inputClasses}
                    maxLength={1}
                />
            )}
        </>
    );

    return (
        <AnimatedCellShell
            isBlockedCell={props.isBlockedCell}
            className={cellClasses}
            motionKey={motionKey}
            motionInitial={motionInitial}
            motionAnimate={motionAnimate}
        >
            {cellInner}
        </AnimatedCellShell>
    );
};

export default Cell;
