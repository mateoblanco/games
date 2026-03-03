import { atom } from "jotai"
import { Annotation } from "../types"
import { CrosswordPowerUp, CrosswordGameConfig, TimerMode, GameData, GameMode } from "./common"
import { Difficulty } from "@/app/api/_server/logic/types"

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


export type CrosswordData = {
    gameConfig: CrosswordGameConfig,
    finishedGame?: CrosswordFinishedGame | null,
    gameTime: { minutes: number, seconds: number },
    game: {
        grid: string[] | null,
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
        clickFromClues?: boolean,
        cluesViewMode: CluesViewMode,
        manualCheckActive: boolean,
    },
} & GameData

const mockData: CrosswordData = {
    // finishedGame: FinishedGame.WON,
    gameMode: 'themed',
    topic: 'Stranger Things',
    exploreTopics: {
        loaded: false,
        topics: null,
    },
    difficulty: Difficulty.EASY,
    gameConfig: {
        checkMode: 'auto',
        timer: {
            active: true,
            mode: TimerMode.STOPWATCH,
        },
        powerUps: [{
            type: 'letter',
            active: true,
            uses: 3,
        }, {
            type: 'word',
            active: true,
            uses: 3,
        }],
    },
    gameTime: { minutes: 0, seconds: 0 },
    game: {
        powerUpLetterCells: [],
        powerUpWordIndexes: [],
        lockedCellKeys: [],
        manualCheckActive: false,
        cluesViewMode: CluesViewMode.LIST,
        grid: [
            "#########DUSTIN",
            "###UPSIDE##T###",
            "M#M#####G##A#H#",
            "U#I##DEMOGORGON",
            "R#N###L#S##C#P#",
            "RADIO#E##SCOOPS",
            "A#F###V####U#E#",
            "Y#L###E#MIRROR#",
            "#HAWKINS###T###",
            "##Y####H##U####",
            "BYERS#MAX#N##R#",
            "A#R####D##S##U#",
            "R#####JOYCE##M#",
            "BILLY##W##ENZO#",
            "##########N##R#"
        ],
        annotations: [
            {
                "index": 1,
                "vertical": true,
                "word": "MURRAY",
                "start": {
                    "x": 0,
                    "y": 2
                },
                "clue": "Conspiracy theorist in the series"
            },
            {
                "index": 2,
                "vertical": false,
                "word": "RADIO",
                "start": {
                    "x": 0,
                    "y": 5
                },
                "clue": "Means of communication for the group"
            },
            {
                "index": 3,
                "vertical": true,
                "word": "BARB",
                "start": {
                    "x": 0,
                    "y": 10
                },
                "clue": "Friend who mysteriously vanished"
            },
            {
                "index": 4,
                "vertical": false,
                "word": "BYERS",
                "start": {
                    "x": 0,
                    "y": 10
                },
                "clue": "Family dealing with supernatural events"
            },
            {
                "index": 5,
                "vertical": false,
                "word": "BILLY",
                "start": {
                    "x": 0,
                    "y": 13
                },
                "clue": "Max's troubled stepbrother"
            },
            {
                "index": 6,
                "vertical": false,
                "word": "HAWKINS",
                "start": {
                    "x": 1,
                    "y": 8
                },
                "clue": "Town where strange events unfold"
            },
            {
                "index": 7,
                "vertical": true,
                "word": "MINDFLAYER",
                "start": {
                    "x": 2,
                    "y": 2
                },
                "clue": "Shadowy antagonist in Hawkins"
            },
            {
                "index": 8,
                "vertical": false,
                "word": "UPSIDE",
                "start": {
                    "x": 3,
                    "y": 1
                },
                "clue": "Alternate dimension in the show"
            },
            {
                "index": 9,
                "vertical": false,
                "word": "DEMOGORGON",
                "start": {
                    "x": 5,
                    "y": 3
                },
                "clue": "Monster from the Upside Down"
            },
            {
                "index": 10,
                "vertical": true,
                "word": "ELEVEN",
                "start": {
                    "x": 6,
                    "y": 3
                },
                "clue": "Girl with telekinetic powers"
            },
            {
                "index": 11,
                "vertical": false,
                "word": "MAX",
                "start": {
                    "x": 6,
                    "y": 10
                },
                "clue": "Skateboarding newcomer to Hawkins"
            },
            {
                "index": 12,
                "vertical": false,
                "word": "JOYCE",
                "start": {
                    "x": 6,
                    "y": 12
                },
                "clue": "Mother who communicates through lights"
            },
            {
                "index": 13,
                "vertical": true,
                "word": "SHADOW",
                "start": {
                    "x": 7,
                    "y": 8
                },
                "clue": "Dark silhouette"
            },
            {
                "index": 14,
                "vertical": true,
                "word": "EGOS",
                "start": {
                    "x": 8,
                    "y": 1
                },
                "clue": "Eleven's favorite snack"
            },
            {
                "index": 15,
                "vertical": false,
                "word": "MIRROR",
                "start": {
                    "x": 8,
                    "y": 7
                },
                "clue": "Reflective surface"
            },
            {
                "index": 16,
                "vertical": false,
                "word": "DUSTIN",
                "start": {
                    "x": 9,
                    "y": 0
                },
                "clue": "Curly-haired member of the group"
            },
            {
                "index": 17,
                "vertical": false,
                "word": "SCOOPS",
                "start": {
                    "x": 9,
                    "y": 5
                },
                "clue": "Ice cream shop in the mall"
            },
            {
                "index": 18,
                "vertical": true,
                "word": "UNSEEN",
                "start": {
                    "x": 10,
                    "y": 9
                },
                "clue": "Invisible to the eye"
            },
            {
                "index": 19,
                "vertical": false,
                "word": "ENZO",
                "start": {
                    "x": 10,
                    "y": 13
                },
                "clue": "Restaurant where a meeting is arranged"
            },
            {
                "index": 20,
                "vertical": true,
                "word": "STARCOURT",
                "start": {
                    "x": 11,
                    "y": 0
                },
                "clue": "Mall featured in Season 3"
            },
            {
                "index": 21,
                "vertical": true,
                "word": "HOPPER",
                "start": {
                    "x": 13,
                    "y": 2
                },
                "clue": "Chief of Hawkins Police Department"
            },
            {
                "index": 22,
                "vertical": true,
                "word": "RUMOR",
                "start": {
                    "x": 13,
                    "y": 10
                },
                "clue": "Unverified story"
            }
        ],
        puzzleDensity: 0.57,
    }
}

