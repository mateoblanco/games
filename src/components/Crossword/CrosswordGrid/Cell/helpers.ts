import { Annotation } from "@/store/types";

type Direction = "across" | "down";
type CellPosition = { row: number; col: number };

export const getWordsAtCell = (annotations: Annotation[], row: number, col: number): Annotation[] => {
    return annotations.filter(annotation => {
        const { start, word, vertical } = annotation;
        const startRow = start.y;
        const startCol = start.x;

        if (vertical) {
            return startCol === col && row >= startRow && row < startRow + word.length;
        }

        return startRow === row && col >= startCol && col < startCol + word.length;
    });
};

export const getWordAtCell = (
    annotations: Annotation[],
    row: number,
    col: number,
    direction: Direction
): Annotation | null => {
    const words = getWordsAtCell(annotations, row, col);
    const vertical = direction === "down";

    return words.find(word => word.vertical === vertical) || null;
};

export const getWordStartIndexes = (annotations: Annotation[], row: number, col: number): number[] => {
    const starts = annotations.filter(annotation => annotation.start.y === row && annotation.start.x === col);
    if (!starts.length) return [];

    const ordered = starts.sort((a, b) => Number(a.vertical) - Number(b.vertical));
    return ordered.map(annotation => annotation.index);
};

export const getNextCell = (
    annotations: Annotation[],
    row: number,
    col: number,
    direction: Direction
): CellPosition | null => {
    const word = getWordAtCell(annotations, row, col, direction);
    if (!word) return null;

    const { start, word: wordText, vertical } = word;
    const startRow = start.y;
    const startCol = start.x;

    if (vertical) {
        const position = row - startRow;
        if (position < wordText.length - 1) {
            return { row: row + 1, col };
        }

        return null;
    }

    const position = col - startCol;
    if (position < wordText.length - 1) {
        return { row, col: col + 1 };
    }

    return null;
};

export const getPrevCell = (
    annotations: Annotation[],
    row: number,
    col: number,
    direction: Direction
): CellPosition | null => {
    const word = getWordAtCell(annotations, row, col, direction);
    if (!word) return null;

    const { start, vertical } = word;
    const startRow = start.y;
    const startCol = start.x;

    if (vertical) {
        const position = row - startRow;
        if (position > 0) {
            return { row: row - 1, col };
        }

        return null;
    }

    const position = col - startCol;
    if (position > 0) {
        return { row, col: col - 1 };
    }

    return null;
};

export const getCellValue = (
    userInput: string[][],
    grid: string[],
    revealed: boolean,
    row: number,
    col: number
): string => {
    if (userInput[row] && userInput[row][col]) {
        return userInput[row][col];
    }

    if (revealed) {
        const cell = grid[row][col];
        return cell === "#" ? "" : cell;
    }

    return "";
};

export const isBlocked = (grid: string[], row: number, col: number): boolean => {
    return grid[row][col] === "#";
};

export const isInActiveWord = (activeWord: Annotation | null, row: number, col: number): boolean => {
    if (!activeWord) return false;

    const { start, word: wordText, vertical } = activeWord;
    const startRow = start.y;
    const startCol = start.x;

    if (vertical) {
        return startCol === col && row >= startRow && row < startRow + wordText.length;
    }

    return startRow === row && col >= startCol && col < startCol + wordText.length;
};

export const isActiveCell = (activeCell: CellPosition | null, row: number, col: number): boolean => {
    return activeCell?.row === row && activeCell?.col === col;
};

export const isWordCompleteAndCorrect = (userInput: string[][], grid: string[], annotation: Annotation): boolean => {
    const { start, word: wordText, vertical } = annotation;
    const startRow = start.y;
    const startCol = start.x;

    for (let i = 0; i < wordText.length; i++) {
        const row = vertical ? startRow + i : startRow;
        const col = vertical ? startCol : startCol + i;

        const userInputValue = userInput[row]?.[col] || "";
        const gridValue = grid[row][col];

        if (!userInputValue) {
            return false;
        }

        if (userInputValue.toUpperCase() !== gridValue.toUpperCase()) {
            return false;
        }
    }

    return true;
};

export const getWordCellKeys = (annotation: Annotation): string[] => {
    const { start, word: wordText, vertical } = annotation;
    const keys: string[] = [];

    for (let i = 0; i < wordText.length; i++) {
        const row = vertical ? start.y + i : start.y;
        const col = vertical ? start.x : start.x + i;
        keys.push(`${row}-${col}`);
    }

    return keys;
};

export const getCorrectWordCellKeys = (
    annotations: Annotation[],
    userInput: string[][],
    grid: string[]
): string[] => {
    const lockedCellKeys = new Set<string>();

    annotations.forEach((annotation) => {
        if (!isWordCompleteAndCorrect(userInput, grid, annotation)) return;
        getWordCellKeys(annotation).forEach((key) => lockedCellKeys.add(key));
    });

    return Array.from(lockedCellKeys);
};

export const isInCompleteCorrectWord = (
    annotations: Annotation[],
    userInput: string[][],
    grid: string[],
    row: number,
    col: number
): boolean => {
    const words = getWordsAtCell(annotations, row, col);
    return words.some(word => isWordCompleteAndCorrect(userInput, grid, word));
};

export const isCellSolvedWithLetterPowerUp = (
    powerUpLetterCells: string[],
    row: number,
    col: number
): boolean => {
    return powerUpLetterCells.includes(`${row}-${col}`);
};

export const isCellInWordSolvedWithWordPowerUp = (
    annotations: Annotation[],
    powerUpWordIndexes: number[],
    row: number,
    col: number
): boolean => {
    const words = getWordsAtCell(annotations, row, col);
    return words.some(word => powerUpWordIndexes.includes(word.index));
};

export const isCellLocked = (lockedCellKeys: string[], row: number, col: number): boolean => {
    return lockedCellKeys.includes(`${row}-${col}`);
};
