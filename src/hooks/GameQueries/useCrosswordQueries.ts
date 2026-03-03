import { Difficulty } from "@/app/api/_server/logic/types";
import { useDeviceType } from "@/hooks/useDeviceType";
import {
    crosswordDailyAtom,
    crosswordThemedAtom,
} from "@/store/atoms/crosswordAtom";
import { Annotation } from "@/store/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useLocale } from "next-intl";
import { useCallback } from "react";
import { useAddErrorToast } from "./useAddErrorToast";

type CrosswordResponse = {
    grid: string[];
    annotations: Annotation[];
};

type ThemedCrosswordVariables = {
    topic: string;
    difficulty: Difficulty;
};

const fetchThemedCrossword = async (topic: string, difficulty: Difficulty, locale: string, isMobile: boolean) => {
    const response = await fetch("/api/themed_crossword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, difficulty, locale, isMobile }),
    });
    const data: CrosswordResponse = await response.json();
    return data;
};

const fetchDailyCrossword = async (locale: string, isMobile: boolean) => {
    const response = await fetch("/api/daily_crossword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, isMobile }),
    });
    const data: CrosswordResponse = await response.json();
    return data;
};

export const useCrosswordQueries = () => {
    const [themedCrosswordData, setThemedCrosswordData] = useAtom(crosswordThemedAtom);
    const [, setDailyCrosswordData] = useAtom(crosswordDailyAtom);
    const queryClient = useQueryClient();
    const locale = useLocale();
    const { isMobile } = useDeviceType();
    const addErrorToast = useAddErrorToast();

    const {
        mutateAsync: mutateThemedAsync,
        isPending: themedIsPending,
        error: themedError,
    } = useMutation({
        mutationKey: ["fetchThemedCrossword", locale, isMobile],
        mutationFn: ({ topic, difficulty }: ThemedCrosswordVariables) =>
            fetchThemedCrossword(topic, difficulty, locale, isMobile),
        onMutate: (variables) => {
            setThemedCrosswordData(prev => ({ ...prev, topic: variables.topic }));
        },
        onSuccess: (data) => {
            setThemedCrosswordData(prev => ({
                ...prev,
                finishedGame: null,
                gameTime: { minutes: 0, seconds: 0 },
                game: {
                    ...prev.game,
                    grid: data.grid,
                    annotations: data.annotations,
                    userInput: [],
                    activeCell: null,
                    activeWord: null,
                    usedPowerUps: [],
                    powerUpLetterCells: [],
                    powerUpWordIndexes: [],
                    lockedCellKeys: [],
                    manualCheckActive: false,
                    clickFromClues: false,
                },
            }));
            queryClient.invalidateQueries({ queryKey: ["fetchThemedCrossword"] });
        },
        onError: (error) => {
            console.error(error instanceof Error ? error.message : "Unknown error");
            addErrorToast();
        },
    });

    const {
        mutateAsync: mutateDailyAsync,
        isPending: dailyIsPending,
        error: dailyError,
    } = useMutation({
        mutationKey: ["fetchDailyCrossword", locale, isMobile],
        mutationFn: () => fetchDailyCrossword(locale, isMobile),
        onSuccess: (data) => {
            setDailyCrosswordData(prev => ({
                ...prev,
                finishedGame: null,
                gameTime: { minutes: 0, seconds: 0 },
                game: {
                    ...prev.game,
                    grid: data.grid,
                    annotations: data.annotations,
                    userInput: [],
                    activeCell: null,
                    activeWord: null,
                    usedPowerUps: [],
                    powerUpLetterCells: [],
                    powerUpWordIndexes: [],
                    lockedCellKeys: [],
                    manualCheckActive: false,
                    clickFromClues: false,
                },
            }));
            queryClient.invalidateQueries({ queryKey: ["fetchDailyCrossword"] });
        },
        onError: (error) => {
            console.error(error);
            addErrorToast();
        },
    });

    const onGenerateThemedCrossword = useCallback(async () => {
        await mutateThemedAsync({
            topic: themedCrosswordData.topic,
            difficulty: themedCrosswordData.difficulty,
        });
    }, [mutateThemedAsync, themedCrosswordData.topic, themedCrosswordData.difficulty]);

    const onGenerateDailyCrossword = useCallback(async () => {
        await mutateDailyAsync();
    }, [mutateDailyAsync]);

    return {
        themed: {
            isLoading: themedIsPending,
            onGenerate: onGenerateThemedCrossword,
            error: themedError,
        },
        daily: {
            isLoading: dailyIsPending,
            onGenerate: onGenerateDailyCrossword,
            error: dailyError,
        }
    };
};
