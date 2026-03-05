import { Annotation } from "@/store/types";

type Direction = "across" | "down";
type CellPosition = { row: number; col: number };

export const getWordKey = (annotation: Pick<Annotation, "index" | "vertical">): string => {
    return `${annotation.vertical ? "D" : "A"}-${annotation.index}`;
};

export const getWordsAtCell = (annotations: Annotation[], row: number, col: number): Annotation[] => {
    return annotations.filter(annotation => {
        const { start, length, vertical } = annotation;
        const startRow = start.y;
        const startCol = start.x;

        if (vertical) {
            return startCol === col && row >= startRow && row < startRow + length;
        }

        return startRow === row && col >= startCol && col < startCol + length;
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

    const { start, length, vertical } = word;
    const startRow = start.y;
    const startCol = start.x;

    if (vertical) {
        const position = row - startRow;
        if (position < length - 1) {
            return { row: row + 1, col };
        }

        return null;
    }

    const position = col - startCol;
    if (position < length - 1) {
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
    solutionGrid: string[] | null,
    revealed: boolean,
    row: number,
    col: number
): string => {
    if (revealed && solutionGrid) {
        const cell = solutionGrid[row]?.[col];
        return !cell || cell === "#" ? "" : cell;
    }

    if (userInput[row] && userInput[row][col]) {
        return userInput[row][col];
    }

    return "";
};

export const isBlocked = (grid: string[], row: number, col: number): boolean => {
    return grid[row][col] === "#";
};

export const isInActiveWord = (activeWord: Annotation | null, row: number, col: number): boolean => {
    if (!activeWord) return false;

    const { start, length, vertical } = activeWord;
    const startRow = start.y;
    const startCol = start.x;

    if (vertical) {
        return startCol === col && row >= startRow && row < startRow + length;
    }

    return startRow === row && col >= startCol && col < startCol + length;
};

export const isActiveCell = (activeCell: CellPosition | null, row: number, col: number): boolean => {
    return activeCell?.row === row && activeCell?.col === col;
};

export const isWordComplete = (userInput: string[][], annotation: Annotation): boolean => {
    const { start, length, vertical } = annotation;
    const startRow = start.y;
    const startCol = start.x;

    for (let i = 0; i < length; i++) {
        const row = vertical ? startRow + i : startRow;
        const col = vertical ? startCol : startCol + i;
        const userInputValue = userInput[row]?.[col] || "";

        if (!userInputValue) {
            return false;
        }
    }

    return true;
};

export const isWordCompleteAndCorrect = (solvedWordKeys: string[], annotation: Annotation): boolean => {
    return solvedWordKeys.includes(getWordKey(annotation));
};

export const getWordCellKeys = (annotation: Annotation): string[] => {
    const { start, length, vertical } = annotation;
    const keys: string[] = [];

    for (let i = 0; i < length; i++) {
        const row = vertical ? start.y + i : start.y;
        const col = vertical ? start.x : start.x + i;
        keys.push(`${row}-${col}`);
    }

    return keys;
};

export const getWordValueFromUserInput = (userInput: string[][], annotation: Annotation): string => {
    const chars: string[] = [];

    for (const cellKey of getWordCellKeys(annotation)) {
        const [rowStr, colStr] = cellKey.split("-");
        const row = Number(rowStr);
        const col = Number(colStr);
        const value = userInput[row]?.[col] ?? "";
        chars.push(value.toUpperCase());
    }

    return chars.join("");
};

export const getCompletedWordsFromUserInput = (
    annotations: Annotation[],
    userInput: string[][]
): Array<{ index: number; vertical: boolean; value: string }> => {
    return annotations
        .filter((annotation) => isWordComplete(userInput, annotation))
        .map((annotation) => ({
            index: annotation.index,
            vertical: annotation.vertical,
            value: getWordValueFromUserInput(userInput, annotation),
        }));
};

export const getCorrectWordCellKeys = (
    annotations: Annotation[],
    solvedWordKeys: string[]
): string[] => {
    const lockedCellKeys = new Set<string>();

    annotations.forEach((annotation) => {
        if (!isWordCompleteAndCorrect(solvedWordKeys, annotation)) return;
        getWordCellKeys(annotation).forEach((key) => lockedCellKeys.add(key));
    });

    return Array.from(lockedCellKeys);
};

export const isInCompleteCorrectWord = (
    annotations: Annotation[],
    solvedWordKeys: string[],
    row: number,
    col: number
): boolean => {
    const words = getWordsAtCell(annotations, row, col);
    return words.some(word => isWordCompleteAndCorrect(solvedWordKeys, word));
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
