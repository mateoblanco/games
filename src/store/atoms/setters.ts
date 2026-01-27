import { useSetAtom } from "jotai";
import { emptyGameData, gameAtom } from "./gameAtom";
import { crosswordAtom, emptyCrosswordData } from "./crosswordAtom";
import { emptyTriviaData, triviaAtom } from "./triviaAtom";

export const useSetEmptyData = () => {

    const setGameData = useSetAtom(gameAtom);
    const setCrosswordData = useSetAtom(crosswordAtom);
    const setTriviaData = useSetAtom(triviaAtom);

    const setEmptyData = () => {
        setGameData(emptyGameData);
        setCrosswordData(emptyCrosswordData);
        setTriviaData(emptyTriviaData);
    }

    return setEmptyData;
}