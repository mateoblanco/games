import { CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { CrosswordData } from "@/store/atoms/commonCrosswordTypes";
import { Annotation } from "@/store/types";
import { useAtomValue } from "jotai";
import { useMemo } from "react";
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

export const buildCellHandlers = (crosswordData: CrosswordData) => {
    const annotations = crosswordData.game.annotations;
    const grid = crosswordData.game.grid!;
    const solutionGrid = crosswordData.game.solutionGrid;
    const userInput = crosswordData.game.userInput || [];
    const activeCell = crosswordData.game.activeCell || null;
    const activeWord = crosswordData.game.activeWord || null;
    const revealed = crosswordData.finishedGame === CrosswordFinishedGame.GIVE_UP || false;
    const powerUpLetterCells = crosswordData.game.powerUpLetterCells || [];
    const powerUpWordIndexes = crosswordData.game.powerUpWordIndexes || [];
    const lockedCellKeys = crosswordData.game.lockedCellKeys || [];
    const solvedWordKeys = crosswordData.game.solvedWordKeys || [];

    const getWordsAtCell = (row: number, col: number): Annotation[] => {
        return getWordsAtCellHelper(annotations, row, col);
    };

    const getWordAtCell = (row: number, col: number, direction: "across" | "down"): Annotation | null => {
        return getWordAtCellHelper(annotations, row, col, direction);
    };

    const getWordStartIndexes = (row: number, col: number): number[] => {
        return getWordStartIndexesHelper(annotations, row, col);
    };

    const getNextCell = (row: number, col: number, direction: "across" | "down"): { row: number, col: number } | null => {
        return getNextCellHelper(annotations, row, col, direction);
    };

    const getPrevCell = (row: number, col: number, direction: "across" | "down"): { row: number, col: number } | null => {
        return getPrevCellHelper(annotations, row, col, direction);
    };

    const getCellValue = (row: number, col: number): string => {
        return getCellValueHelper(userInput, solutionGrid ?? null, revealed, row, col);
    };

    const isBlocked = (row: number, col: number): boolean => {
        return isBlockedHelper(grid, row, col);
    };

    const isInActiveWord = (row: number, col: number): boolean => {
        return isInActiveWordHelper(activeWord, row, col);
    };

    const isActiveCell = (row: number, col: number): boolean => {
        return isActiveCellHelper(activeCell, row, col);
    };

    const isWordCompleteAndCorrect = (annotation: Annotation): boolean => {
        return isWordCompleteAndCorrectHelper(solvedWordKeys, annotation);
    };

    const isInCompleteCorrectWord = (row: number, col: number): boolean => {
        return isInCompleteCorrectWordHelper(annotations, solvedWordKeys, row, col);
    };

    const isCellSolvedWithLetterPowerUp = (row: number, col: number): boolean => {
        return isCellSolvedWithLetterPowerUpHelper(powerUpLetterCells, row, col);
    };

    const isCellInWordSolvedWithWordPowerUp = (row: number, col: number): boolean => {
        return isCellInWordSolvedWithWordPowerUpHelper(annotations, powerUpWordIndexes, row, col);
    };

    const isCellLocked = (row: number, col: number): boolean => {
        return isCellLockedHelper(lockedCellKeys, row, col);
    };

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
    };
};

const useCellHandlers = () => {
    const crosswordAtom = useScopedCrosswordAtom();
    const crosswordData = useAtomValue(crosswordAtom);

    return useMemo(() => buildCellHandlers(crosswordData), [crosswordData]);
};

export default useCellHandlers;
