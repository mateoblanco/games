import { atom } from "jotai"

export type TriviaAnswer = {
    answer: string,
    isCorrect: boolean,
}

export type TriviaQuestion = {
    question: string,
    answers: TriviaAnswer[],
    userAnswerIndex?: number | null
}

export type TriviaData = {
    questions: TriviaQuestion[],
    gameTime: {
        minutes: number,
        seconds: number,
    },
    finishedGame?: boolean,
    itDailyTrivia: boolean,
}

export const emptyTriviaData: TriviaData = {
    questions: [],
    gameTime: { minutes: 0, seconds: 0 },
    finishedGame: false,
    itDailyTrivia: false,
}

export const mockTriviaData: TriviaData = {
    itDailyTrivia: false,
    gameTime: { minutes: 0, seconds: 0 },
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
        },
    ],
}

export const triviaAtom = atom<TriviaData>(mockTriviaData);
// export const triviaAtom = atom<TriviaData>(emptyTriviaData);
