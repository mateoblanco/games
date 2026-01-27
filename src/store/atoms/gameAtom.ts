import { atom } from "jotai"

export enum GameType {
    CROSSWORD = 'CROSSWORD',
    TRIVIA = 'TRIVIA',
}

export type GameData = {
    topic: string,
    activeGame: GameType | null
}

export const emptyGameData: GameData = {
    topic: '',
    activeGame: null,
}

const mockCrosswordGameData: GameData = {
    topic: 'Stranger Things',
    activeGame: GameType.CROSSWORD,
}

const mockTriviaGameData: GameData = {
    topic: 'Stranger Things',
    activeGame: GameType.TRIVIA,
}


// export const gameAtom = atom<GameData>(emptyGameData)
export const gameAtom = atom<GameData>(mockCrosswordGameData)
// export const gameAtom = atom<GameData>(mockTriviaGameData)
