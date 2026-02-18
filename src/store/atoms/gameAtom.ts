import { Difficulty } from "@/app/api/_server/logic/types"
import { atom } from "jotai"

export enum GameType {
    CROSSWORD = 'CROSSWORD',
    TRIVIA = 'TRIVIA',
}



export type GameData = {
    topic: string,
    activeGame: GameType | null
    difficulty: Difficulty
}

export const emptyGameData: GameData = {
    topic: '',
    activeGame: null,
    difficulty: Difficulty.MEDIUM,
}

const mockCrosswordGameData: GameData = {
    topic: 'Stranger Things',
    activeGame: GameType.CROSSWORD,
    difficulty: Difficulty.EASY,
}

const mockTriviaGameData: GameData = {
    topic: 'Stranger Things',
    activeGame: GameType.TRIVIA,
    difficulty: Difficulty.MEDIUM,
}


export const gameAtom = atom<GameData>(emptyGameData)
// export const gameAtom = atom<GameData>(mockCrosswordGameData)
// export const gameAtom = atom<GameData>(mockTriviaGameData)
