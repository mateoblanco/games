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
    finishedGameTime?: string | null,
    finishedGame?: boolean,
}

export const emptyTriviaData: TriviaData = {
    questions: [],
    finishedGameTime: null,
    finishedGame: false,
}

export const mockTriviaData: TriviaData = {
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

// export const triviaAtom = atom<TriviaData>(mockTriviaData);
export const triviaAtom = atom<TriviaData>(emptyTriviaData);
