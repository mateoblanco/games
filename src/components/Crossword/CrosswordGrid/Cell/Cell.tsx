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
import { motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useScopedCrosswordAtom } from "../../CrosswordModeProvider";
import { useActiveWordHighlightWave } from "../ActiveWordHighlightWaveContext";
import { useCorrectWordWave } from "../CorrectWordWaveContext";
import {
    getWordCellKeys,
    getWordKey,
    getWordValueFromUserInput,
    isWordComplete as isWordCompleteHelper,
} from "./helpers";
import styles from "./Cell.module.scss";
import useCellHandlers from "./useCellHandlers";
import { GameType } from "@/store/atoms/common";

const ACTIVE_WORD_STAGGER_STEP_S = 0.028;
const ACTIVE_WORD_HIGHLIGHT_DURATION_S = 0.08;
const ACTIVE_CELL_SCALE = 1.2;
/** Scale at the start of each highlight wave (stagger animates up to 1, or 1.2 for the active cell). */
const ACTIVE_WORD_WAVE_SCALE_FROM = 0.8;
/** Correct-word wave: uniform scale 0.9 → 1 on every letter. */
const CORRECT_WORD_WAVE_SCALE_FROM = 0.9;

type Props = {
    isBlockedCell: boolean;
    row: number;
    col: number;
    inputRefs: React.RefObject<{ [key: string]: HTMLInputElement | null }>;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;

}

type SelectionSource = "click" | "focus" | "keyboard" | "redirect";

const AUTO_CHECK_DEBOUNCE_MS = 120;

