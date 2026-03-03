import type { TriviaQuestionsType } from "@/app/api/_server/logic/trivia/types";
import { Difficulty } from "@/app/api/_server/logic/types";
import { triviaDailyAtom, triviaThemedAtom, TriviaQuestion } from "@/store/atoms/triviaAtom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useLocale } from "next-intl";
import { useCallback } from "react";
import { useAddErrorToast } from "./useAddErrorToast";

const fetchThemedTrivia = async (topic: string, difficulty: Difficulty, locale: string) => {
    const response = await fetch("/api/themed_trivia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, difficulty, locale }),
    });
    const data: TriviaQuestionsType = await response.json();
    return data;
};

const fetchDailyTrivia = async (locale: string) => {
    const response = await fetch("/api/daily_trivia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
    });
    const data: TriviaQuestionsType = await response.json();
    return data;
};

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
    const queryClient = useQueryClient();
    const locale = useLocale();
    const addErrorToast = useAddErrorToast();

    const {
        mutateAsync: mutateThemedAsync,
        isPending: themedIsPending,
        error: themedError,
    } = useMutation({
        mutationKey: ["fetchThemedTrivia", locale],
        mutationFn: () => fetchThemedTrivia(themedTriviaData.topic, themedTriviaData.difficulty, locale),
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
            console.error(error);
            addErrorToast();
        },
    });

    const {
        mutateAsync: mutateDailyAsync,
        isPending: dailyIsPending,
        error: dailyError,
    } = useMutation({
        mutationKey: ["fetchDailyTrivia", locale],
        mutationFn: () => fetchDailyTrivia(locale),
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
            console.error(error);
            addErrorToast();
        },
    });

    const onGenerateThemedTrivia = useCallback(async () => {
        await mutateThemedAsync();
    }, [mutateThemedAsync]);

    const onGenerateDailyTrivia = useCallback(async () => {
        await mutateDailyAsync();
    }, [mutateDailyAsync]);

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
