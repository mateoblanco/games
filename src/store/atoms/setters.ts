import { useSetAtom } from "jotai";
import {
    crosswordDailyAtom,
    crosswordThemedAtom,
    emptyCrosswordDailyData,
    emptyCrosswordThemedData,
} from "./crosswordAtom";
import {
    emptyMiniCrosswordDailyData,
    miniCrosswordDailyAtom,
} from "./miniCrosswordAtom";
import {
    emptyTriviaDailyData,
    emptyTriviaThemedData,
    triviaDailyAtom,
    triviaThemedAtom,
} from "./triviaAtom";

type TriviaScope = "daily" | "themed";
type CrosswordScope = "crossword-daily" | "crossword-themed" | "mini-crossword-daily";
export type ResetScope = TriviaScope | CrosswordScope | "all";

const resetCrosswordDaily = (prev: typeof emptyCrosswordDailyData) => ({
    ...emptyCrosswordDailyData,
    exploreTopics: prev.exploreTopics,
    dailyAlreadyPlayed: prev.dailyAlreadyPlayed,
    dailyAvailability: prev.dailyAvailability,
    selectedDailyDate: prev.selectedDailyDate,
    dailyPlayedByDateLocale: prev.dailyPlayedByDateLocale,
});

const resetCrosswordThemed = (prev: typeof emptyCrosswordThemedData) => ({
    ...emptyCrosswordThemedData,
    exploreTopics: prev.exploreTopics,
});

const resetMiniCrosswordDaily = (prev: typeof emptyMiniCrosswordDailyData) => ({
    ...emptyMiniCrosswordDailyData,
    exploreTopics: prev.exploreTopics,
    dailyAlreadyPlayed: prev.dailyAlreadyPlayed,
    dailyAvailability: prev.dailyAvailability,
    selectedDailyDate: prev.selectedDailyDate,
    dailyPlayedByDateLocale: prev.dailyPlayedByDateLocale,
});

const resetTriviaDaily = (prev: typeof emptyTriviaDailyData) => ({
    ...emptyTriviaDailyData,
    exploreTopics: prev.exploreTopics,
    dailyAlreadyPlayed: prev.dailyAlreadyPlayed,
    dailyAvailability: prev.dailyAvailability,
    selectedDailyDate: prev.selectedDailyDate,
    dailyPlayedByDateLocale: prev.dailyPlayedByDateLocale,
});

const resetTriviaThemed = (prev: typeof emptyTriviaThemedData) => ({
    ...emptyTriviaThemedData,
    exploreTopics: prev.exploreTopics,
});

export const useSetEmptyData = () => {
    const setCrosswordDailyData = useSetAtom(crosswordDailyAtom);
    const setCrosswordThemedData = useSetAtom(crosswordThemedAtom);
    const setMiniCrosswordDailyData = useSetAtom(miniCrosswordDailyAtom);
    const setTriviaDailyData = useSetAtom(triviaDailyAtom);
    const setTriviaThemedData = useSetAtom(triviaThemedAtom);

    const setEmptyData = (scope: ResetScope = "all") => {
        if (scope === "all") {
            setCrosswordDailyData(resetCrosswordDaily);
            setCrosswordThemedData(resetCrosswordThemed);
            setMiniCrosswordDailyData(resetMiniCrosswordDaily);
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

        if(scope === "crossword-themed") {
            setCrosswordThemedData(resetCrosswordThemed);
            return;
        }

        if (scope === "mini-crossword-daily") {
            setMiniCrosswordDailyData(resetMiniCrosswordDaily);
            return;
        }

        setCrosswordThemedData(resetCrosswordThemed);
    };

    return setEmptyData;
};
