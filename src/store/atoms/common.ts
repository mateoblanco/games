import { Difficulty } from "@/server/logic/types";

export enum TimerMode {
    COUNTDOWN = "countdown",
    STOPWATCH = "stopwatch",
}

export type TimeConfig = ({
    active: boolean,
    mode: TimerMode.COUNTDOWN,
    seconds: number,
} | {
    active: boolean,
    mode: TimerMode.STOPWATCH,
})

export type CrosswordPowerUp = 'letter' | 'word';
export type TriviaPowerUp = 'bomb' | 'repeat' | 'skip';
export type CheckMode = 'auto' | 'manual';

export type PowerUpType = CrosswordPowerUp | TriviaPowerUp;

export type PowerUp = {
    type: PowerUpType,
    active: boolean,
    uses: number,
}


export type TriviaGameConfig = {
    timer: TimeConfig,
    powerUps: PowerUp[],
}


export type CrosswordGameConfig = {
    timer: TimeConfig,
    powerUps: PowerUp[],
    checkMode: CheckMode,
}

export enum GameType {
    CROSSWORD = 'CROSSWORD',
    MINI_CROSSWORD = 'MINI_CROSSWORD',
    TRIVIA = 'TRIVIA',
}



export type GameMode = 'themed' | 'daily' | 'public';

export type GameData = {
    gameMode: GameMode,
    topic: string,
    difficulty: Difficulty,
    language: string,
    exploreTopics: {
        loaded: boolean,
        topics: string[] | null,
    }
}


export type GameConfig = TriviaGameConfig | CrosswordGameConfig;
