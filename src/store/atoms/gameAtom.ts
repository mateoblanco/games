import { atom } from "jotai"

export enum GameType {
    CROSSWORD = 'CROSSWORD',
}

export type GameData = {
    topic: string,
    isLoading: boolean,
    error: string,
    activeGame: GameType | null
}

const emptyGameData: GameData = {
    topic: '',
    isLoading: false,
    error: '',
    activeGame: null,
}

const mockGameData: GameData = {
    topic: 'Stranger Things',
    isLoading: false,
    error: '',
    activeGame: GameType.CROSSWORD,
}


// export const gameAtom = atom<GameData>(emptyGameData)
export const gameAtom = atom<GameData>(mockGameData)
