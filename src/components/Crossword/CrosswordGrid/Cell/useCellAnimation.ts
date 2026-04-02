import { GameType } from "@/store/atoms/common";
import { Annotation } from "@/store/types";
import { ComponentProps, useMemo } from "react";
import { motion } from "motion/react";
import { type CorrectWordWavePayload } from "../CorrectWordWaveContext";
import { getWordCellKeys, getWordKey } from "./helpers";

const ACTIVE_WORD_STAGGER_STEP_S = 0.028;
const ACTIVE_WORD_HIGHLIGHT_DURATION_S = 0.08;
const ACTIVE_CELL_SCALE = 1.2;
const ACTIVE_WORD_WAVE_SCALE_FROM = 0.8;
const CORRECT_WORD_WAVE_SCALE_FROM = 0.9;
const WAVE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type MotionDivProps = ComponentProps<typeof motion.div>;
type MotionInitial = MotionDivProps["initial"];
type MotionAnimate = Exclude<MotionDivProps["animate"], undefined>;

type UseCellAnimationParams = {
    row: number;
    col: number;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
    activeWord: Annotation | null;
    activeCell: { row: number; col: number } | null;
    activeWordHighlightWave: number;
    correctWordPayload: CorrectWordWavePayload | null;
    inActiveWord: boolean;
    isActive: boolean;
    inCompleteCorrectWord: boolean;
    lockedCell: boolean;
    solvedWithLetterPowerUp: boolean;
    shouldCheck: boolean;
    isPendingValidation: boolean;
    getWordsAtCell: (row: number, col: number) => Annotation[];
};

const useCellAnimation = ({
    row,
    col,
    gameType,
    activeWord,
    activeCell,
    activeWordHighlightWave,
    correctWordPayload,
    inActiveWord,
    isActive,
    inCompleteCorrectWord,
    lockedCell,
    solvedWithLetterPowerUp,
    shouldCheck,
    isPendingValidation,
    getWordsAtCell,
}: UseCellAnimationParams) => {
    const highlightPalette = useMemo(() => {
        const isMini = gameType === GameType.MINI_CROSSWORD;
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
    }, [gameType]);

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
        const cellKey = `${row}-${col}`;
        const myIdx = keys.indexOf(cellKey);
        if (myIdx < 0) {
            return 0;
        }

        if (!activeCell) {
            return myIdx;
        }

        const originKey = `${activeCell.row}-${activeCell.col}`;
        const originIdx = keys.indexOf(originKey);
        if (originIdx < 0) {
            return myIdx;
        }

        return Math.abs(myIdx - originIdx);
    }, [activeCell, activeWord, col, row, shouldStaggerActiveWordHighlight]);

    const participatesInCorrectWordWave = useMemo(() => {
        if (!correctWordPayload?.wordKeys.size) {
            return false;
        }

        return getWordsAtCell(row, col).some((word) =>
            correctWordPayload.wordKeys.has(getWordKey(word)),
        );
    }, [col, correctWordPayload, getWordsAtCell, row]);

    const correctWordHighlightDistance = useMemo(() => {
        if (!participatesInCorrectWordWave || !correctWordPayload) {
            return 0;
        }

        const matchingWords = getWordsAtCell(row, col).filter((word) =>
            correctWordPayload.wordKeys.has(getWordKey(word)),
        );
        if (!matchingWords.length) {
            return 0;
        }

        const origin = correctWordPayload.origin;
        const cellKey = `${row}-${col}`;
        const word =
            (origin
                ? matchingWords.find((candidate) =>
                    getWordCellKeys(candidate).includes(`${origin.row}-${origin.col}`),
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
    }, [col, correctWordPayload, getWordsAtCell, participatesInCorrectWordWave, row]);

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

    const motionInitial = useMemo<MotionInitial>(() => {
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

    const motionAnimate = useMemo<MotionAnimate>(() => {
        if (shouldMotionCorrectWordWave) {
            return {
                backgroundColor: correctHighlightPalette.correctBg,
                borderColor: correctHighlightPalette.correctBorder,
                scale: 1,
                transition: {
                    delay: correctWordHighlightDistance * ACTIVE_WORD_STAGGER_STEP_S,
                    duration: ACTIVE_WORD_HIGHLIGHT_DURATION_S,
                    ease: WAVE_EASE,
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
                    ease: WAVE_EASE,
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

    return {
        motionKey,
        motionInitial,
        motionAnimate,
        shouldStaggerActiveWordHighlight,
        shouldMotionCorrectWordWave,
    };
};

export default useCellAnimation;
