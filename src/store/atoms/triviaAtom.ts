import { atom } from "jotai"
import { TriviaGameConfig, TimerMode, TriviaPowerUp } from "./common"


export type TriviaAnswer = {
    answer: string,
    isCorrect: boolean,
}

export type TriviaQuestion = {
    question: string,
    answers: TriviaAnswer[],
    userAnswerIndex?: number | null,
    userRepeatAnswerIndex?: number | null,
    timeUp?: boolean,
    powerUp?: TriviaPowerUp,
}

export type TriviaData = {
    questions: TriviaQuestion[],
    finishedGame?: boolean,
    itDailyTrivia: boolean,
    gameConfig: TriviaGameConfig,
}

export const emptyTriviaData: TriviaData = {
    questions: [],
    finishedGame: false,
    itDailyTrivia: false,
    gameConfig: {
        timer: {
            active: false,
            mode: TimerMode.COUNTDOWN,
            seconds: 10,
        },
        powerUps: [{
            type: 'bomb',
            active: true,
            uses: 2,
        }, {
            type: 'repeat',
            active: true,
            uses: 2,
        }, {
            type: 'skip',
            active: true,
            uses: 1,
        }],
    },

}

export const mockTriviaData: TriviaData = {
    // finishedGame: true,
    gameConfig: {
        timer: {
            active: true,
            mode: TimerMode.COUNTDOWN,
            seconds: 10,
        },
        powerUps: [{
            type: 'bomb',
            active: true,
            uses: 3,
        }, {
            type: 'repeat',
            active: true,
            uses: 3,
        }, {
            type: 'skip',
            active: true,
            uses: 3,
        }],
    },
    itDailyTrivia: false,
    questions: [
        {
            question: "What is the capital of France?",
            answers: [
                { answer: "London", isCorrect: false },
                { answer: "Paris", isCorrect: true },
                { answer: "Berlin", isCorrect: false },
                { answer: "Madrid", isCorrect: false },
            ],
            userAnswerIndex: null,
            // powerUp:"bomb",
        },
        {
            question: "What is the capital of Germany?",
            answers: [
                { answer: "Paris", isCorrect: false },
                { answer: "London", isCorrect: false },
                { answer: "Berlin", isCorrect: true },
                { answer: "Madrid", isCorrect: false },
            ],
            userAnswerIndex: null,

        },
        {
            question: "What is the capital of Italy?",
            answers: [
                { answer: "Rome", isCorrect: true },
                { answer: "Paris", isCorrect: false },
                { answer: "London", isCorrect: false },
                { answer: "Madrid", isCorrect: false },
            ],
            userAnswerIndex: null,
            // powerUp:"repeat",
        },
        {
            question: "What is the capital of Spain?",
            answers: [
                { answer: "Paris", isCorrect: false },
                { answer: "London", isCorrect: false },
                { answer: "Madrid", isCorrect: true },
                { answer: "Rome", isCorrect: false },
            ],
            userAnswerIndex: null,
            // powerUp:"skip",
        },
    ],
}

// export const triviaAtom = atom<TriviaData>(mockTriviaData);
export const triviaAtom = atom<TriviaData>(emptyTriviaData);
