import { Annotation } from "../types";
import { CrosswordGameConfig, CrosswordPowerUp, GameData } from "./common";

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

export const toUtcDateKey = (value: Date): string => {
    const normalized = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
    return normalized.toISOString().slice(0, 10);
};

export const createDailyPlayKey = (locale: string, dateKey: string): string => {
    return `${locale}:${dateKey}`;
};

export type CrosswordData = {
    preparedToken: string | null,
    gameConfig: CrosswordGameConfig,
    dailyAlreadyPlayed: boolean,
    dailyAvailability: "unknown" | "available" | "unavailable",
    dailyGameSelected: boolean,
    selectedDailyDate: string | null,
    dailyPlayedByDateLocale: Record<string, boolean>,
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
