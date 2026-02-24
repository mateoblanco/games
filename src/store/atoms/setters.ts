import { useSetAtom } from "jotai";
import { crosswordAtom, emptyCrosswordData } from "./crosswordAtom";
import { emptyTriviaData, triviaAtom } from "./triviaAtom";

export const useSetEmptyData = () => {

    const setCrosswordData = useSetAtom(crosswordAtom);
    const setTriviaData = useSetAtom(triviaAtom);

    const setEmptyData = () => {
        setCrosswordData((prev) => ({
            ...emptyCrosswordData,
            homeTopics: prev.homeTopics,
        }));
        setTriviaData((prev) => ({
            ...emptyTriviaData,
            homeTopics: prev.homeTopics,
        }));
    }

    return setEmptyData;
}
