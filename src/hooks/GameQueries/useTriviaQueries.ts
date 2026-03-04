import type { TriviaQuestionsType } from "@/app/api/_server/logic/trivia/types";
import { triviaDailyAtom, triviaThemedAtom, TriviaQuestion } from "@/store/atoms/triviaAtom";
import { isUnauthorizedORPCError } from "@/lib/orpc/client";
import { useOrpc } from "@/providers/OrpcProvider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useLocale } from "next-intl";
import { useCallback } from "react";
import { useAddErrorToast } from "./useAddErrorToast";

const buildQuestions = (data: TriviaQuestionsType) =>
    data.questions.map((question): TriviaQuestion => {
        const sortedAnswers = [...question.answers].sort((answerA, answerB) =>
            answerA.answer.localeCompare(answerB.answer)
        );

        return {
            ...question,
            answers: sortedAnswers,
            userAnswerId: null,
            userRepeatAnswerId: null,
            status: "idle",
            lockedAt: undefined,
            timeUp: false,
            powerUp: undefined,
        };
    });

export const useTriviaQueries = () => {
    const [themedTriviaData, setThemedTriviaData] = useAtom(triviaThemedAtom);
    const [, setDailyTriviaData] = useAtom(triviaDailyAtom);
    const { queryUtils } = useOrpc();
    const queryClient = useQueryClient();
    const locale = useLocale();
    const addErrorToast = useAddErrorToast();

    const {
        mutateAsync: mutateThemedAsync,
        isPending: themedIsPending,
        error: themedError,
    } = useMutation({
        ...queryUtils.themedTrivia.mutationOptions({ mutationKey: ["fetchThemedTrivia", locale] }),
        mutationKey: ["fetchThemedTrivia", locale],
        onSuccess: (data) => {
            const questions = buildQuestions(data);
            setThemedTriviaData(prev => ({
                ...prev,
                questions,
                finishedGame: undefined,
            }));
            queryClient.invalidateQueries({ queryKey: ["fetchThemedTrivia"] });
        },
        onError: (error) => {
            if (isUnauthorizedORPCError(error)) {
                console.error("Unauthorized request when trying to generate themed trivia.");
            } else {
                console.error(error);
            }
            addErrorToast();
        },
    });

    const {
        mutateAsync: mutateDailyAsync,
        isPending: dailyIsPending,
        error: dailyError,
    } = useMutation({
        ...queryUtils.dailyTrivia.mutationOptions({ mutationKey: ["fetchDailyTrivia", locale] }),
        mutationKey: ["fetchDailyTrivia", locale],
        onSuccess: (data) => {
            const questions = buildQuestions(data);
            setDailyTriviaData(prev => ({
                ...prev,
                questions,
                finishedGame: undefined,
            }));
            queryClient.invalidateQueries({ queryKey: ["fetchDailyTrivia"] });
        },
        onError: (error) => {
            if (isUnauthorizedORPCError(error)) {
                console.error("Unauthorized request when trying to generate daily trivia.");
            } else {
                console.error(error);
            }
            addErrorToast();
        },
    });

    const onGenerateThemedTrivia = useCallback(async () => {
        await mutateThemedAsync({
            topic: themedTriviaData.topic,
            difficulty: themedTriviaData.difficulty,
            locale,
        });
    }, [locale, mutateThemedAsync, themedTriviaData.difficulty, themedTriviaData.topic]);

    const onGenerateDailyTrivia = useCallback(async () => {
        await mutateDailyAsync({ locale });
    }, [locale, mutateDailyAsync]);

    return {
        themed: {
            isLoading: themedIsPending,
            onGenerate: onGenerateThemedTrivia,
            error: themedError,
        },
        daily: {
            isLoading: dailyIsPending,
            onGenerate: onGenerateDailyTrivia,
            error: dailyError,
        },
    };
};
