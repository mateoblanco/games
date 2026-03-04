import { useDeviceType } from "@/hooks/useDeviceType";
import { isUnauthorizedORPCError } from "@/lib/orpc/client";
import { useOrpc } from "@/providers/OrpcProvider";
import {
    crosswordDailyAtom,
    crosswordThemedAtom,
} from "@/store/atoms/crosswordAtom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useLocale } from "next-intl";
import { useCallback } from "react";
import { useAddErrorToast } from "./useAddErrorToast";

export const useCrosswordQueries = () => {
    const [themedCrosswordData, setThemedCrosswordData] = useAtom(crosswordThemedAtom);
    const [, setDailyCrosswordData] = useAtom(crosswordDailyAtom);
    const { queryUtils } = useOrpc();
    const queryClient = useQueryClient();
    const locale = useLocale();
    const { isMobile } = useDeviceType();
    const addErrorToast = useAddErrorToast();

    const {
        mutateAsync: mutateThemedAsync,
        isPending: themedIsPending,
        error: themedError,
    } = useMutation({
        ...queryUtils.themedCrossword.mutationOptions({ mutationKey: ["fetchThemedCrossword", locale, isMobile] }),
        mutationKey: ["fetchThemedCrossword", locale, isMobile],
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
            if (isUnauthorizedORPCError(error)) {
                console.error("Unauthorized request when trying to generate themed crossword.");
            } else {
                console.error(error instanceof Error ? error.message : "Unknown error");
            }
            addErrorToast();
        },
    });

    const {
        mutateAsync: mutateDailyAsync,
        isPending: dailyIsPending,
        error: dailyError,
    } = useMutation({
        ...queryUtils.dailyCrossword.mutationOptions({ mutationKey: ["fetchDailyCrossword", locale, isMobile] }),
        mutationKey: ["fetchDailyCrossword", locale, isMobile],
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
            if (isUnauthorizedORPCError(error)) {
                console.error("Unauthorized request when trying to generate daily crossword.");
            } else {
                console.error(error);
            }
            addErrorToast();
        },
    });

    const onGenerateThemedCrossword = useCallback(async () => {
        await mutateThemedAsync({
            topic: themedCrosswordData.topic,
            difficulty: themedCrosswordData.difficulty,
            locale,
            isMobile,
        });
    }, [isMobile, locale, mutateThemedAsync, themedCrosswordData.topic, themedCrosswordData.difficulty]);

    const onGenerateDailyCrossword = useCallback(async () => {
        await mutateDailyAsync({ locale, isMobile });
    }, [isMobile, locale, mutateDailyAsync]);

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
