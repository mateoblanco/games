import { useAddErrorToast } from "@/hooks/GameQueries/useAddErrorToast";
import {
    getORPCErrorCode,
    getORPCErrorPayload,
    getORPCErrorStatus,
    resolveErrorPresentation,
} from "@/lib/api-errors";
import { useOrpc } from "@/providers/OrpcProvider";
import { Direction, CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { Annotation } from "@/store/types";
import classNames from "classnames";
import { useAtom } from "jotai";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useScopedCrosswordAtom } from "../../CrosswordModeProvider";
import {
    getWordCellKeys,
    getWordKey,
    getWordValueFromUserInput,
    isWordComplete as isWordCompleteHelper,
} from "./helpers";
import styles from "./Cell.module.scss";
import useCellHandlers from "./useCellHandlers";
import { GameType } from "@/store/atoms/common";

type Props = {
    isBlockedCell: boolean;
    row: number;
    col: number;
    inputRefs: React.RefObject<{ [key: string]: HTMLInputElement | null }>;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;

}

const AUTO_CHECK_DEBOUNCE_MS = 120;

const Cell = (props: Props) => {
    const { inputRefs } = props;
    const crosswordAtom = useScopedCrosswordAtom();
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const { client } = useOrpc();
    const addErrorToast = useAddErrorToast();

    const grid = crosswordData.game.grid!;
    const currentDirection = crosswordData.game.currentDirection!;
    const userInput = useMemo(() => crosswordData.game.userInput || [], [crosswordData.game.userInput]);
    const activeWord = crosswordData.game.activeWord || null;
    const solvedWordKeys = useMemo(() => crosswordData.game.solvedWordKeys || [], [crosswordData.game.solvedWordKeys]);
    const pendingWordKeys = useMemo(() => crosswordData.game.pendingWordKeys || [], [crosswordData.game.pendingWordKeys]);
    const pendingCellKeys = useMemo(() => crosswordData.game.pendingCellKeys || [], [crosswordData.game.pendingCellKeys]);
    const pendingWordKeySet = useMemo(() => new Set(pendingWordKeys), [pendingWordKeys]);
    const pendingCellKeySet = useMemo(() => new Set(pendingCellKeys), [pendingCellKeys]);
    const autoCheckTimeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const lastAutoCheckedValueRef = useRef<Record<string, string>>({});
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

    useEffect(() => {
        const timeouts = autoCheckTimeoutsRef.current;
        return () => {
            for (const timeoutId of Object.values(timeouts)) {
                clearTimeout(timeoutId);
            }
        };
    }, []);

    const scheduleAutoCheckForWord = useCallback((annotation: Annotation, nextUserInput: string[][]) => {
        const sessionId = crosswordData.game.sessionId;
        if (crosswordData.gameConfig.checkMode !== "auto" || !sessionId) {
            return;
        }

        if (!isWordCompleteHelper(nextUserInput, annotation)) {
            return;
        }

        const wordKey = getWordKey(annotation);
        const value = getWordValueFromUserInput(nextUserInput, annotation);

        if (!value) {
            return;
        }

        if (lastAutoCheckedValueRef.current[wordKey] === value) {
            return;
        }

        if (autoCheckTimeoutsRef.current[wordKey]) {
            clearTimeout(autoCheckTimeoutsRef.current[wordKey]);
        }

        autoCheckTimeoutsRef.current[wordKey] = setTimeout(() => {
            setCrosswordData((prev) => ({
                ...prev,
                game: {
                    ...prev.game,
                    pendingWordKeys: Array.from(new Set([...(prev.game.pendingWordKeys || []), wordKey])),
                },
            }));

            void client.crosswordCheckWord({
                sessionId,
                word: {
                    index: annotation.index,
                    vertical: annotation.vertical,
                    value,
                },
            }).then((data) => {
                setCrosswordData((prev) => ({
                    ...prev,
                    finishedGame: data.allSolved ? CrosswordFinishedGame.WON : prev.finishedGame,
                    game: {
                        ...prev.game,
                        solvedWordKeys: data.solvedWordKeys,
                        lockedCellKeys: data.lockedCellKeys,
                        scoreSnapshot: data.scoreSnapshot,
                        ...(data.allSolved ? { activeCell: null, activeWord: null } : {}),
                    },
                }));
            }).catch((error) => {
                const status = getORPCErrorStatus(error);
                const payload = getORPCErrorPayload(error);
                const presentation = resolveErrorPresentation({
                    code: payload?.code ?? getORPCErrorCode(error),
                    source: "Crossword auto check",
                    status,
                });
                console.error("Crossword auto check failed", {
                    status,
                    code: payload?.code,
                    message: payload?.message,
                    error,
                });

                if (presentation.action === "toast") {
                    addErrorToast(presentation.descriptionKey);
                }
            }).finally(() => {
                setCrosswordData((prev) => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        pendingWordKeys: (prev.game.pendingWordKeys || []).filter((pendingWordKey) => pendingWordKey !== wordKey),
                    },
                }));
            });
            lastAutoCheckedValueRef.current[wordKey] = value;
        }, AUTO_CHECK_DEBOUNCE_MS);
    }, [addErrorToast, client, crosswordData.game.sessionId, crosswordData.gameConfig.checkMode, setCrosswordData]);

    const resetAutoCheckCacheAtCell = useCallback((row: number, col: number) => {
        const wordsAtCell = getWordsAtCell(row, col);

        for (const word of wordsAtCell) {
            const wordKey = getWordKey(word);
            delete lastAutoCheckedValueRef.current[wordKey];

            const timeoutId = autoCheckTimeoutsRef.current[wordKey];
            if (timeoutId) {
                clearTimeout(timeoutId);
                delete autoCheckTimeoutsRef.current[wordKey];
            }
        }
    }, [getWordsAtCell]);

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
        const solvedWordSet = new Set(solvedWordKeys);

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

        const nextIncompleteWord = orderedCandidates.find((annotation) => {
            const key = getWordKey(annotation);
            return !solvedWordSet.has(key) || !isWordCompleteHelper(latestUserInput, annotation);
        });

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
    }, [sortedAnnotations, solvedWordKeys, getFirstEditableCellInWord, setCrosswordData, handleFocusInputCell]);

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


    const handleCellClick = useCallback((e: React.MouseEvent<HTMLDivElement>, row: number, col: number) => {
        e.preventDefault();
        const words = getWordsAtCell(row, col);
        const acrossWord = words.find(w => !w.vertical);
        const downWord = words.find(w => w.vertical);

        let newDirection = currentDirection;
        let newActiveWord: Annotation | null = null;

        if (acrossWord && downWord) {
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

    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
        if (isBlocked(row, col)) return;

        const key = e.key;
        const isLetter = /^[a-zA-Z]$/.test(key);
        const isArrowKey = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key);

        if (key === "Tab") {
            e.preventDefault();
            moveToAdjacentWord(e.shiftKey ? "prev" : "next");
            return;
        }

        if (key === "Enter") {
            e.preventDefault();
            return;
        }

        if (isLetter) {
            e.preventDefault();
            if (isCellProtected(row, col)) return;
            const upperKey = key.toUpperCase();

            const newUserInput = [...userInput];
            if (!newUserInput[row]) {
                newUserInput[row] = [];
            }
            newUserInput[row] = [...newUserInput[row]];
            newUserInput[row][col] = upperKey;

            resetAutoCheckCacheAtCell(row, col);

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

            if (currentWord) {
                scheduleAutoCheckForWord(currentWord, newUserInput);
            }

            if (currentWord && isWordCompleteHelper(newUserInput, currentWord) && moveToNextIncompleteWord(currentWord, newUserInput)) {
                return;
            }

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
        } else if (key === "Backspace") {
            e.preventDefault();
            if (isCellProtected(row, col)) return;
            const newUserInput = [...userInput];
            if (!newUserInput[row]) {
                newUserInput[row] = [];
            }
            newUserInput[row] = [...newUserInput[row]];

            if (newUserInput[row][col]) {
                newUserInput[row][col] = "";
                resetAutoCheckCacheAtCell(row, col);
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
                let prevCell = getPrevCell(row, col, currentDirection);
                while (prevCell && (isBlocked(prevCell.row, prevCell.col) || isCellProtected(prevCell.row, prevCell.col))) {
                    prevCell = getPrevCell(prevCell.row, prevCell.col, currentDirection);
                }

                if (prevCell && !isBlocked(prevCell.row, prevCell.col)) {
                    if (!newUserInput[prevCell.row]) {
                        newUserInput[prevCell.row] = [];
                    }
                    newUserInput[prevCell.row] = [...newUserInput[prevCell.row]];
                    newUserInput[prevCell.row][prevCell.col] = "";

                    resetAutoCheckCacheAtCell(prevCell.row, prevCell.col);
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

            if (key === "ArrowUp") {
                newRow = Math.max(0, row - 1);
            } else if (key === "ArrowDown") {
                newRow = Math.min(grid.length - 1, row + 1);
            } else if (key === "ArrowLeft") {
                newCol = Math.max(0, col - 1);
            } else if (key === "ArrowRight") {
                newCol = Math.min(grid[0].length - 1, col + 1);
            }

            if (isBlocked(newRow, newCol)) {
                if (key === "ArrowUp" && newRow > 0) {
                    for (let r = newRow - 1; r >= 0; r--) {
                        if (!isBlocked(r, col)) {
                            newRow = r;
                            break;
                        }
                    }
                } else if (key === "ArrowDown" && newRow < grid.length - 1) {
                    for (let r = newRow + 1; r < grid.length; r++) {
                        if (!isBlocked(r, col)) {
                            newRow = r;
                            break;
                        }
                    }
                } else if (key === "ArrowLeft" && newCol > 0) {
                    for (let c = newCol - 1; c >= 0; c--) {
                        if (!isBlocked(row, c)) {
                            newCol = c;
                            break;
                        }
                    }
                } else if (key === "ArrowRight" && newCol < grid[0].length - 1) {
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
    }, [
        isBlocked,
        moveToAdjacentWord,
        isCellProtected,
        userInput,
        resetAutoCheckCacheAtCell,
        setCrosswordData,
        clearPowerUpMarksAtCell,
        getWordAtCell,
        currentDirection,
        activeWord,
        scheduleAutoCheckForWord,
        moveToNextIncompleteWord,
        getNextCell,
        handleFocusInputCell,
        getPrevCell,
        grid,
    ]);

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

    const isPendingValidation = useMemo(() => {
        if (props.isBlockedCell) return false;

        const cellKey = `${props.row}-${props.col}`;
        if (pendingCellKeySet.has(cellKey)) {
            return true;
        }

        return getWordsAtCell(props.row, props.col).some((word) => pendingWordKeySet.has(getWordKey(word)));
    }, [getWordsAtCell, pendingCellKeySet, pendingWordKeySet, props.col, props.isBlockedCell, props.row]);


    const cellClasses = classNames(styles.cell, {
        [styles.crossword_cell]: props.gameType === GameType.CROSSWORD,
        [styles.mini_crossword_cell]: props.gameType === GameType.MINI_CROSSWORD,
        [styles.blocked]: props.isBlockedCell,
        [styles.active_word]: inActiveWord && !inCompleteCorrectWord && !lockedCell,
        [styles.active_cell]: isActive && !inCompleteCorrectWord && !lockedCell,
        [styles.correct_word]: inCompleteCorrectWord,
        [styles.locked]: lockedCell,
        [styles.powerup_word]: inWordSolvedWithWordPowerUp,
        [styles.powerup_letter]: solvedWithLetterPowerUp && !inWordSolvedWithWordPowerUp,
        [styles.pending_validation]: isPendingValidation,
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
                    onChange={() => { }}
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
