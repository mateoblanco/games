import { crosswordAtom, Direction, FinishedGame } from "@/store/atoms/crosswordAtom";
import { Annotation } from "@/store/types";
import { useAtom } from "jotai";
import { useCallback, useEffect, useMemo, } from "react";
import useCellHandlers from "./useCellHandlers";
import styles from "./Cell.module.scss";
import classNames from "classnames";

type Props = {
    isBlockedCell: boolean;
    row: number;
    col: number;
    inputRefs: React.RefObject<{ [key: string]: HTMLInputElement | null }>;
}

const Cell = (props: Props) => {
    const { inputRefs } = props;
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const grid = crosswordData.grid!;
    const currentDirection = crosswordData.currentDirection!;
    const userInput = useMemo(() => crosswordData.userInput || [], [crosswordData.userInput]);
    const activeWord = crosswordData.activeWord || null;
    const isFinishedGame = crosswordData.finishedGame === FinishedGame.REVEALED || crosswordData.finishedGame === FinishedGame.WON || crosswordData.finishedGame === FinishedGame.LOST;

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
        isCellSolvedWithLetterPowerUp,
        isCellInWordSolvedWithWordPowerUp,
    } = useCellHandlers()
    
    const wordStartIndexes = getWordStartIndexes(props.row, props.col);
    const wordStartLabel = wordStartIndexes.length ? wordStartIndexes.join("/") : null;
    const cellValue = getCellValue(props.row, props.col)
    const isActive = isActiveCell(props.row, props.col)
    const inActiveWord = isInActiveWord(props.row, props.col)
    const shouldCheck = crosswordData.gameConfig.autoCheck || crosswordData.manualCheckActive;
    const inCompleteCorrectWord = shouldCheck ? isInCompleteCorrectWord(props.row, props.col) : false;
    const solvedWithLetterPowerUp = isCellSolvedWithLetterPowerUp(props.row, props.col)
    const inWordSolvedWithWordPowerUp = isCellInWordSolvedWithWordPowerUp(props.row, props.col)

    const getCellKey = useCallback((row: number, col: number) => `${row}-${col}`, []);
    const clearPowerUpMarksAtCell = useCallback((
        prevData: typeof crosswordData,
        row: number,
        col: number
    ) => {
        const cellKey = getCellKey(row, col);
        const wordIndexesAtCell = new Set(getWordsAtCell(row, col).map(word => word.index));

        return {
            powerUpLetterCells: prevData.powerUpLetterCells.filter((key) => key !== cellKey),
            powerUpWordIndexes: prevData.powerUpWordIndexes.filter((index) => !wordIndexesAtCell.has(index)),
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

    useEffect(() => {
        if (activeWord && crosswordData.clickFromClues) {
            handleFocusInputCell(activeWord.start.y, activeWord.start.x);
            setCrosswordData(prev => ({
                ...prev,
                clickFromClues: false,
            }));
        }
    }, [activeWord, crosswordData.clickFromClues, handleFocusInputCell, setCrosswordData]);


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
            currentDirection: newDirection,
            activeCell: { row, col },
            activeWord: newActiveWord,
        }));

        handleFocusInputCell(row, col);
    }, [currentDirection, getWordsAtCell, setCrosswordData, handleFocusInputCell]);

    // Handle keyboard input
    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
        if (isBlocked(row, col)) return;

        const key = e.key;
        const isLetter = /^[a-zA-Z]$/.test(key);
        const isArrowKey = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key);

        if (key === 'Tab' || key === 'Enter') {
            e.preventDefault();
            return;
        }

        if (isLetter) {
            e.preventDefault();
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
                userInput: newUserInput,
                ...clearPowerUpMarksAtCell(prev, row, col),
                ...(prev.manualCheckActive ? { manualCheckActive: false } : {}),
            }));

            // Auto-advance to next cell
            const nextCell = getNextCell(row, col, currentDirection);
            if (nextCell && !isBlocked(nextCell.row, nextCell.col)) {
                const nextWord = getWordAtCell(nextCell.row, nextCell.col, currentDirection);
                setCrosswordData(prev => ({
                    ...prev,
                    activeCell: nextCell,
                    activeWord: nextWord,
                }));
                setTimeout(() => handleFocusInputCell(nextCell.row, nextCell.col), 0);
            }
        } else if (key === 'Backspace') {
            e.preventDefault();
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
                    userInput: newUserInput,
                    ...clearPowerUpMarksAtCell(prev, row, col),
                    ...(prev.manualCheckActive ? { manualCheckActive: false } : {}),
                }));
            } else {
                // Move to previous cell and delete
                const prevCell = getPrevCell(row, col, currentDirection);
                if (prevCell && !isBlocked(prevCell.row, prevCell.col)) {
                    if (!newUserInput[prevCell.row]) {
                        newUserInput[prevCell.row] = [];
                    }
                    newUserInput[prevCell.row] = [...newUserInput[prevCell.row]];
                    newUserInput[prevCell.row][prevCell.col] = '';

                    const prevWord = getWordAtCell(prevCell.row, prevCell.col, currentDirection);
                    setCrosswordData(prev => ({
                        ...prev,
                        userInput: newUserInput,
                        activeCell: prevCell,
                        activeWord: prevWord,
                        ...clearPowerUpMarksAtCell(prev, prevCell.row, prevCell.col),
                        ...(prev.manualCheckActive ? { manualCheckActive: false } : {}),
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
                    activeCell: { row: newRow, col: newCol },
                    activeWord: newWord,
                }));
                setTimeout(() => handleFocusInputCell(newRow, newCol), 0);
            }
        }
    }, [userInput, currentDirection, grid, isBlocked, getNextCell, getPrevCell, getWordAtCell, setCrosswordData, handleFocusInputCell]);

    // Handle focus
    const handleFocus = useCallback((row: number, col: number) => {
        const word = getWordAtCell(row, col, currentDirection);
        setCrosswordData(prev => ({
            ...prev,
            activeCell: { row, col },
            activeWord: word,
        }));
    }, [currentDirection, getWordAtCell, setCrosswordData]);


    const cellClasses = classNames(styles.cell, {
        [styles.blocked]: props.isBlockedCell,
        [styles.active_word]: inActiveWord && !inCompleteCorrectWord,
        [styles.active_cell]: isActive && !inCompleteCorrectWord,
        [styles.correct_word]: inCompleteCorrectWord,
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