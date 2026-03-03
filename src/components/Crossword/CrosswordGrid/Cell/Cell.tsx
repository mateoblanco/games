import { Direction, CrosswordFinishedGame } from "@/store/atoms/crosswordAtom";
import { Annotation } from "@/store/types";
import { useAtom } from "jotai";
import { useCallback, useEffect, useMemo, } from "react";
import useCellHandlers from "./useCellHandlers";
import styles from "./Cell.module.scss";
import classNames from "classnames";
import { getWordCellKeys, isWordCompleteAndCorrect as isWordCompleteAndCorrectHelper } from "./helpers";
import { useScopedCrosswordAtom } from "../../CrosswordModeProvider";

type Props = {
    isBlockedCell: boolean;
    row: number;
    col: number;
    inputRefs: React.RefObject<{ [key: string]: HTMLInputElement | null }>;
}

const Cell = (props: Props) => {
    const { inputRefs } = props;
    const crosswordAtom = useScopedCrosswordAtom();
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const grid = crosswordData.game.grid!;
    const currentDirection = crosswordData.game.currentDirection!;
    const userInput = useMemo(() => crosswordData.game.userInput || [], [crosswordData.game.userInput]);
    const activeWord = crosswordData.game.activeWord || null;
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
    } = useCellHandlers()

    const wordStartIndexes = getWordStartIndexes(props.row, props.col);
    const wordStartLabel = wordStartIndexes.length ? wordStartIndexes.join("/") : null;
    const cellValue = getCellValue(props.row, props.col)
    const isActive = isActiveCell(props.row, props.col)
    const inActiveWord = isInActiveWord(props.row, props.col)
    const shouldCheck = crosswordData.gameConfig.checkMode === 'auto' || crosswordData.game.manualCheckActive;
    const inCompleteCorrectWord = shouldCheck ? isInCompleteCorrectWord(props.row, props.col) : false;
    const lockedCell = isCellLocked(props.row, props.col);
    const solvedWithLetterPowerUp = isCellSolvedWithLetterPowerUp(props.row, props.col)
    const inWordSolvedWithWordPowerUp = isCellInWordSolvedWithWordPowerUp(props.row, props.col)
    const isCellProtected = useCallback((row: number, col: number) => {
        if (isCellLocked(row, col)) return true;
        if (!shouldCheck) return false;
        return isInCompleteCorrectWord(row, col);
    }, [isCellLocked, shouldCheck, isInCompleteCorrectWord]);
    const sortedAnnotations = useMemo(() => {
        return [...crosswordData.game.annotations].sort((a, b) => {
            if (a.index !== b.index) {
                return a.index - b.index;
            }

            if (a.vertical === b.vertical) {
                return 0;
            }

            return a.vertical ? 1 : -1;
        });
    }, [crosswordData.game.annotations]);

    const getCellKey = useCallback((row: number, col: number) => `${row}-${col}`, []);
    const clearPowerUpMarksAtCell = useCallback((
        prevData: typeof crosswordData,
        row: number,
        col: number
    ) => {
        const cellKey = getCellKey(row, col);
        const wordIndexesAtCell = new Set(getWordsAtCell(row, col).map(word => word.index));

        return {
            powerUpLetterCells: prevData.game.powerUpLetterCells.filter((key) => key !== cellKey),
            powerUpWordIndexes: prevData.game.powerUpWordIndexes.filter((index) => !wordIndexesAtCell.has(index)),
        };
    }, [getCellKey, getWordsAtCell]);


    const handleFocusInputCell = useCallback((row: number, col: number) => {
        const key = `${row}-${col}`;
        const input = inputRefs.current[key];
        if (input) {
            input.focus();
            input.select();
        }
    }, [inputRefs]);

    const findNearestEditableCell = useCallback((
        row: number,
        col: number,
        direction: Direction
    ): { row: number, col: number } | null => {
        let nextCandidate = getNextCell(row, col, direction);
        while (nextCandidate) {
            if (!isBlocked(nextCandidate.row, nextCandidate.col) && !isCellProtected(nextCandidate.row, nextCandidate.col)) {
                return nextCandidate;
            }
            nextCandidate = getNextCell(nextCandidate.row, nextCandidate.col, direction);
        }

        let prevCandidate = getPrevCell(row, col, direction);
        while (prevCandidate) {
            if (!isBlocked(prevCandidate.row, prevCandidate.col) && !isCellProtected(prevCandidate.row, prevCandidate.col)) {
                return prevCandidate;
            }
            prevCandidate = getPrevCell(prevCandidate.row, prevCandidate.col, direction);
        }

        return null;
    }, [getNextCell, getPrevCell, isBlocked, isCellProtected]);

    const resolveWordSelection = useCallback((
        row: number,
        col: number,
        preferredDirection: Direction
    ): { direction: Direction, word: Annotation | null } => {
        const preferredWord = getWordAtCell(row, col, preferredDirection);
        if (preferredWord) {
            return {
                direction: preferredDirection,
                word: preferredWord,
            };
        }

        const words = getWordsAtCell(row, col);
        const fallbackWord = words.find((word) => !word.vertical) || words.find((word) => word.vertical) || null;
        if (!fallbackWord) {
            return {
                direction: preferredDirection,
                word: null,
            };
        }

        return {
            direction: fallbackWord.vertical ? Direction.DOWN : Direction.ACROSS,
            word: fallbackWord,
        };
    }, [getWordAtCell, getWordsAtCell]);

    const getFirstEditableCellInWord = useCallback((annotation: Annotation): { row: number, col: number } | null => {
        const cellKeys = getWordCellKeys(annotation);

        for (const cellKey of cellKeys) {
            const [rowString, colString] = cellKey.split("-");
            const cellRow = Number(rowString);
            const cellCol = Number(colString);
            if (!isBlocked(cellRow, cellCol) && !isCellProtected(cellRow, cellCol)) {
                return { row: cellRow, col: cellCol };
            }
        }

        return null;
    }, [isBlocked, isCellProtected]);

    const moveToNextIncompleteWord = useCallback((
        currentWord: Annotation | null,
        latestUserInput: string[][]
    ): boolean => {
        if (!sortedAnnotations.length) return false;

        const currentWordSortedIndex = currentWord
            ? sortedAnnotations.findIndex((annotation) => (
                annotation.index === currentWord.index && annotation.vertical === currentWord.vertical
            ))
            : -1;

        const orderedCandidates = currentWordSortedIndex === -1
            ? sortedAnnotations
            : [
                ...sortedAnnotations.slice(currentWordSortedIndex + 1),
                ...sortedAnnotations.slice(0, currentWordSortedIndex + 1),
            ];

        const nextIncompleteWord = orderedCandidates.find((annotation) => (
            !isWordCompleteAndCorrectHelper(latestUserInput, grid, annotation)
        ));

        if (!nextIncompleteWord) return false;

        const nextEditableCell = getFirstEditableCellInWord(nextIncompleteWord);
        if (!nextEditableCell) return false;

        setCrosswordData(prev => ({
            ...prev,
            game: {
                ...prev.game,
            currentDirection: nextIncompleteWord.vertical ? Direction.DOWN : Direction.ACROSS,
                activeCell: nextEditableCell,
                activeWord: nextIncompleteWord,
            },
        }));
        setTimeout(() => handleFocusInputCell(nextEditableCell.row, nextEditableCell.col), 0);

        return true;
    }, [sortedAnnotations, grid, getFirstEditableCellInWord, setCrosswordData, handleFocusInputCell]);

    const moveToAdjacentWord = useCallback((direction: "next" | "prev"): boolean => {
        if (!sortedAnnotations.length) return false;

        const step = direction === "next" ? 1 : -1;
        const currentWordSortedIndex = activeWord
            ? sortedAnnotations.findIndex((annotation) => (
                annotation.index === activeWord.index && annotation.vertical === activeWord.vertical
            ))
            : -1;

        let nextIndex = currentWordSortedIndex;
        if (currentWordSortedIndex === -1) {
            nextIndex = direction === "next" ? 0 : sortedAnnotations.length - 1;
        }

        for (let i = 0; i < sortedAnnotations.length; i++) {
            nextIndex = (nextIndex + step + sortedAnnotations.length) % sortedAnnotations.length;
            const nextWord = sortedAnnotations[nextIndex];
            const nextEditableCell = getFirstEditableCellInWord(nextWord);
            if (!nextEditableCell) continue;

            setCrosswordData(prev => ({
                ...prev,
                game: {
                    ...prev.game,
                currentDirection: nextWord.vertical ? Direction.DOWN : Direction.ACROSS,
                    activeCell: nextEditableCell,
                    activeWord: nextWord,
                },
            }));
            setTimeout(() => handleFocusInputCell(nextEditableCell.row, nextEditableCell.col), 0);
            return true;
        }

        return false;
    }, [sortedAnnotations, activeWord, getFirstEditableCellInWord, setCrosswordData, handleFocusInputCell]);

    useEffect(() => {
        if (activeWord && crosswordData.game.clickFromClues) {
            handleFocusInputCell(activeWord.start.y, activeWord.start.x);
            setCrosswordData(prev => ({
                ...prev,
                game: {
                    ...prev.game,
                    clickFromClues: false,
                },
            }));
        }
    }, [activeWord, crosswordData.game.clickFromClues, handleFocusInputCell, setCrosswordData]);


    // Handle cell click
    const handleCellClick = useCallback((e: React.MouseEvent<HTMLDivElement>, row: number, col: number) => {
        e.preventDefault();
        const words = getWordsAtCell(row, col);
        const acrossWord = words.find(w => !w.vertical);
        const downWord = words.find(w => w.vertical);

        let newDirection = currentDirection;
        let newActiveWord: Annotation | null = null;

        if (acrossWord && downWord) {
            // Shared cell - toggle direction
            if (currentDirection === Direction.ACROSS) {
                newDirection = Direction.DOWN;
                newActiveWord = downWord;
            } else {
                newDirection = Direction.ACROSS;
                newActiveWord = acrossWord;
            }
        } else if (acrossWord) {
            newDirection = Direction.ACROSS;
            newActiveWord = acrossWord;
        } else if (downWord) {
            newDirection = Direction.DOWN;
            newActiveWord = downWord;
        }

        setCrosswordData(prev => ({
            ...prev,
            game: {
                ...prev.game,
            currentDirection: newDirection,
                    activeCell: { row, col },
                    activeWord: newActiveWord,
                },
        }));

        if (isCellProtected(row, col)) {
            const editableCell = findNearestEditableCell(row, col, newDirection);
            if (editableCell) {
                const {
                    direction: resolvedDirection,
                    word: editableWord,
                } = resolveWordSelection(editableCell.row, editableCell.col, newDirection);

                setCrosswordData(prev => ({
                    ...prev,
                    game: {
                        ...prev.game,
                    currentDirection: resolvedDirection,
                        activeCell: editableCell,
                        activeWord: editableWord,
                    },
                }));
                handleFocusInputCell(editableCell.row, editableCell.col);
                return;
            }
        }

        handleFocusInputCell(row, col);
    }, [currentDirection, getWordsAtCell, setCrosswordData, handleFocusInputCell, isCellProtected, findNearestEditableCell, resolveWordSelection]);

    // Handle keyboard input
    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
        if (isBlocked(row, col)) return;

        const key = e.key;
        const isLetter = /^[a-zA-Z]$/.test(key);
        const isArrowKey = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key);

        if (key === 'Tab') {
            e.preventDefault();
            moveToAdjacentWord(e.shiftKey ? "prev" : "next");
            return;
        }

        if (key === 'Enter') {
            e.preventDefault();
            return;
        }

        if (isLetter) {
            e.preventDefault();
            if (isCellProtected(row, col)) return;
            const upperKey = key.toUpperCase();

            // Update user input
            const newUserInput = [...userInput];
            if (!newUserInput[row]) {
                newUserInput[row] = [];
            }
            newUserInput[row] = [...newUserInput[row]];
            newUserInput[row][col] = upperKey;

            setCrosswordData(prev => ({
                ...prev,
                game: {
                    ...prev.game,
                    userInput: newUserInput,
                    ...clearPowerUpMarksAtCell(prev, row, col),
                    ...(prev.game.manualCheckActive ? { manualCheckActive: false } : {}),
                },
            }));

            const currentWord = getWordAtCell(row, col, currentDirection) || activeWord;
            const currentWordCompleteAndCorrect = currentWord
                ? isWordCompleteAndCorrectHelper(newUserInput, grid, currentWord)
                : false;

            if (currentWordCompleteAndCorrect && moveToNextIncompleteWord(currentWord, newUserInput)) {
                return;
            }

            // Auto-advance to next cell
            const nextCell = getNextCell(row, col, currentDirection);
            if (nextCell && !isBlocked(nextCell.row, nextCell.col)) {
                const nextWord = getWordAtCell(nextCell.row, nextCell.col, currentDirection);
                setCrosswordData(prev => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        activeCell: nextCell,
                        activeWord: nextWord,
                    },
                }));
                setTimeout(() => handleFocusInputCell(nextCell.row, nextCell.col), 0);
            }
        } else if (key === 'Backspace') {
            e.preventDefault();
            if (isCellProtected(row, col)) return;
            const newUserInput = [...userInput];
            if (!newUserInput[row]) {
                newUserInput[row] = [];
            }
            newUserInput[row] = [...newUserInput[row]];

            if (newUserInput[row][col]) {
                // Delete current cell
                newUserInput[row][col] = '';
                setCrosswordData(prev => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        userInput: newUserInput,
                        ...clearPowerUpMarksAtCell(prev, row, col),
                        ...(prev.game.manualCheckActive ? { manualCheckActive: false } : {}),
                    },
                }));
            } else {
                // Move to previous cell and delete
                let prevCell = getPrevCell(row, col, currentDirection);
                while (prevCell && (isBlocked(prevCell.row, prevCell.col) || isCellProtected(prevCell.row, prevCell.col))) {
                    prevCell = getPrevCell(prevCell.row, prevCell.col, currentDirection);
                }

                if (prevCell && !isBlocked(prevCell.row, prevCell.col)) {
                    if (!newUserInput[prevCell.row]) {
                        newUserInput[prevCell.row] = [];
                    }
                    newUserInput[prevCell.row] = [...newUserInput[prevCell.row]];
                    newUserInput[prevCell.row][prevCell.col] = '';

                    const prevWord = getWordAtCell(prevCell.row, prevCell.col, currentDirection);
                    setCrosswordData(prev => ({
                        ...prev,
                        game: {
                            ...prev.game,
                            userInput: newUserInput,
                            activeCell: prevCell,
                            activeWord: prevWord,
                            ...clearPowerUpMarksAtCell(prev, prevCell.row, prevCell.col),
                            ...(prev.game.manualCheckActive ? { manualCheckActive: false } : {}),
                        }
                    }));
                    setTimeout(() => handleFocusInputCell(prevCell.row, prevCell.col), 0);
                }
            }
        } else if (isArrowKey) {
            e.preventDefault();
            let newRow = row;
            let newCol = col;

            if (key === 'ArrowUp') {
                newRow = Math.max(0, row - 1);
            } else if (key === 'ArrowDown') {
                newRow = Math.min(grid.length - 1, row + 1);
            } else if (key === 'ArrowLeft') {
                newCol = Math.max(0, col - 1);
            } else if (key === 'ArrowRight') {
                newCol = Math.min(grid[0].length - 1, col + 1);
            }

            // Skip blocked cells
            if (isBlocked(newRow, newCol)) {
                // Try to find next non-blocked cell in arrow direction
                if (key === 'ArrowUp' && newRow > 0) {
                    for (let r = newRow - 1; r >= 0; r--) {
                        if (!isBlocked(r, col)) {
                            newRow = r;
                            break;
                        }
                    }
                } else if (key === 'ArrowDown' && newRow < grid.length - 1) {
                    for (let r = newRow + 1; r < grid.length; r++) {
                        if (!isBlocked(r, col)) {
                            newRow = r;
                            break;
                        }
                    }
                } else if (key === 'ArrowLeft' && newCol > 0) {
                    for (let c = newCol - 1; c >= 0; c--) {
                        if (!isBlocked(row, c)) {
                            newCol = c;
                            break;
                        }
                    }
                } else if (key === 'ArrowRight' && newCol < grid[0].length - 1) {
                    for (let c = newCol + 1; c < grid[0].length; c++) {
                        if (!isBlocked(row, c)) {
                            newCol = c;
                            break;
                        }
                    }
                }
            }

            if (!isBlocked(newRow, newCol)) {
                const newWord = getWordAtCell(newRow, newCol, currentDirection);
                setCrosswordData(prev => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        activeCell: { row: newRow, col: newCol },
                        activeWord: newWord,
                    },
                }));
                setTimeout(() => handleFocusInputCell(newRow, newCol), 0);
            }
        }
    }, [userInput, currentDirection, grid, isBlocked, getNextCell, getPrevCell, getWordAtCell, setCrosswordData, handleFocusInputCell, isCellProtected, clearPowerUpMarksAtCell, activeWord, moveToNextIncompleteWord, moveToAdjacentWord]);

    // Handle focus
    const handleFocus = useCallback((row: number, col: number) => {
        if (isCellProtected(row, col)) {
            const editableCell = findNearestEditableCell(row, col, currentDirection);
            if (editableCell) {
                const {
                    direction: resolvedDirection,
                    word: editableWord,
                } = resolveWordSelection(editableCell.row, editableCell.col, currentDirection);
                setCrosswordData(prev => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        currentDirection: resolvedDirection,
                        activeCell: editableCell,
                        activeWord: editableWord,
                    },
                }));
                setTimeout(() => handleFocusInputCell(editableCell.row, editableCell.col), 0);
            }
            return;
        }

        const {
            direction: resolvedDirection,
            word,
        } = resolveWordSelection(row, col, currentDirection);

        setCrosswordData(prev => ({
            ...prev,
            game: {
                ...prev.game,
                currentDirection: resolvedDirection,
                activeCell: { row, col },
                activeWord: word,
            },
        }));
    }, [currentDirection, setCrosswordData, isCellProtected, findNearestEditableCell, handleFocusInputCell, resolveWordSelection]);


    const cellClasses = classNames(styles.cell, {
        [styles.blocked]: props.isBlockedCell,
        [styles.active_word]: inActiveWord && !inCompleteCorrectWord && !lockedCell,
        [styles.active_cell]: isActive && !inCompleteCorrectWord && !lockedCell,
        [styles.correct_word]: inCompleteCorrectWord,
        [styles.locked]: lockedCell,
        [styles.powerup_word]: inWordSolvedWithWordPowerUp,
        [styles.powerup_letter]: solvedWithLetterPowerUp && !inWordSolvedWithWordPowerUp,
        [styles.disabled]: isFinishedGame,
    });

    return (
        <div
            key={`${props.row}-${props.col}`}
            className={cellClasses}
        >
            {wordStartLabel !== null && (
                <div className={styles.index}>
                    {wordStartLabel}
                </div>
            )}
            {props.isBlockedCell ? (
                <div />
            ) : (
                <input
                    ref={(el) => {
                        // eslint-disable-next-line react-hooks/immutability
                        inputRefs.current[`${props.row}-${props.col}`] = el;
                    }}
                    disabled={isFinishedGame}
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    type="text"
                    value={cellValue}
                    onChange={() => { }} // Controlled by onKeyDown
                    onKeyDown={(e) => handleKeyDown(e, props.row, props.col)}
                    onClick={(e) => handleCellClick(e, props.row, props.col)}
                    onFocus={() => handleFocus(props.row, props.col)}
                    className={styles.input}
                    maxLength={1}
                />
            )}
        </div>
    );
};

export default Cell;
