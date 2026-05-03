import { useSetAtom } from "jotai";
import {
    crosswordDailyAtom,
    crosswordPublicAtom,
    crosswordThemedAtom,
    emptyCrosswordDailyData,
    emptyCrosswordPublicData,
    emptyCrosswordThemedData,
} from "./crosswordAtom";
import {
    emptyMiniCrosswordDailyData,
    miniCrosswordDailyAtom,
} from "./miniCrosswordAtom";
import {
    emptyTriviaDailyData,
    emptyTriviaPublicData,
    emptyTriviaThemedData,
    triviaDailyAtom,
    triviaPublicAtom,
    triviaThemedAtom,
} from "./triviaAtom";

type TriviaScope = "daily" | "themed" | "public";
type CrosswordScope = "crossword-daily" | "crossword-themed" | "crossword-public" | "mini-crossword-daily";
export type ResetScope = TriviaScope | CrosswordScope | "all";

const resetCrosswordDaily = (prev: typeof emptyCrosswordDailyData) => ({
    ...emptyCrosswordDailyData,
    language: prev.language,
    exploreTopics: prev.exploreTopics,
    dailyAlreadyPlayed: prev.dailyAlreadyPlayed,
    dailyAvailability: prev.dailyAvailability,
    selectedDailyDate: prev.selectedDailyDate,
    dailyPlayedByDateLocale: prev.dailyPlayedByDateLocale,
});

const resetCrosswordThemed = (prev: typeof emptyCrosswordThemedData) => ({
    ...emptyCrosswordThemedData,
    language: prev.language,
    exploreTopics: prev.exploreTopics,
});

const resetCrosswordPublic = (prev: typeof emptyCrosswordPublicData) => ({
    ...emptyCrosswordPublicData,
    language: prev.language,
});

const resetMiniCrosswordDaily = (prev: typeof emptyMiniCrosswordDailyData) => ({
    ...emptyMiniCrosswordDailyData,
    language: prev.language,
    exploreTopics: prev.exploreTopics,
    dailyAlreadyPlayed: prev.dailyAlreadyPlayed,
    dailyAvailability: prev.dailyAvailability,
    selectedDailyDate: prev.selectedDailyDate,
    dailyPlayedByDateLocale: prev.dailyPlayedByDateLocale,
});

const resetTriviaDaily = (prev: typeof emptyTriviaDailyData) => ({
    ...emptyTriviaDailyData,
    language: prev.language,
    exploreTopics: prev.exploreTopics,
    dailyAlreadyPlayed: prev.dailyAlreadyPlayed,
    dailyAvailability: prev.dailyAvailability,
    selectedDailyDate: prev.selectedDailyDate,
    dailyPlayedByDateLocale: prev.dailyPlayedByDateLocale,
});

const resetTriviaThemed = (prev: typeof emptyTriviaThemedData) => ({
    ...emptyTriviaThemedData,
    language: prev.language,
    exploreTopics: prev.exploreTopics,
});

const resetTriviaPublic = (prev: typeof emptyTriviaPublicData) => ({
    ...emptyTriviaPublicData,
    language: prev.language,
});

export const useSetEmptyData = () => {
    const setCrosswordDailyData = useSetAtom(crosswordDailyAtom);
    const setCrosswordThemedData = useSetAtom(crosswordThemedAtom);
    const setCrosswordPublicData = useSetAtom(crosswordPublicAtom);
    const setMiniCrosswordDailyData = useSetAtom(miniCrosswordDailyAtom);
    const setTriviaDailyData = useSetAtom(triviaDailyAtom);
    const setTriviaThemedData = useSetAtom(triviaThemedAtom);
    const setTriviaPublicData = useSetAtom(triviaPublicAtom);

    const setEmptyData = (scope: ResetScope = "all") => {
        if (scope === "all") {
            setCrosswordDailyData(resetCrosswordDaily);
            setCrosswordThemedData(resetCrosswordThemed);
            setCrosswordPublicData(resetCrosswordPublic);
            setMiniCrosswordDailyData(resetMiniCrosswordDaily);
            setTriviaDailyData(resetTriviaDaily);
            setTriviaThemedData(resetTriviaThemed);
            setTriviaPublicData(resetTriviaPublic);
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

        if (scope === "public") {
            setTriviaPublicData(resetTriviaPublic);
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

        if (scope === "crossword-public") {
            setCrosswordPublicData(resetCrosswordPublic);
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