const createEmptyCrosswordData = (gameMode: GameMode): CrosswordData => ({
    topic: '',
    gameMode,
    exploreTopics: {
        loaded: false,
        topics: null,
    },
    difficulty: Difficulty.MEDIUM,
    gameConfig: {
        checkMode: 'auto',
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
    finishedGame: null,
    gameTime: { minutes: 0, seconds: 0 },
    game: {
        cluesViewMode: CluesViewMode.LIST,
        grid: null,
        annotations: [],
        puzzleDensity: 0,
        userInput: [],
        currentDirection: undefined,
        activeCell: undefined,
        activeWord: undefined,
        powerUpLetterCells: [],
        powerUpWordIndexes: [],
        lockedCellKeys: [],
        manualCheckActive: false,
    }
})

export const emptyCrosswordThemedData: CrosswordData = createEmptyCrosswordData('themed');
export const emptyCrosswordDailyData: CrosswordData = createEmptyCrosswordData('daily');
export const emptyCrosswordData: CrosswordData = emptyCrosswordThemedData;

// export const crosswordThemedAtom = atom<CrosswordData>(mockData);
export const crosswordThemedAtom = atom<CrosswordData>(emptyCrosswordThemedData);
export const crosswordDailyAtom = atom<CrosswordData>(emptyCrosswordDailyData);

export const getCrosswordAtomByMode = (mode: GameMode) =>
    mode === 'daily' ? crosswordDailyAtom : crosswordThemedAtom;
