import { Direction, type CrosswordData } from "@/store/atoms/commonCrossword";
import { Annotation } from "@/store/types";
import {
    KeyboardEvent as ReactKeyboardEvent,
    MouseEvent as ReactMouseEvent,
    RefObject,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
} from "react";
import {
    getWordCellKeys,
    getWordKey,
    isWordComplete as isWordCompleteHelper,
} from "./helpers";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { GameType } from "@/store/atoms/common";
import { useUser } from "@/providers/UserProvider";

type SelectionSource = "click" | "focus" | "keyboard" | "redirect";
type CellPosition = { row: number; col: number };
type SetCrosswordData = (updater: (prev: CrosswordData) => CrosswordData) => void;

type ClearedPowerUpMarks = Pick<CrosswordData["game"], "powerUpLetterCells" | "powerUpWordIndexes">;

type SelectionResult = {
    row: number;
    col: number;
    direction: Direction;
    word: Annotation | null;
    redirected: boolean;
};

type UseCellSelectionParams = {
    row: number;
    col: number;
    isCurrentCellActive: boolean;
    isBlockedCell: boolean;
    restoreFocusKey: string;
    inputRefs: RefObject<{ [key: string]: HTMLInputElement | null }>;
    crosswordData: CrosswordData;
    setCrosswordData: SetCrosswordData;
    grid: string[];
    currentDirection: Direction;
    activeCell: CellPosition | null;
    activeWord: Annotation | null;
    userInput: string[][];
    solvedWordKeys: string[];
    getWordsAtCell: (row: number, col: number) => Annotation[];
    getWordAtCell: (row: number, col: number, direction: Direction) => Annotation | null;
    getNextCell: (row: number, col: number, direction: Direction) => CellPosition | null;
    getPrevCell: (row: number, col: number, direction: Direction) => CellPosition | null;
    isBlocked: (row: number, col: number) => boolean;
    isCellProtected: (row: number, col: number) => boolean;
    isCellSelectable: (row: number, col: number) => boolean;
    clearPowerUpMarksAtCell: (prevData: CrosswordData, row: number, col: number) => ClearedPowerUpMarks;
    resetAutoCheckCacheAtCell: (row: number, col: number) => void;
    scheduleAutoCheckForWord: (annotation: Annotation, nextUserInput: string[][]) => void;
    bumpActiveWordHighlightWave: () => void;
};

