import { useSetAtom } from "jotai";
import {
    crosswordDailyAtom,
    crosswordThemedAtom,
    emptyCrosswordDailyData,
    emptyCrosswordThemedData,
} from "./crosswordAtom";
import {
    emptyTriviaDailyData,
    emptyTriviaThemedData,
    triviaDailyAtom,
    triviaThemedAtom,
} from "./triviaAtom";

type TriviaScope = "daily" | "themed";
type CrosswordScope = "crossword-daily" | "crossword-themed";
type ResetScope = TriviaScope | CrosswordScope | "all";

const resetCrosswordDaily = (prev: typeof emptyCrosswordDailyData) => ({
    ...emptyCrosswordDailyData,
    exploreTopics: prev.exploreTopics,
    dailyAlreadyPlayed: prev.dailyAlreadyPlayed,
});

const resetCrosswordThemed = (prev: typeof emptyCrosswordThemedData) => ({
    ...emptyCrosswordThemedData,
    exploreTopics: prev.exploreTopics,
});

const resetTriviaDaily = (prev: typeof emptyTriviaDailyData) => ({
    ...emptyTriviaDailyData,
    exploreTopics: prev.exploreTopics,
    dailyAlreadyPlayed: prev.dailyAlreadyPlayed,
});

const resetTriviaThemed = (prev: typeof emptyTriviaThemedData) => ({
    ...emptyTriviaThemedData,
    exploreTopics: prev.exploreTopics,
});

export const useSetEmptyData = () => {
    const setCrosswordDailyData = useSetAtom(crosswordDailyAtom);
    const setCrosswordThemedData = useSetAtom(crosswordThemedAtom);
    const setTriviaDailyData = useSetAtom(triviaDailyAtom);
    const setTriviaThemedData = useSetAtom(triviaThemedAtom);

    const setEmptyData = (scope: ResetScope = "all") => {
        if (scope === "all") {
            setCrosswordDailyData(resetCrosswordDaily);
            setCrosswordThemedData(resetCrosswordThemed);
            setTriviaDailyData(resetTriviaDaily);
            setTriviaThemedData(resetTriviaThemed);
            return;
        }

        if (scope === "daily") {
            setTriviaDailyData(resetTriviaDaily);
            return;
        }

        if (scope === "themed") {
            setTriviaThemedData(resetTriviaThemed);
            return;
        }

        if (scope === "crossword-daily") {
            setCrosswordDailyData(resetCrosswordDaily);
            return;
        }

        setCrosswordThemedData(resetCrosswordThemed);
    };

    return setEmptyData;
};
