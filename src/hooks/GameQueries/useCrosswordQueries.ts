import { Annotation } from "@/store/types";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { Difficulty } from "@/app/api/_server/logic/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useLocale } from "next-intl";
import { useDeviceType } from "@/hooks/useDeviceType";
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
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const queryClient = useQueryClient();
    const locale = useLocale();
    const { isMobile } = useDeviceType();
    const addErrorToast = useAddErrorToast();

    const crosswordThemedMutation = useMutation({
        mutationKey: ["fetchThemedCrossword"],
        mutationFn: ({ topic, difficulty }: ThemedCrosswordVariables) =>
            fetchThemedCrossword(topic, difficulty, locale, isMobile),
        onMutate: (variables) => {
            setCrosswordData(prev => ({ ...prev, topic: variables.topic }));
        },
        onSuccess: (data) => {
            setCrosswordData(prev => ({
                ...prev,
                game: {
                    ...prev.game,
                    grid: data.grid,
                    annotations: data.annotations,
                    usedPowerUps: [],
                    lockedCellKeys: [],
                },
            }));
            queryClient.invalidateQueries({ queryKey: ["fetchThemedCrossword"] });
        },
        onError: (error) => {
            console.error(error instanceof Error ? error.message : "Unknown error");
            addErrorToast();
        },
    });

    const crosswordDailyMutation = useMutation({
        mutationKey: ["fetchDailyCrossword"],
        mutationFn: () => fetchDailyCrossword(locale, isMobile),
        onSuccess: (data) => {
            setCrosswordData(prev => ({
                ...prev,
                game: {
                    ...prev.game,
                    grid: data.grid,
                    annotations: data.annotations,
                    usedPowerUps: [],
                    lockedCellKeys: [],
                },
            }));
            queryClient.invalidateQueries({ queryKey: ["fetchDailyCrossword"] });
        },
        onError: (error) => {
            console.error(error);
            addErrorToast();
        },
    });

    const onGenerateThemedCrossword = async () => {
        await crosswordThemedMutation.mutateAsync({
            topic: crosswordData.topic,
            difficulty: crosswordData.difficulty,
        });
    };


    const onGenerateDailyCrossword = async () => {
        await crosswordDailyMutation.mutateAsync();
    };

    return {
        themed:{
            isLoading: crosswordThemedMutation.isPending,
            onGenerate: onGenerateThemedCrossword,
            error: crosswordThemedMutation.error,
        },
        daily:{
            isLoading: crosswordDailyMutation.isPending,
            onGenerate: onGenerateDailyCrossword,
            error: crosswordDailyMutation.error,
        }
    };
};