const useCellSelection = ({
    row,
    col,
    isCurrentCellActive,
    isBlockedCell,
    restoreFocusKey,
    inputRefs,
    crosswordData,
    setCrosswordData,
    grid,
    currentDirection,
    activeCell,
    activeWord,
    userInput,
    solvedWordKeys,
    getWordsAtCell,
    getWordAtCell,
    getNextCell,
    getPrevCell,
    isBlocked,
    isCellProtected,
    isCellSelectable,
    clearPowerUpMarksAtCell,
    resetAutoCheckCacheAtCell,
    scheduleAutoCheckForWord,
    bumpActiveWordHighlightWave,
}: UseCellSelectionParams) => {
    const skipNextFocusSelectionRef = useRef<string | null>(null);
    const { isAuthenticated } = useUser();
    const solvedWordKeySet = useMemo(() => new Set(solvedWordKeys), [solvedWordKeys]);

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

    const inputRegistry = inputRefs.current;

    const focusCell = useCallback((
        nextRow: number,
        nextCol: number,
        options: { skipSelectionOnFocus?: boolean } = {},
    ) => {
        const key = `${nextRow}-${nextCol}`;
        const input = inputRegistry[key];
        if (!input) {
            return;
        }

        const wasAlreadyFocused = document.activeElement === input;
        if (options.skipSelectionOnFocus) {
            skipNextFocusSelectionRef.current = key;
        }

        input.focus();
        input.select();

        if (options.skipSelectionOnFocus && wasAlreadyFocused) {
            skipNextFocusSelectionRef.current = null;
        }
    }, [inputRegistry]);

    const shouldSkipFocusSelection = useCallback((nextRow: number, nextCol: number) => {
        const key = `${nextRow}-${nextCol}`;
        if (skipNextFocusSelectionRef.current !== key) {
            return false;
        }

        skipNextFocusSelectionRef.current = null;
        return true;
    }, []);

    const findNearestEditableCell = useCallback((
        nextRow: number,
        nextCol: number,
        direction: Direction,
    ): CellPosition | null => {
        let nextCandidate = getNextCell(nextRow, nextCol, direction);
        while (nextCandidate) {
            if (!isBlocked(nextCandidate.row, nextCandidate.col) && !isCellProtected(nextCandidate.row, nextCandidate.col)) {
                return nextCandidate;
            }
            nextCandidate = getNextCell(nextCandidate.row, nextCandidate.col, direction);
        }

        let prevCandidate = getPrevCell(nextRow, nextCol, direction);
        while (prevCandidate) {
            if (!isBlocked(prevCandidate.row, prevCandidate.col) && !isCellProtected(prevCandidate.row, prevCandidate.col)) {
                return prevCandidate;
            }
            prevCandidate = getPrevCell(prevCandidate.row, prevCandidate.col, direction);
        }

        return null;
    }, [getNextCell, getPrevCell, isBlocked, isCellProtected]);

    const resolveWordSelection = useCallback((
        nextRow: number,
        nextCol: number,
        preferredDirection: Direction,
    ): { direction: Direction; word: Annotation | null } => {
        const preferredWord = getWordAtCell(nextRow, nextCol, preferredDirection);
        if (preferredWord) {
            return {
                direction: preferredDirection,
                word: preferredWord,
            };
        }

        const words = getWordsAtCell(nextRow, nextCol);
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

    const resolveSelectableWordSelection = useCallback((
        nextRow: number,
        nextCol: number,
        preferredDirection: Direction,
        source: SelectionSource,
        isSameActiveCell: boolean,
    ): { direction: Direction; word: Annotation | null } => {
        const wordsAtCell = getWordsAtCell(nextRow, nextCol);
        const acrossWord = wordsAtCell.find((word) => !word.vertical) || null;
        const downWord = wordsAtCell.find((word) => word.vertical) || null;

        if (acrossWord && downWord) {
            const acrossSolved = solvedWordKeySet.has(getWordKey(acrossWord));
            const downSolved = solvedWordKeySet.has(getWordKey(downWord));

            if (acrossSolved !== downSolved) {
                const prioritizedWord = acrossSolved ? downWord : acrossWord;

                return {
                    direction: prioritizedWord.vertical ? Direction.DOWN : Direction.ACROSS,
                    word: prioritizedWord,
                };
            }

            if (source === "click" && isSameActiveCell) {
                const toggledDirection =
                    currentDirection === Direction.ACROSS ? Direction.DOWN : Direction.ACROSS;

                return {
                    direction: toggledDirection,
                    word: toggledDirection === Direction.ACROSS ? acrossWord : downWord,
                };
            }
        }

        return resolveWordSelection(nextRow, nextCol, preferredDirection);
    }, [currentDirection, getWordsAtCell, resolveWordSelection, solvedWordKeySet]);

    const applyActiveSelection = useCallback((
        nextRow: number,
        nextCol: number,
        direction: Direction,
        word: Annotation | null,
    ) => {
        setCrosswordData((prev) => ({
            ...prev,
            game: {
                ...prev.game,
                currentDirection: direction,
                activeCell: { row: nextRow, col: nextCol },
                activeWord: word,
            },
        }));
    }, [setCrosswordData]);

    const selectCell = useCallback((
        nextRow: number,
        nextCol: number,
        source: SelectionSource,
        options: { preferredDirection?: Direction } = {},
    ): SelectionResult | null => {
        const preferredDirection = options.preferredDirection ?? currentDirection;
        const isSameActiveCell = activeCell?.row === nextRow && activeCell?.col === nextCol;
        const canSelectCurrentCell =
            (source === "click" || source === "focus") && isCellSelectable(nextRow, nextCol);

        if (canSelectCurrentCell) {
            const nextSelection = resolveSelectableWordSelection(
                nextRow,
                nextCol,
                preferredDirection,
                source,
                isSameActiveCell,
            );

            if (isCellProtected(nextRow, nextCol)) {
                const editableCell = findNearestEditableCell(nextRow, nextCol, nextSelection.direction);

                if (editableCell) {
                    applyActiveSelection(
                        editableCell.row,
                        editableCell.col,
                        nextSelection.direction,
                        nextSelection.word,
                    );

                    return {
                        row: editableCell.row,
                        col: editableCell.col,
                        direction: nextSelection.direction,
                        word: nextSelection.word,
                        redirected: true,
                    };
                }
            }

            applyActiveSelection(nextRow, nextCol, nextSelection.direction, nextSelection.word);

            return {
                row: nextRow,
                col: nextCol,
                direction: nextSelection.direction,
                word: nextSelection.word,
                redirected: false,
            };
        }

        if (isCellProtected(nextRow, nextCol)) {
            if (source === "click" || source === "focus") {
                return null;
            }

            const editableCell = findNearestEditableCell(nextRow, nextCol, preferredDirection);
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

        const nextSelection = resolveWordSelection(nextRow, nextCol, preferredDirection);

        applyActiveSelection(nextRow, nextCol, nextSelection.direction, nextSelection.word);

        return {
            row: nextRow,
            col: nextCol,
            direction: nextSelection.direction,
            word: nextSelection.word,
            redirected: false,
        };
    }, [
        activeCell,
        applyActiveSelection,
        currentDirection,
        findNearestEditableCell,
        isCellSelectable,
        isCellProtected,
        resolveSelectableWordSelection,
        resolveWordSelection,
    ]);

    const getFirstEditableCellInWord = useCallback((annotation: Annotation): CellPosition | null => {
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
        latestUserInput: string[][],
    ): boolean => {
        if (!sortedAnnotations.length) {
            return false;
        }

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
            const wordKey = getWordKey(annotation);
            return !solvedWordSet.has(wordKey) || !isWordCompleteHelper(latestUserInput, annotation);
        });

        if (!nextIncompleteWord) {
            return false;
        }

        const nextEditableCell = getFirstEditableCellInWord(nextIncompleteWord);
        if (!nextEditableCell) {
            return false;
        }

        const selection = selectCell(nextEditableCell.row, nextEditableCell.col, "keyboard", {
            preferredDirection: nextIncompleteWord.vertical ? Direction.DOWN : Direction.ACROSS,
        });
        if (!selection) {
            return false;
        }

        setTimeout(() => focusCell(selection.row, selection.col, {
            skipSelectionOnFocus: true,
        }), 0);

        return true;
    }, [focusCell, getFirstEditableCellInWord, selectCell, solvedWordKeys, sortedAnnotations]);

    const moveToAdjacentWord = useCallback((direction: "next" | "prev"): boolean => {
        if (!sortedAnnotations.length) {
            return false;
        }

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

        for (let index = 0; index < sortedAnnotations.length; index++) {
            nextIndex = (nextIndex + step + sortedAnnotations.length) % sortedAnnotations.length;
            const nextWord = sortedAnnotations[nextIndex];
            const nextEditableCell = getFirstEditableCellInWord(nextWord);
            if (!nextEditableCell) {
                continue;
            }

            const selection = selectCell(nextEditableCell.row, nextEditableCell.col, "keyboard", {
                preferredDirection: nextWord.vertical ? Direction.DOWN : Direction.ACROSS,
            });
            if (!selection) {
                continue;
            }

            setTimeout(() => focusCell(selection.row, selection.col, {
                skipSelectionOnFocus: true,
            }), 0);
            return true;
        }

        return false;
    }, [activeWord, focusCell, getFirstEditableCellInWord, selectCell, sortedAnnotations]);

    useEffect(() => {
        if (!activeWord || !crosswordData.game.clickFromClues) {
            return;
        }

        focusCell(activeWord.start.y, activeWord.start.x, {
            skipSelectionOnFocus: true,
        });
        setCrosswordData((prev) => ({
            ...prev,
            game: {
                ...prev.game,
                clickFromClues: false,
            },
        }));
    }, [activeWord, crosswordData.game.clickFromClues, focusCell, setCrosswordData]);

    const handleCellClick = useCallback((event: ReactMouseEvent<HTMLInputElement>) => {
        event.preventDefault();
        const priorWordKey = activeWord ? getWordKey(activeWord) : null;
        const selection = selectCell(row, col, "click");
        if (!selection) {
            return;
        }

        trackEvent({
            eventName: "ClickWordOnGrid",
            gameType: GameType.CROSSWORD,
            isGuest: !isAuthenticated,
            mode: crosswordData.gameMode,
        })

        focusCell(selection.row, selection.col, {
            skipSelectionOnFocus: true,
        });



        const finalWordKey = selection.word ? getWordKey(selection.word) : null;
        if (priorWordKey && finalWordKey === priorWordKey) {
            bumpActiveWordHighlightWave();
        }
    }, [activeWord, bumpActiveWordHighlightWave, col, focusCell, row, selectCell, crosswordData.gameMode, isAuthenticated]);

    const handleFocus = useCallback(() => {
        if (shouldSkipFocusSelection(row, col)) {
            return;
        }

        const selection = selectCell(row, col, "focus");
        if (selection?.redirected) {
            setTimeout(() => focusCell(selection.row, selection.col, {
                skipSelectionOnFocus: true,
            }), 0);
        }
    }, [col, focusCell, row, selectCell, shouldSkipFocusSelection]);

    const handleKeyDown = useCallback((event: ReactKeyboardEvent<HTMLInputElement>) => {
       

        if (isBlocked(row, col)) {
            return;
        }

        trackEvent({
            eventName: "KeyDownOnGrid",
            gameType: GameType.CROSSWORD,
            isGuest: !isAuthenticated,
            mode: crosswordData.gameMode,
        })

        const key = event.key;
        const isLetter = /^[a-zA-Z]$/.test(key);
        const isArrowKey = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key);

        if (key === "Tab") {
            event.preventDefault();
            moveToAdjacentWord(event.shiftKey ? "prev" : "next");
            return;
        }

        if (key === "Enter") {
            event.preventDefault();
            return;
        }

        if (isLetter) {
            event.preventDefault();
            if (isCellProtected(row, col)) {
                return;
            }

            const upperKey = key.toUpperCase();
            const currentWord = getWordAtCell(row, col, currentDirection) || activeWord;
            const nextCell = getNextCell(row, col, currentDirection);
            const isLastCellInCurrentWord = currentWord ? nextCell === null : false;
            const nextUserInput = [...userInput];
            if (!nextUserInput[row]) {
                nextUserInput[row] = [];
            }
            nextUserInput[row] = [...nextUserInput[row]];
            nextUserInput[row][col] = upperKey;

            resetAutoCheckCacheAtCell(row, col);

            setCrosswordData((prev) => ({
                ...prev,
                game: {
                    ...prev.game,
                    userInput: nextUserInput,
                    ...clearPowerUpMarksAtCell(prev, row, col),
                    ...(prev.game.manualCheckActive ? { manualCheckActive: false } : {}),
                },
            }));

            if (currentWord) {
                scheduleAutoCheckForWord(currentWord, nextUserInput);
            }

            const shouldMoveWithinWord = Boolean(nextCell && !isBlocked(nextCell.row, nextCell.col));
            const shouldJumpToNextWord = Boolean(
                currentWord &&
                isLastCellInCurrentWord &&
                isWordCompleteHelper(nextUserInput, currentWord),
            );

            if (shouldJumpToNextWord && moveToNextIncompleteWord(currentWord, nextUserInput)) {
                return;
            }

            if (shouldMoveWithinWord && nextCell) {
                const selection = selectCell(nextCell.row, nextCell.col, "keyboard", {
                    preferredDirection: currentDirection,
                });
                if (selection) {
                    setTimeout(() => focusCell(selection.row, selection.col, {
                        skipSelectionOnFocus: true,
                    }), 0);
                }
            }
            return;
        }

        if (key === "Backspace") {
            event.preventDefault();
            if (isCellProtected(row, col)) {
                return;
            }

            const nextUserInput = [...userInput];
            if (!nextUserInput[row]) {
                nextUserInput[row] = [];
            }
            nextUserInput[row] = [...nextUserInput[row]];

            if (nextUserInput[row][col]) {
                nextUserInput[row][col] = "";
                resetAutoCheckCacheAtCell(row, col);
                setCrosswordData((prev) => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        userInput: nextUserInput,
                        ...clearPowerUpMarksAtCell(prev, row, col),
                        ...(prev.game.manualCheckActive ? { manualCheckActive: false } : {}),
                    },
                }));
                return;
            }

            let prevCell = getPrevCell(row, col, currentDirection);
            while (prevCell && (isBlocked(prevCell.row, prevCell.col) || isCellProtected(prevCell.row, prevCell.col))) {
                prevCell = getPrevCell(prevCell.row, prevCell.col, currentDirection);
            }

            if (prevCell && !isBlocked(prevCell.row, prevCell.col)) {
                if (!nextUserInput[prevCell.row]) {
                    nextUserInput[prevCell.row] = [];
                }
                nextUserInput[prevCell.row] = [...nextUserInput[prevCell.row]];
                nextUserInput[prevCell.row][prevCell.col] = "";

                resetAutoCheckCacheAtCell(prevCell.row, prevCell.col);
                setCrosswordData((prev) => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        userInput: nextUserInput,
                        ...clearPowerUpMarksAtCell(prev, prevCell.row, prevCell.col),
                        ...(prev.game.manualCheckActive ? { manualCheckActive: false } : {}),
                    },
                }));

                const selection = selectCell(prevCell.row, prevCell.col, "keyboard", {
                    preferredDirection: currentDirection,
                });
                if (selection) {
                    setTimeout(() => focusCell(selection.row, selection.col, {
                        skipSelectionOnFocus: true,
                    }), 0);
                }
            }
            return;
        }

        if (!isArrowKey) {
            return;
        }

        event.preventDefault();
        let nextRow = row;
        let nextCol = col;

        if (key === "ArrowUp") {
            nextRow = Math.max(0, row - 1);
        } else if (key === "ArrowDown") {
            nextRow = Math.min(grid.length - 1, row + 1);
        } else if (key === "ArrowLeft") {
            nextCol = Math.max(0, col - 1);
        } else if (key === "ArrowRight") {
            nextCol = Math.min(grid[0].length - 1, col + 1);
        }

        if (isBlocked(nextRow, nextCol)) {
            if (key === "ArrowUp" && nextRow > 0) {
                for (let searchRow = nextRow - 1; searchRow >= 0; searchRow--) {
                    if (!isBlocked(searchRow, col)) {
                        nextRow = searchRow;
                        break;
                    }
                }
            } else if (key === "ArrowDown" && nextRow < grid.length - 1) {
                for (let searchRow = nextRow + 1; searchRow < grid.length; searchRow++) {
                    if (!isBlocked(searchRow, col)) {
                        nextRow = searchRow;
                        break;
                    }
                }
            } else if (key === "ArrowLeft" && nextCol > 0) {
                for (let searchCol = nextCol - 1; searchCol >= 0; searchCol--) {
                    if (!isBlocked(row, searchCol)) {
                        nextCol = searchCol;
                        break;
                    }
                }
            } else if (key === "ArrowRight" && nextCol < grid[0].length - 1) {
                for (let searchCol = nextCol + 1; searchCol < grid[0].length; searchCol++) {
                    if (!isBlocked(row, searchCol)) {
                        nextCol = searchCol;
                        break;
                    }
                }
            }
        }

        if (!isBlocked(nextRow, nextCol)) {
            const selection = selectCell(nextRow, nextCol, "keyboard", {
                preferredDirection: currentDirection,
            });
            if (selection) {
                setTimeout(() => focusCell(selection.row, selection.col, {
                    skipSelectionOnFocus: true,
                }), 0);
            }
        }
    }, [
        activeWord,
        clearPowerUpMarksAtCell,
        col,
        currentDirection,
        focusCell,
        getNextCell,
        getPrevCell,
        getWordAtCell,
        grid,
        isBlocked,
        isCellProtected,
        moveToAdjacentWord,
        moveToNextIncompleteWord,
        resetAutoCheckCacheAtCell,
        row,
        scheduleAutoCheckForWord,
        selectCell,
        setCrosswordData,
        userInput,
        crosswordData.gameMode,
        isAuthenticated,
    ]);

    useLayoutEffect(() => {
        if (!isCurrentCellActive || isBlockedCell) {
            return;
        }

        const input = inputRefs.current[`${row}-${col}`];
        if (!input || document.activeElement === input) {
            return;
        }

        focusCell(row, col, {
            skipSelectionOnFocus: true,
        });
    }, [
        col,
        focusCell,
        inputRefs,
        isBlockedCell,
        isCurrentCellActive,
        restoreFocusKey,
        row,
    ]);

    return {
        handleCellClick,
        handleFocus,
        handleKeyDown,
    };
};

export default useCellSelection;
