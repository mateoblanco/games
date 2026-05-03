import { Difficulty } from "@/server/logic/types";
import { atom } from "jotai";
import { CluesViewMode, CrosswordData } from "./commonCrosswordTypes";
import { GameMode, TimerMode } from "./common";


const createEmptyMiniCrosswordData = (gameMode: GameMode): CrosswordData => ({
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
            uses: 2,
        }, {
            type: 'word',
            active: true,
            uses: 1,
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

export const emptyMiniCrosswordDailyData: CrosswordData = createEmptyMiniCrosswordData('daily');
export const emptyMiniCrosswordData: CrosswordData = emptyMiniCrosswordDailyData;

export const miniCrosswordDailyAtom = atom<CrosswordData>(emptyMiniCrosswordDailyData);

export const getMiniCrosswordAtomByMode = (mode: GameMode) =>
    mode === 'daily' ? miniCrosswordDailyAtom : null;
