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
    autoCheck: boolean,
}


export type GameConfig = TriviaGameConfig | CrosswordGameConfig;