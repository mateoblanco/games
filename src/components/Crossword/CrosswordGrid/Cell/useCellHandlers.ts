import { crosswordAtom, FinishedGame } from "@/store/atoms/crosswordAtom";
import { Annotation } from "@/store/types";
import { useAtomValue } from "jotai";
import { useCallback, useMemo } from "react";

const useCellHandlers = () => {
    const crosswordData = useAtomValue(crosswordAtom);
    const annotations = crosswordData.annotations;
    const grid = crosswordData.grid!;
    const userInput = useMemo(() => crosswordData.userInput || [], [crosswordData.userInput]);
    const activeCell = crosswordData.activeCell || null;
    const activeWord = crosswordData.activeWord || null;
    const revealed = crosswordData.finishedGame===FinishedGame.REVEALED || false;

    // Helper: Get all words that pass through a cell
    const getWordsAtCell = useCallback((row: number, col: number): Annotation[] => {
        return annotations.filter(annotation => {
            const { start, word, vertical } = annotation;
            const startRow = start.y;
            const startCol = start.x;

            if (vertical) {
                // Down word
                return startCol === col && row >= startRow && row < startRow + word.length;
            } else {
                // Across word
                return startRow === row && col >= startCol && col < startCol + word.length;
            }
        });
    }, [annotations]);

    // Helper: Get word at cell in specific direction
    const getWordAtCell = useCallback((row: number, col: number, direction: 'across' | 'down'): Annotation | null => {
        const words = getWordsAtCell(row, col);
        const vertical = direction === 'down';
        return words.find(w => w.vertical === vertical) || null;
    }, [getWordsAtCell]);


    // Helper: Get all word start indexes at a cell (across first, then down)
    const getWordStartIndexes = useCallback((row: number, col: number): number[] => {
        const starts = annotations.filter(ann => ann.start.y === row && ann.start.x === col);
        if (!starts.length) return [];
        const ordered = starts.sort((a, b) => Number(a.vertical) - Number(b.vertical));
        return ordered.map(ann => ann.index);
    }, [annotations]);

    // Helper: Get next cell in direction
    const getNextCell = useCallback((row: number, col: number, direction: 'across' | 'down'): { row: number, col: number } | null => {
        const word = getWordAtCell(row, col, direction);
        if (!word) return null;

        const { start, word: wordText, vertical } = word;
        const startRow = start.y;
        const startCol = start.x;

        if (vertical) {
            // Down word
            const position = row - startRow;
            if (position < wordText.length - 1) {
                return { row: row + 1, col };
            }
        } else {
            // Across word
            const position = col - startCol;
            if (position < wordText.length - 1) {
                return { row, col: col + 1 };
            }
        }
        return null;
    }, [getWordAtCell]);

    // Helper: Get previous cell in direction
    const getPrevCell = useCallback((row: number, col: number, direction: 'across' | 'down'): { row: number, col: number } | null => {
        const word = getWordAtCell(row, col, direction);
        if (!word) return null;

        const { start, vertical } = word;
        const startRow = start.y;
        const startCol = start.x;

        if (vertical) {
            // Down word
            const position = row - startRow;
            if (position > 0) {
                return { row: row - 1, col };
            }
        } else {
            // Across word
            const position = col - startCol;
            if (position > 0) {
                return { row, col: col - 1 };
            }
        }
        return null;
    }, [getWordAtCell]);

    // Helper: Get cell value (user input or grid letter if revealed)
    const getCellValue = useCallback((row: number, col: number): string => {
        if (userInput[row] && userInput[row][col]) {
            return userInput[row][col];
        }
        // Only show grid letter if revealed
        if (revealed) {
            const cell = grid[row][col];
            return cell === '#' ? '' : cell;
        }
        return '';
    }, [userInput, grid, revealed]);

    // Helper: Check if cell is blocked
    const isBlocked = useCallback((row: number, col: number): boolean => {
        return grid[row][col] === '#';
    }, [grid]);




    // Check if cell is in active word
    const isInActiveWord = useCallback((row: number, col: number): boolean => {
        if (!activeWord) return false;
        const { start, word: wordText, vertical } = activeWord;
        const startRow = start.y;
        const startCol = start.x;

        if (vertical) {
            return startCol === col && row >= startRow && row < startRow + wordText.length;
        } else {
            return startRow === row && col >= startCol && col < startCol + wordText.length;
        }
    }, [activeWord]);

    // Check if cell is active
    const isActiveCell = useCallback((row: number, col: number): boolean => {
        return activeCell?.row === row && activeCell?.col === col;
    }, [activeCell]);

    // Check if a word is complete and correct
    const isWordCompleteAndCorrect = useCallback((annotation: Annotation): boolean => {
        const { start, word: wordText, vertical } = annotation;
        const startRow = start.y;
        const startCol = start.x;

        // Check if all cells have user input and match the grid
        for (let i = 0; i < wordText.length; i++) {
            const row = vertical ? startRow + i : startRow;
            const col = vertical ? startCol : startCol + i;

            const userInputValue = userInput[row]?.[col] || '';
            const gridValue = grid[row][col];

            // Word is not complete if any cell is missing input
            if (!userInputValue) {
                return false;
            }

            // Word is incorrect if input doesn't match grid
            if (userInputValue.toUpperCase() !== gridValue.toUpperCase()) {
                return false;
            }
        }

        return true;
    }, [userInput, grid]);

    // Check if cell is part of a complete and correct word
    const isInCompleteCorrectWord = useCallback((row: number, col: number): boolean => {
        const words = getWordsAtCell(row, col);
        return words.some(word => isWordCompleteAndCorrect(word));
    }, [getWordsAtCell, isWordCompleteAndCorrect]);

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
    }
}

export default useCellHandlers;