const Cell = (props: Props) => {
    const { inputRefs } = props;
    const { wave: activeWordHighlightWave, bumpWave: bumpActiveWordHighlightWave } = useActiveWordHighlightWave();
    const { payload: correctWordPayload } = useCorrectWordWave();
    const crosswordAtom = useScopedCrosswordAtom();
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const { client } = useOrpc();
    const addErrorToast = useAddErrorToast();

    const grid = crosswordData.game.grid!;
    const currentDirection = crosswordData.game.currentDirection!;
    const userInput = useMemo(() => crosswordData.game.userInput || [], [crosswordData.game.userInput]);
    const activeCell = crosswordData.game.activeCell || null;
    const activeWord = crosswordData.game.activeWord || null;
    const solvedWordKeys = useMemo(() => crosswordData.game.solvedWordKeys || [], [crosswordData.game.solvedWordKeys]);
    const pendingWordKeys = useMemo(() => crosswordData.game.pendingWordKeys || [], [crosswordData.game.pendingWordKeys]);
    const pendingCellKeys = useMemo(() => crosswordData.game.pendingCellKeys || [], [crosswordData.game.pendingCellKeys]);
    const pendingWordKeySet = useMemo(() => new Set(pendingWordKeys), [pendingWordKeys]);
    const pendingCellKeySet = useMemo(() => new Set(pendingCellKeys), [pendingCellKeys]);
    const autoCheckTimeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const lastAutoCheckedValueRef = useRef<Record<string, string>>({});
    const skipNextFocusSelectionRef = useRef<string | null>(null);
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


    const handleFocusInputCell = useCallback((
        row: number,
        col: number,
        options: { skipSelectionOnFocus?: boolean } = {}
    ) => {
        const key = `${row}-${col}`;
        const input = inputRefs.current[key];
        if (input) {
            const wasAlreadyFocused = document.activeElement === input;
            if (options.skipSelectionOnFocus) {
                skipNextFocusSelectionRef.current = key;
            }
            input.focus();
            input.select();
            if (options.skipSelectionOnFocus && wasAlreadyFocused) {
                skipNextFocusSelectionRef.current = null;
            }
        }
    }, [inputRefs]);

    const shouldSkipFocusSelection = useCallback((row: number, col: number) => {
        const key = `${row}-${col}`;
        if (skipNextFocusSelectionRef.current !== key) {
            return false;
        }

        skipNextFocusSelectionRef.current = null;
        return true;
    }, []);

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

    const applyActiveSelection = useCallback((
        row: number,
        col: number,
        direction: Direction,
        word: Annotation | null,
    ) => {
        setCrosswordData(prev => ({
            ...prev,
            game: {
                ...prev.game,
                currentDirection: direction,
                activeCell: { row, col },
                activeWord: word,
            },
        }));
    }, [setCrosswordData]);

    const selectCell = useCallback((
        row: number,
        col: number,
        source: SelectionSource,
        options: { preferredDirection?: Direction } = {},
    ): { row: number; col: number; direction: Direction; word: Annotation | null; redirected: boolean } | null => {
        const preferredDirection = options.preferredDirection ?? currentDirection;
        const isSameActiveCell = activeCell?.row === row && activeCell?.col === col;

        if (isCellProtected(row, col)) {
            const editableCell = findNearestEditableCell(row, col, preferredDirection);
            if (!editableCell) {
                return null;
            }

            const redirectedSelection = resolveWordSelection(
                editableCell.row,
                editableCell.col,
                preferredDirection,
            );

            applyActiveSelection(
                editableCell.row,
                editableCell.col,
                redirectedSelection.direction,
                redirectedSelection.word,
            );

            return {
                row: editableCell.row,
                col: editableCell.col,
                direction: redirectedSelection.direction,
                word: redirectedSelection.word,
                redirected: true,
            };
        }

        const wordsAtCell = getWordsAtCell(row, col);
        const acrossWord = wordsAtCell.find((word) => !word.vertical) || null;
        const downWord = wordsAtCell.find((word) => word.vertical) || null;
        const hasCrossingWords = Boolean(acrossWord && downWord);

        let nextSelection: { direction: Direction; word: Annotation | null };

        if (source === "click" && isSameActiveCell && hasCrossingWords) {
            const toggledDirection =
                currentDirection === Direction.ACROSS ? Direction.DOWN : Direction.ACROSS;
            nextSelection = {
                direction: toggledDirection,
                word: toggledDirection === Direction.ACROSS ? acrossWord : downWord,
            };
        } else {
            nextSelection = resolveWordSelection(row, col, preferredDirection);
        }

        applyActiveSelection(row, col, nextSelection.direction, nextSelection.word);

        return {
            row,
            col,
            direction: nextSelection.direction,
            word: nextSelection.word,
            redirected: false,
        };
    }, [
        activeCell,
        applyActiveSelection,
        currentDirection,
        findNearestEditableCell,
        getWordsAtCell,
        isCellProtected,
        resolveWordSelection,
    ]);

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

        const selection = selectCell(nextEditableCell.row, nextEditableCell.col, "keyboard", {
            preferredDirection: nextIncompleteWord.vertical ? Direction.DOWN : Direction.ACROSS,
        });
        if (!selection) return false;

        setTimeout(() => handleFocusInputCell(selection.row, selection.col, {
            skipSelectionOnFocus: true,
        }), 0);

        return true;
    }, [sortedAnnotations, solvedWordKeys, getFirstEditableCellInWord, selectCell, handleFocusInputCell]);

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

            const selection = selectCell(nextEditableCell.row, nextEditableCell.col, "keyboard", {
                preferredDirection: nextWord.vertical ? Direction.DOWN : Direction.ACROSS,
            });
            if (!selection) continue;

            setTimeout(() => handleFocusInputCell(selection.row, selection.col, {
                skipSelectionOnFocus: true,
            }), 0);
            return true;
        }

        return false;
    }, [sortedAnnotations, activeWord, getFirstEditableCellInWord, selectCell, handleFocusInputCell]);

    useEffect(() => {
        if (activeWord && crosswordData.game.clickFromClues) {
            handleFocusInputCell(activeWord.start.y, activeWord.start.x, {
                skipSelectionOnFocus: true,
            });
            setCrosswordData(prev => ({
                ...prev,
                game: {
                    ...prev.game,
                    clickFromClues: false,
                },
            }));
        }
    }, [activeWord, crosswordData.game.clickFromClues, handleFocusInputCell, setCrosswordData]);


    const handleCellClick = useCallback((e: React.MouseEvent<HTMLInputElement>, row: number, col: number) => {
        e.preventDefault();
        const priorWordKey = activeWord ? getWordKey(activeWord) : null;
        const selection = selectCell(row, col, "click");
        if (!selection) {
            return;
        }

        handleFocusInputCell(selection.row, selection.col, {
            skipSelectionOnFocus: true,
        });

        const finalWordKey = selection.word ? getWordKey(selection.word) : null;
        if (priorWordKey && finalWordKey === priorWordKey) {
            bumpActiveWordHighlightWave();
        }
    }, [
        activeWord,
        bumpActiveWordHighlightWave,
        handleFocusInputCell,
        selectCell,
    ]);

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
                const selection = selectCell(nextCell.row, nextCell.col, "keyboard", {
                    preferredDirection: currentDirection,
                });
                if (selection) {
                    setTimeout(() => handleFocusInputCell(selection.row, selection.col, {
                        skipSelectionOnFocus: true,
                    }), 0);
                }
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
                    setCrosswordData(prev => ({
                        ...prev,
                        game: {
                            ...prev.game,
                            userInput: newUserInput,
                            ...clearPowerUpMarksAtCell(prev, prevCell.row, prevCell.col),
                            ...(prev.game.manualCheckActive ? { manualCheckActive: false } : {}),
                        }
                    }));
                    const selection = selectCell(prevCell.row, prevCell.col, "keyboard", {
                        preferredDirection: currentDirection,
                    });
                    if (selection) {
                        setTimeout(() => handleFocusInputCell(selection.row, selection.col, {
                            skipSelectionOnFocus: true,
                        }), 0);
                    }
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
                const selection = selectCell(newRow, newCol, "keyboard", {
                    preferredDirection: currentDirection,
                });
                if (selection) {
                    setTimeout(() => handleFocusInputCell(selection.row, selection.col, {
                        skipSelectionOnFocus: true,
                    }), 0);
                }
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
        selectCell,
    ]);

    const handleFocus = useCallback((row: number, col: number) => {
        if (shouldSkipFocusSelection(row, col)) {
            return;
        }

        const selection = selectCell(row, col, "focus");
        if (selection?.redirected) {
            setTimeout(() => handleFocusInputCell(selection.row, selection.col, {
                skipSelectionOnFocus: true,
            }), 0);
        }
    }, [handleFocusInputCell, selectCell, shouldSkipFocusSelection]);

    const isPendingValidation = useMemo(() => {
        if (props.isBlockedCell) return false;

        const cellKey = `${props.row}-${props.col}`;
        if (pendingCellKeySet.has(cellKey)) {
            return true;
        }

        return getWordsAtCell(props.row, props.col).some((word) => pendingWordKeySet.has(getWordKey(word)));
    }, [getWordsAtCell, pendingCellKeySet, pendingWordKeySet, props.col, props.isBlockedCell, props.row]);

    const highlightPalette = useMemo(() => {
        const isMini = props.gameType === GameType.MINI_CROSSWORD;
        return {
            cellBg: "var(--color-crossword-grid-cell-background)",
            cellBorder: "var(--color-crossword-grid-cell-border)",
            wordBg: isMini
                ? "var(--color-mini-crossword-grid-active-word-background)"
                : "var(--color-crossword-grid-active-word-background)",
            wordBorder: isMini
                ? "var(--color-mini-crossword-grid-active-cell-border)"
                : "var(--color-crossword-grid-active-cell-border)",
            activeCellBg: isMini
                ? "var(--color-mini-crossword-grid-active-cell-background)"
                : "var(--color-crossword-grid-active-cell-background)",
        };
    }, [props.gameType]);

    const correctHighlightPalette = useMemo(
        () => ({
            correctBg: "var(--color-crossword-grid-correct-word-background)",
            correctBorder: "var(--color-crossword-grid-correct-word-border)",
        }),
        [],
    );

    const shouldStaggerActiveWordHighlight =
        inActiveWord && !inCompleteCorrectWord && !lockedCell;

    const activeWordHighlightDistance = useMemo(() => {
        if (!shouldStaggerActiveWordHighlight || !activeWord) {
            return 0;
        }

        const keys = getWordCellKeys(activeWord);
        const cellKey = `${props.row}-${props.col}`;
        const myIdx = keys.indexOf(cellKey);
        if (myIdx < 0) {
            return 0;
        }

        const origin = crosswordData.game.activeCell;
        if (!origin) {
            return myIdx;
        }

        const originKey = `${origin.row}-${origin.col}`;
        const originIdx = keys.indexOf(originKey);
        if (originIdx < 0) {
            return myIdx;
        }

        return Math.abs(myIdx - originIdx);
    }, [
        activeWord,
        crosswordData.game.activeCell,
        props.row,
        props.col,
        shouldStaggerActiveWordHighlight,
    ]);

    const participatesInCorrectWordWave = useMemo(() => {
        if (!correctWordPayload?.wordKeys.size) {
            return false;
        }

        return getWordsAtCell(props.row, props.col).some((w) =>
            correctWordPayload.wordKeys.has(getWordKey(w)),
        );
    }, [correctWordPayload, getWordsAtCell, props.row, props.col]);

    const correctWordHighlightDistance = useMemo(() => {
        if (!participatesInCorrectWordWave || !correctWordPayload) {
            return 0;
        }

        const matchingWords = getWordsAtCell(props.row, props.col).filter((w) =>
            correctWordPayload.wordKeys.has(getWordKey(w)),
        );
        if (!matchingWords.length) {
            return 0;
        }

        const origin = correctWordPayload.origin;
        const cellKey = `${props.row}-${props.col}`;
        const word =
            (origin
                ? matchingWords.find((w) =>
                    getWordCellKeys(w).includes(`${origin.row}-${origin.col}`),
                )
                : null) ?? matchingWords[0];
        const keys = getWordCellKeys(word);
        const myIdx = keys.indexOf(cellKey);
        if (myIdx < 0) {
            return 0;
        }

        if (!origin) {
            return myIdx;
        }

        const originIdx = keys.indexOf(`${origin.row}-${origin.col}`);
        if (originIdx < 0) {
            return myIdx;
        }

        return Math.abs(myIdx - originIdx);
    }, [
        correctWordPayload,
        getWordsAtCell,
        participatesInCorrectWordWave,
        props.row,
        props.col,
    ]);

    const shouldMotionCorrectWordWave =
        participatesInCorrectWordWave &&
        inCompleteCorrectWord &&
        shouldCheck &&
        correctWordPayload !== null;

    const restingVisual = useMemo(() => {
        if (inCompleteCorrectWord || lockedCell || solvedWithLetterPowerUp) {
            return {
                backgroundColor: correctHighlightPalette.correctBg,
                borderColor: correctHighlightPalette.correctBorder,
                scale: 1,
            };
        }

        if (inActiveWord) {
            return {
                backgroundColor: isActive ? highlightPalette.activeCellBg : highlightPalette.wordBg,
                borderColor: highlightPalette.wordBorder,
                scale: isActive ? ACTIVE_CELL_SCALE : 1,
            };
        }

        if (isPendingValidation) {
            return {
                backgroundColor: highlightPalette.cellBg,
                borderColor: highlightPalette.wordBorder,
                scale: 1,
            };
        }

        if (isActive) {
            return {
                backgroundColor: highlightPalette.activeCellBg,
                borderColor: highlightPalette.wordBorder,
                scale: ACTIVE_CELL_SCALE,
            };
        }

        return {
            backgroundColor: highlightPalette.cellBg,
            borderColor: highlightPalette.cellBorder,
            scale: 1,
        };
    }, [
        correctHighlightPalette.correctBg,
        correctHighlightPalette.correctBorder,
        highlightPalette.activeCellBg,
        highlightPalette.cellBg,
        highlightPalette.cellBorder,
        highlightPalette.wordBg,
        highlightPalette.wordBorder,
        inActiveWord,
        inCompleteCorrectWord,
        isActive,
        isPendingValidation,
        lockedCell,
        solvedWithLetterPowerUp,
    ]);

    const motionInitial = useMemo(() => {
        if (shouldMotionCorrectWordWave) {
            return {
                backgroundColor: highlightPalette.cellBg,
                borderColor: highlightPalette.cellBorder,
                scale: CORRECT_WORD_WAVE_SCALE_FROM,
            };
        }

        if (shouldStaggerActiveWordHighlight) {
            return {
                backgroundColor: highlightPalette.cellBg,
                borderColor: highlightPalette.cellBorder,
                scale: ACTIVE_WORD_WAVE_SCALE_FROM,
            };
        }

        return false;
    }, [
        highlightPalette.cellBg,
        highlightPalette.cellBorder,
        shouldMotionCorrectWordWave,
        shouldStaggerActiveWordHighlight,
    ]);

    const motionAnimate = useMemo(() => {
        if (shouldMotionCorrectWordWave) {
            return {
                backgroundColor: correctHighlightPalette.correctBg,
                borderColor: correctHighlightPalette.correctBorder,
                scale: 1,
                transition: {
                    delay: correctWordHighlightDistance * ACTIVE_WORD_STAGGER_STEP_S,
                    duration: ACTIVE_WORD_HIGHLIGHT_DURATION_S,
                    ease: [0.22, 1, 0.36, 1],
                },
            };
        }

        if (shouldStaggerActiveWordHighlight) {
            return {
                backgroundColor: isActive ? highlightPalette.activeCellBg : highlightPalette.wordBg,
                borderColor: highlightPalette.wordBorder,
                scale: isActive ? ACTIVE_CELL_SCALE : 1,
                transition: {
                    delay: activeWordHighlightDistance * ACTIVE_WORD_STAGGER_STEP_S,
                    duration: ACTIVE_WORD_HIGHLIGHT_DURATION_S,
                    ease: [0.22, 1, 0.36, 1],
                },
            };
        }

        return {
            ...restingVisual,
            transition: { duration: 0.12, ease: "easeOut" },
        };
    }, [
        activeWordHighlightDistance,
        correctHighlightPalette.correctBg,
        correctHighlightPalette.correctBorder,
        correctWordHighlightDistance,
        highlightPalette.activeCellBg,
        highlightPalette.wordBg,
        highlightPalette.wordBorder,
        isActive,
        restingVisual,
        shouldMotionCorrectWordWave,
        shouldStaggerActiveWordHighlight,
    ]);

    const motionKey = useMemo(() => {
        if (shouldMotionCorrectWordWave && correctWordPayload) {
            return `correct-${correctWordPayload.waveId}`;
        }

        if (shouldStaggerActiveWordHighlight) {
            return `active-${activeWordHighlightWave}`;
        }

        return "rest";
    }, [
        activeWordHighlightWave,
        correctWordPayload,
        shouldMotionCorrectWordWave,
        shouldStaggerActiveWordHighlight,
    ]);

    useLayoutEffect(() => {
        if (!isActive || props.isBlockedCell) {
            return;
        }

        const input = inputRefs.current[`${props.row}-${props.col}`];
        if (!input || document.activeElement === input) {
            return;
        }

        handleFocusInputCell(props.row, props.col, {
            skipSelectionOnFocus: true,
        });
    }, [
        handleFocusInputCell,
        inputRefs,
        isActive,
        motionKey,
        props.col,
        props.isBlockedCell,
        props.row,
    ]);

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
        </>
    );

    if (props.isBlockedCell) {
        return (
            <div className={cellClasses}>
                {cellInner}
            </div>
        );
    }

    return (
        <motion.div
            key={motionKey}
            className={cellClasses}
            style={{ transformOrigin: "center center" }}
            initial={motionInitial}
            animate={motionAnimate}
        >
            {cellInner}
        </motion.div>
    );
};

export default Cell;
