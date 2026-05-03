import { Difficulty } from "@/server/logic/types";
import { atom } from "jotai";
import { GameMode, TimerMode } from "./common";
import { CluesViewMode, CrosswordData } from "./commonCrosswordTypes";


const createEmptyCrosswordData = (gameMode: GameMode): CrosswordData => ({
    topic: '',
    language: 'en',
    gameMode,
    exploreTopics: {
        loaded: false,
        topics: null,
    },
    difficulty: Difficulty.MEDIUM,
    preparedToken: null,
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
    dailyAvailability: "unknown",
    dailyGameSelected: false,
    selectedDailyDate: null,
    dailyPlayedByDateLocale: {},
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
export const emptyCrosswordPublicData: CrosswordData = createEmptyCrosswordData('public');
export const emptyCrosswordData: CrosswordData = emptyCrosswordThemedData;

export const crosswordThemedAtom = atom<CrosswordData>(emptyCrosswordThemedData);
export const crosswordDailyAtom = atom<CrosswordData>(emptyCrosswordDailyData);
export const crosswordPublicAtom = atom<CrosswordData>(emptyCrosswordPublicData);
