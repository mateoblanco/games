import { Difficulty } from "@/server/logic/types";
import { atom } from "jotai";
import { Annotation } from "../types";
import { CrosswordGameConfig, CrosswordPowerUp, GameData, GameMode, TimerMode } from "./common";

export enum Direction {
    ACROSS = 'across',
    DOWN = 'down',
}

export enum CrosswordFinishedGame {
    GIVE_UP = "Give Up",
    WON = "Won",
    LOST = "Lost",
}

export enum CluesViewMode {
    LIST = "list",
    MINI = "mini",
}

export type CrosswordScoreSnapshot = {
    correctWords: number;
    totalWords: number;
    points: number;
    result: string;
    medal: "star" | "gold" | "silver" | "bronze" | null;
    powerUpsUsed: number;
}

export type CrosswordBufferedEvent = {
    eventType: "ANSWER_SUBMITTED" | "POWERUP_USED" | "QUESTION_TIMEOUT" | "WORD_CHECKED";
    eventAt: string;
    payload: unknown;
}

export type CrosswordData = {
    gameConfig: CrosswordGameConfig,
    dailyAlreadyPlayed: boolean,
    localEvents: CrosswordBufferedEvent[],
    finishedGame?: CrosswordFinishedGame | null,
    gameTime: { minutes: number, seconds: number },
    game: {
        sessionId: string | null,
        grid: string[] | null,
        solutionGrid: string[] | null,
        annotations: Annotation[],
        puzzleDensity: number | null,
        userInput?: string[][],
        currentDirection?: Direction,
        activeCell?: { row: number, col: number } | null,
        activeWord?: Annotation | null,
        usedPowerUps?: CrosswordPowerUp[],
        powerUpLetterCells: string[],
        powerUpWordIndexes: number[],
        lockedCellKeys: string[],
        solvedWordKeys: string[],
        pendingCellKeys: string[],
        pendingWordKeys: string[],
        scoreSnapshot: CrosswordScoreSnapshot,
        clickFromClues?: boolean,
        cluesViewMode: CluesViewMode,
        manualCheckActive: boolean,
    },
} & GameData

const createEmptyCrosswordData = (gameMode: GameMode): CrosswordData => ({
    topic: '',
    gameMode,
    exploreTopics: {
        loaded: false,
        topics: null,
    },
    difficulty: Difficulty.MEDIUM,
    gameConfig: {
        checkMode: 'manual',
        timer: {
            active: false,
            mode: TimerMode.STOPWATCH,
        },
        powerUps: [{
            type: 'letter',
            active: true,
            uses: 5,
        }, {
            type: 'word',
            active: true,
            uses: 3,
        }],
    },
    dailyAlreadyPlayed: false,
    localEvents: [],
    finishedGame: null,
    gameTime: { minutes: 0, seconds: 0 },
    game: {
        sessionId: null,
        cluesViewMode: CluesViewMode.LIST,
        grid: null,
        solutionGrid: null,
        annotations: [],
        puzzleDensity: 0,
        userInput: [],
        currentDirection: undefined,
        activeCell: undefined,
        activeWord: undefined,
        powerUpLetterCells: [],
        powerUpWordIndexes: [],
        lockedCellKeys: [],
        solvedWordKeys: [],
        pendingCellKeys: [],
        pendingWordKeys: [],
        scoreSnapshot: {
            correctWords: 0,
            totalWords: 0,
            points: 0,
            result: "0/0",
            medal: null,
            powerUpsUsed: 0,
        },
        manualCheckActive: false,
    }
})

export const emptyCrosswordThemedData: CrosswordData = createEmptyCrosswordData('themed');
export const emptyCrosswordDailyData: CrosswordData = createEmptyCrosswordData('daily');
export const emptyCrosswordData: CrosswordData = emptyCrosswordThemedData;

export const crosswordThemedAtom = atom<CrosswordData>(emptyCrosswordThemedData);
export const crosswordDailyAtom = atom<CrosswordData>(emptyCrosswordDailyData);

export const getCrosswordAtomByMode = (mode: GameMode) =>
    mode === 'daily' ? crosswordDailyAtom : crosswordThemedAtom;
