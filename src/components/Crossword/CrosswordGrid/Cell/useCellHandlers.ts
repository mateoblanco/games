import { CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { Annotation } from "@/store/types";
import { useAtomValue } from "jotai";
import { useCallback, useMemo } from "react";
import {
    getCellValue as getCellValueHelper,
    getNextCell as getNextCellHelper,
    getPrevCell as getPrevCellHelper,
    getWordAtCell as getWordAtCellHelper,
    getWordStartIndexes as getWordStartIndexesHelper,
    getWordsAtCell as getWordsAtCellHelper,
    isActiveCell as isActiveCellHelper,
    isBlocked as isBlockedHelper,
    isCellInWordSolvedWithWordPowerUp as isCellInWordSolvedWithWordPowerUpHelper,
    isCellLocked as isCellLockedHelper,
    isCellSolvedWithLetterPowerUp as isCellSolvedWithLetterPowerUpHelper,
    isInActiveWord as isInActiveWordHelper,
    isInCompleteCorrectWord as isInCompleteCorrectWordHelper,
    isWordCompleteAndCorrect as isWordCompleteAndCorrectHelper,
} from "./helpers";
import { useScopedCrosswordAtom } from "../../CrosswordModeProvider";

const useCellHandlers = () => {
    const crosswordAtom = useScopedCrosswordAtom();
    const crosswordData = useAtomValue(crosswordAtom);
    const annotations = crosswordData.game.annotations;
    const grid = crosswordData.game.grid!;
    const solutionGrid = crosswordData.game.solutionGrid;
    const userInput = useMemo(() => crosswordData.game.userInput || [], [crosswordData.game.userInput]);
    const activeCell = crosswordData.game.activeCell || null;
    const activeWord = crosswordData.game.activeWord || null;
    const revealed = crosswordData.finishedGame === CrosswordFinishedGame.GIVE_UP || false;
    const powerUpLetterCells = useMemo(() => crosswordData.game.powerUpLetterCells || [], [crosswordData.game.powerUpLetterCells]);
    const powerUpWordIndexes = useMemo(() => crosswordData.game.powerUpWordIndexes || [], [crosswordData.game.powerUpWordIndexes]);
    const lockedCellKeys = useMemo(() => crosswordData.game.lockedCellKeys || [], [crosswordData.game.lockedCellKeys]);
    const solvedWordKeys = useMemo(() => crosswordData.game.solvedWordKeys || [], [crosswordData.game.solvedWordKeys]);

    const getWordsAtCell = useCallback((row: number, col: number): Annotation[] => {
        return getWordsAtCellHelper(annotations, row, col);
    }, [annotations]);

    const getWordAtCell = useCallback((row: number, col: number, direction: "across" | "down"): Annotation | null => {
        return getWordAtCellHelper(annotations, row, col, direction);
    }, [annotations]);

    const getWordStartIndexes = useCallback((row: number, col: number): number[] => {
        return getWordStartIndexesHelper(annotations, row, col);
    }, [annotations]);

    const getNextCell = useCallback((row: number, col: number, direction: "across" | "down"): { row: number, col: number } | null => {
        return getNextCellHelper(annotations, row, col, direction);
    }, [annotations]);

    const getPrevCell = useCallback((row: number, col: number, direction: "across" | "down"): { row: number, col: number } | null => {
        return getPrevCellHelper(annotations, row, col, direction);
    }, [annotations]);

    const getCellValue = useCallback((row: number, col: number): string => {
        return getCellValueHelper(userInput, solutionGrid ?? null, revealed, row, col);
    }, [userInput, solutionGrid, revealed]);

    const isBlocked = useCallback((row: number, col: number): boolean => {
        return isBlockedHelper(grid, row, col);
    }, [grid]);

    const isInActiveWord = useCallback((row: number, col: number): boolean => {
        return isInActiveWordHelper(activeWord, row, col);
    }, [activeWord]);

    const isActiveCell = useCallback((row: number, col: number): boolean => {
        return isActiveCellHelper(activeCell, row, col);
    }, [activeCell]);

    const isWordCompleteAndCorrect = useCallback((annotation: Annotation): boolean => {
        return isWordCompleteAndCorrectHelper(solvedWordKeys, annotation);
    }, [solvedWordKeys]);

    const isInCompleteCorrectWord = useCallback((row: number, col: number): boolean => {
        return isInCompleteCorrectWordHelper(annotations, solvedWordKeys, row, col);
    }, [annotations, solvedWordKeys]);

    const isCellSolvedWithLetterPowerUp = useCallback((row: number, col: number): boolean => {
        return isCellSolvedWithLetterPowerUpHelper(powerUpLetterCells, row, col);
    }, [powerUpLetterCells]);

    const isCellInWordSolvedWithWordPowerUp = useCallback((row: number, col: number): boolean => {
        return isCellInWordSolvedWithWordPowerUpHelper(annotations, powerUpWordIndexes, row, col);
    }, [annotations, powerUpWordIndexes]);

    const isCellLocked = useCallback((row: number, col: number): boolean => {
        return isCellLockedHelper(lockedCellKeys, row, col);
    }, [lockedCellKeys]);

    return {
        getWordsAtCell,
        getWordAtCell,
        getWordStartIndexes,
        getNextCell,
        getPrevCell,
        getCellValue,
        isBlocked,
        isInActiveWord,
        isActiveCell,
        isWordCompleteAndCorrect,
        isInCompleteCorrectWord,
        isCellLocked,
        isCellSolvedWithLetterPowerUp,
        isCellInWordSolvedWithWordPowerUp,
    }
}

export default useCellHandlers;
