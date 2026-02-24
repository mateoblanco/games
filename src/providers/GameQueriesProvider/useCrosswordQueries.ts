import { Annotation } from "@/store/types";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { Difficulty } from "@/app/api/_server/logic/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useFormatter, useLocale, useTranslations } from "next-intl";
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
    const tPrompt = useTranslations("Prompt");
    const { isMobile } = useDeviceType();
    const addErrorToast = useAddErrorToast();
    const format = useFormatter();
    const dateTime = new Date();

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
                itDailyCrossword: false,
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
        onMutate: () => {
            setCrosswordData(prev => ({ ...prev, topic: `${tPrompt("daily_crossword")} - ${format.dateTime(dateTime, { year: 'numeric', month: 'short', day: 'numeric' })}` }));
        },
        onSuccess: (data) => {
            setCrosswordData(prev => ({
                ...prev,
                itDailyCrossword: true,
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

    const onGenerateDailyCrosswordTopic = async () => {
        if (!crosswordData.homeTopics.dailyTopic) {
            return;
        }

        await crosswordThemedMutation.mutateAsync({
            topic: crosswordData.homeTopics.dailyTopic,
            difficulty: crosswordData.difficulty,
        });
    };

    const onGenerateDailyCrossword = async () => {
        await crosswordDailyMutation.mutateAsync();
    };

    return {
        onGenerateThemedCrossword,
        onGenerateDailyCrossword,
        onGenerateDailyCrosswordTopic,
        isLoading: crosswordThemedMutation.isPending || crosswordDailyMutation.isPending,
        error: crosswordThemedMutation.error || crosswordDailyMutation.error,
    };
};
