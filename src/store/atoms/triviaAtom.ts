import { atom } from "jotai"
import { TriviaGameConfig, TimerMode, TriviaPowerUp, GameData } from "./common"
import { Difficulty } from "@/app/api/_server/logic/types";

export type TriviaQuestionStatus = "idle" | "answered" | "timed_out" | "advancing";

export type TriviaAnswer = {
    id: string,
    answer: string,
    isCorrect: boolean,
}

export type TriviaQuestion = {
    id: string,
    question: string,
    answers: TriviaAnswer[],
    userAnswerId?: string | null,
    userRepeatAnswerId?: string | null,
    status?: TriviaQuestionStatus,
    lockedAt?: number,
    timeUp?: boolean,
    powerUp?: TriviaPowerUp,
}

export enum TriviaFinishedGame {
    GIVE_UP = "Give Up",
    FINISHED = "Finished",
}


export type TriviaData = {
    questions: TriviaQuestion[],
    finishedGame?: TriviaFinishedGame,
    itDailyTrivia: boolean,
    gameConfig: TriviaGameConfig,
} & GameData

export const emptyTriviaData: TriviaData = {
    topic: '',
    homeTopics: {
        loaded: false,
        dailyTopic: null,
        exploreTopics: null,
    },
    difficulty: Difficulty.MEDIUM,
    questions: [],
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
    topic: 'Stranger Things',
    homeTopics: {
        loaded: false,
        dailyTopic: null,
        exploreTopics: null,
    },
    difficulty: Difficulty.MEDIUM,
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
            id: "mock-q-1",
            question: "What is the capital of France?",
            answers: [
                { id: "mock-q-1-a-1", answer: "London", isCorrect: false },
                { id: "mock-q-1-a-2", answer: "Paris", isCorrect: true },
                { id: "mock-q-1-a-3", answer: "Berlin", isCorrect: false },
                { id: "mock-q-1-a-4", answer: "Madrid", isCorrect: false },
            ],
            userAnswerId: null,
            // powerUp:"bomb",
        },
        {
            id: "mock-q-2",
            question: "What is the capital of Germany?",
            answers: [
                { id: "mock-q-2-a-1", answer: "Paris", isCorrect: false },
                { id: "mock-q-2-a-2", answer: "London", isCorrect: false },
                { id: "mock-q-2-a-3", answer: "Berlin", isCorrect: true },
                { id: "mock-q-2-a-4", answer: "Madrid", isCorrect: false },
            ],
            userAnswerId: null,

        },
        {
            id: "mock-q-3",
            question: "What is the capital of Italy?",
            answers: [
                { id: "mock-q-3-a-1", answer: "Rome", isCorrect: true },
                { id: "mock-q-3-a-2", answer: "Paris", isCorrect: false },
                { id: "mock-q-3-a-3", answer: "London", isCorrect: false },
                { id: "mock-q-3-a-4", answer: "Madrid", isCorrect: false },
            ],
            userAnswerId: null,
            // powerUp:"repeat",
        },
        {
            id: "mock-q-4",
            question: "What is the capital of Spain?",
            answers: [
                { id: "mock-q-4-a-1", answer: "Paris", isCorrect: false },
                { id: "mock-q-4-a-2", answer: "London", isCorrect: false },
                { id: "mock-q-4-a-3", answer: "Madrid", isCorrect: true },
                { id: "mock-q-4-a-4", answer: "Rome", isCorrect: false },
            ],
            userAnswerId: null,
            // powerUp:"skip",
        },
    ],
}

export const triviaAtom = atom<TriviaData>(mockTriviaData);
// export const triviaAtom = atom<TriviaData>(emptyTriviaData);
