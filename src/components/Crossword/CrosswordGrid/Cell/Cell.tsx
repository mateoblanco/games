import { CrosswordData, CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { GameType } from "@/store/atoms/common";
import classNames from "classnames";
import { useAtomValue, useSetAtom, useStore } from "jotai";
import { selectAtom } from "jotai/utils";
import { useCallback, useMemo } from "react";
import { useScopedCrosswordAtom } from "../../CrosswordModeProvider";
import { useActiveWordHighlightWave } from "../ActiveWordHighlightWaveContext";
import { useCorrectWordWave } from "../CorrectWordWaveContext";
import AnimatedCellShell from "./AnimatedCellShell";
import {
    getCellValue as getCellValueHelper,
    getWordAtCell as getWordAtCellHelper,
    getWordKey,
    getWordStartIndexes as getWordStartIndexesHelper,
    getWordsAtCell as getWordsAtCellHelper,
    isActiveCell as isActiveCellHelper,
    isCellInWordSolvedWithWordPowerUp as isCellInWordSolvedWithWordPowerUpHelper,
    isCellLocked as isCellLockedHelper,
    isCellSolvedWithLetterPowerUp as isCellSolvedWithLetterPowerUpHelper,
    isInActiveWord as isInActiveWordHelper,
    isInCompleteCorrectWord as isInCompleteCorrectWordHelper,
} from "./helpers";
import styles from "./Cell.module.scss";
import useCellAnimation from "./useCellAnimation";
import useCellAutoCheck from "./useCellAutoCheck";
import useCellSelection from "./useCellSelection";

type Props = {
    isBlockedCell: boolean;
    row: number;
    col: number;
    inputRefs: React.RefObject<{ [key: string]: HTMLInputElement | null }>;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
}

type CellViewState = {
    activeCell: { row: number; col: number } | null;
    activeWord: ReturnType<typeof getWordAtCellHelper>;
    clickFromClues: boolean;
    wordStartLabel: string | null;
    wordsAtCell: ReturnType<typeof getWordsAtCellHelper>;
    cellValue: string;
    isActive: boolean;
    inActiveWord: boolean;
    shouldCheck: boolean;
    inCompleteCorrectWord: boolean;
    lockedCell: boolean;
    solvedWithLetterPowerUp: boolean;
    inWordSolvedWithWordPowerUp: boolean;
    isFinishedGame: boolean;
    isPendingValidation: boolean;
};

const getAnnotationSignature = (annotation: ReturnType<typeof getWordAtCellHelper>) =>
    annotation ? `${annotation.vertical ? "D" : "A"}-${annotation.index}` : null;

const areSameWordsAtCell = (
    current: ReturnType<typeof getWordsAtCellHelper>,
    next: ReturnType<typeof getWordsAtCellHelper>,
) => {
    if (current.length !== next.length) {
        return false;
    }

    return current.every((word, index) => (
        word.index === next[index]?.index && word.vertical === next[index]?.vertical
    ));
};

const areSameCellViewState = (current: CellViewState, next: CellViewState) => (
    current.wordStartLabel === next.wordStartLabel
    && current.cellValue === next.cellValue
    && current.isActive === next.isActive
    && current.inActiveWord === next.inActiveWord
    && current.shouldCheck === next.shouldCheck
    && current.inCompleteCorrectWord === next.inCompleteCorrectWord
    && current.lockedCell === next.lockedCell
    && current.solvedWithLetterPowerUp === next.solvedWithLetterPowerUp
    && current.inWordSolvedWithWordPowerUp === next.inWordSolvedWithWordPowerUp
    && current.isFinishedGame === next.isFinishedGame
    && current.isPendingValidation === next.isPendingValidation
    && current.clickFromClues === next.clickFromClues
    && getAnnotationSignature(current.activeWord) === getAnnotationSignature(next.activeWord)
    && current.activeCell?.row === next.activeCell?.row
    && current.activeCell?.col === next.activeCell?.col
    && areSameWordsAtCell(current.wordsAtCell, next.wordsAtCell)
);

const getCellViewState = (crosswordData: CrosswordData, row: number, col: number): CellViewState => {
    const annotations = crosswordData.game.annotations;
    const activeCell = crosswordData.game.activeCell || null;
    const activeWord = crosswordData.game.activeWord || null;
    const userInput = crosswordData.game.userInput || [];
    const solvedWordKeys = crosswordData.game.solvedWordKeys || [];
    const pendingWordKeys = crosswordData.game.pendingWordKeys || [];
    const pendingCellKeys = crosswordData.game.pendingCellKeys || [];
    const shouldCheck =
        crosswordData.gameConfig.checkMode === "auto" || crosswordData.game.manualCheckActive;
    const wordsAtCell = getWordsAtCellHelper(annotations, row, col);
    const isActive = isActiveCellHelper(activeCell, row, col);
    const inActiveWord = isInActiveWordHelper(activeWord, row, col);
    const inCompleteCorrectWord = shouldCheck
        ? isInCompleteCorrectWordHelper(annotations, solvedWordKeys, row, col)
        : false;
    const lockedCell = isCellLockedHelper(crosswordData.game.lockedCellKeys, row, col);
    const solvedWithLetterPowerUp = isCellSolvedWithLetterPowerUpHelper(crosswordData.game.powerUpLetterCells, row, col);
    const inWordSolvedWithWordPowerUp = isCellInWordSolvedWithWordPowerUpHelper(
        annotations,
        crosswordData.game.powerUpWordIndexes,
        row,
        col,
    );
    const wordStartIndexes = getWordStartIndexesHelper(annotations, row, col);
    const wordStartLabel = wordStartIndexes.length ? wordStartIndexes.join("/") : null;
    const cellValue = getCellValueHelper(
        userInput,
        crosswordData.game.solutionGrid ?? null,
        crosswordData.finishedGame === CrosswordFinishedGame.GIVE_UP,
        row,
        col,
    );
    const cellKey = `${row}-${col}`;
    const pendingWordKeySet = new Set(pendingWordKeys);

    return {
        activeCell: isActive || inActiveWord ? activeCell : null,
        activeWord: inActiveWord ? activeWord : null,
        clickFromClues: isActive ? crosswordData.game.clickFromClues === true : false,
        wordStartLabel,
        wordsAtCell,
        cellValue,
        isActive,
        inActiveWord,
        shouldCheck,
        inCompleteCorrectWord,
        lockedCell,
        solvedWithLetterPowerUp,
        inWordSolvedWithWordPowerUp,
        isFinishedGame: crosswordData.finishedGame === CrosswordFinishedGame.GIVE_UP
            || crosswordData.finishedGame === CrosswordFinishedGame.WON
            || crosswordData.finishedGame === CrosswordFinishedGame.LOST,
        isPendingValidation: pendingCellKeys.includes(cellKey)
            || wordsAtCell.some((word) => pendingWordKeySet.has(getWordKey(word))),
    };
};

const Cell = (props: Props) => {
    const { inputRefs } = props;
    const { wave: activeWordHighlightWave, bumpWave: bumpActiveWordHighlightWave } = useActiveWordHighlightWave();
    const { payload: correctWordPayload } = useCorrectWordWave();
    const crosswordAtom = useScopedCrosswordAtom();
    const store = useStore();
    const setCrosswordData = useSetAtom(crosswordAtom);
    const cellViewAtom = useMemo(
        () => selectAtom(
            crosswordAtom,
            (value) => getCellViewState(value, props.row, props.col),
            areSameCellViewState,
        ),
        [crosswordAtom, props.col, props.row],
    );
    const {
        activeCell,
        activeWord,
        clickFromClues,
        wordStartLabel,
        wordsAtCell,
        cellValue,
        isActive,
        inActiveWord,
        shouldCheck,
        inCompleteCorrectWord,
        lockedCell,
        solvedWithLetterPowerUp,
        inWordSolvedWithWordPowerUp,
        isFinishedGame,
        isPendingValidation,
    } = useAtomValue(cellViewAtom);
    const getCrosswordData = useCallback(() => store.get(crosswordAtom), [store, crosswordAtom]);

    const getCellKey = useCallback((row: number, col: number) => `${row}-${col}`, []);
    const clearPowerUpMarksAtCell = useCallback((
        prevData: CrosswordData,
        row: number,
        col: number,
    ) => {
        const cellKey = getCellKey(row, col);
        const wordIndexesAtCell = new Set(
            getWordsAtCellHelper(prevData.game.annotations, row, col).map((word) => word.index),
        );

        return {
            powerUpLetterCells: prevData.game.powerUpLetterCells.filter((key) => key !== cellKey),
            powerUpWordIndexes: prevData.game.powerUpWordIndexes.filter((index) => !wordIndexesAtCell.has(index)),
        };
    }, [getCellKey]);

    const { scheduleAutoCheckForWord, resetAutoCheckCacheAtCell } = useCellAutoCheck({
        getCrosswordData,
        setCrosswordData,
    });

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
        wordsAtCell,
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
        getCrosswordData,
        setCrosswordData,
        activeWordForEffects: activeWord,
        clickFromClues,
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
