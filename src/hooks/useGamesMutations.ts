import type { TriviaQuestionsType } from "@/types/trivia";
import { ToastType } from "@/components/base/Toast/Toast";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { triviaAtom } from "@/store/atoms/triviaAtom";
import { Annotation } from "@/store/types";
import { Toast as BaseToast } from "@base-ui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useLocale, useTranslations } from "next-intl";

type CrosswordResponse = {
    grid: string[];
    annotations: Annotation[];
};

type TriviaResponse = TriviaQuestionsType

type ThemedCrosswordVariables = {
    topic: string;
    isMobile: boolean;
};

type DailyCrosswordVariables = {
    isMobile: boolean;
};

type ThemedTriviaVariables = {
    topic: string;
};

const fetchThemedCrossword = async (topic: string, locale: string, isMobile: boolean) => {
    const response = await fetch('/api/themed_crossword', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, locale, isMobile }),
    });
    const data: CrosswordResponse = await response.json();
    return data;
}

const fetchDailyCrossword = async (locale: string, isMobile: boolean) => {
    const response = await fetch('/api/daily_crossword', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale, isMobile }),
    });
    const data: CrosswordResponse = await response.json();
    return data;
}

const fetchThemedTrivia = async (topic: string, locale: string) => {
    const response = await fetch('/api/themed_trivia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, locale }),
    });
    const data: TriviaResponse = await response.json();
    return data;
}

const fetchDailyTrivia = async (locale: string) => {
    const response = await fetch('/api/daily_trivia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale }),
    });
    const data: TriviaResponse = await response.json();
    return data;
}

export const useGamesMutations = () => {
    const [gameData, setGameData] = useAtom(gameAtom);
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const queryClient = useQueryClient()
    const locale = useLocale();
    const t = useTranslations('Error');
    const toastManager = BaseToast.useToastManager();

    const addErrorToast = () => {
        toastManager.add({
            title: t('title'),
            description: t('message'),
            type: ToastType.ERROR
        });
    }

    const crosswordThemedMutation = useMutation({
        mutationKey: ['fetchThemedCrossword'],
        mutationFn: ({ topic, isMobile }: ThemedCrosswordVariables) => fetchThemedCrossword(topic, locale, isMobile),
        onMutate: (variables) => {
            setGameData({ ...gameData, topic: variables.topic, activeGame: GameType.CROSSWORD });
        },
        onSuccess: (data) => {
            setCrosswordData({ ...crosswordData, grid: data.grid, annotations: data.annotations });
            setGameData({ ...gameData, activeGame: GameType.CROSSWORD });
            // Invalidate and refetch
            queryClient.invalidateQueries({ queryKey: ['fetchThemedCrossword'] })
        },
        onError: (error) => {
            console.error(error instanceof Error ? error.message : 'Unknown error');
            addErrorToast();
        }
    })

    const crosswordDailyMutation = useMutation({
        mutationKey: ['fetchDailyCrossword'],
        mutationFn: ({ isMobile }: DailyCrosswordVariables) => fetchDailyCrossword(locale, isMobile),
        onMutate: () => {
            setGameData({ ...gameData, topic: "Daily Crossword", activeGame: GameType.CROSSWORD });
        },
        onSuccess: (data) => {
            setCrosswordData({ ...crosswordData, grid: data.grid, annotations: data.annotations });
            setGameData({ ...gameData, activeGame: GameType.CROSSWORD });
            // Invalidate and refetch
            queryClient.invalidateQueries({ queryKey: ['fetchDailyCrossword'] })
        },
        onError: (error) => {
            console.error(error);
            addErrorToast();
        }
    })

    const triviaThemedMutation = useMutation({
        mutationKey: ['fetchThemedTrivia'],
        mutationFn: ({ topic }: ThemedTriviaVariables) => fetchThemedTrivia(topic, locale),
        onMutate: (variables) => {
            setGameData({ ...gameData, topic: variables.topic, activeGame: GameType.TRIVIA });
        },
        onSuccess: (data) => {
            setTriviaData({ ...triviaData, questions: data.questions.map((q)=>{
                return {
                    question: q.question,
                    answers: q.answers.map(a=>{
                        return {
                            answer: a.answer,
                            isCorrect: a.isCorrect,
                        }
                    }),
                    userAnswerIndex: null,
                }
            }) });
            setGameData({ ...gameData, activeGame: GameType.TRIVIA });
            // Invalidate and refetch
            queryClient.invalidateQueries({ queryKey: ['fetchThemedTrivia'] })
        },
        onError: (error) => {
            console.error(error);
            addErrorToast();
        }
    })
    const triviaDailyMutation = useMutation({
        mutationKey: ['fetchDailyTrivia'],
        mutationFn: () => fetchDailyTrivia(locale),
        onMutate: () => {
            setGameData({ ...gameData, topic: "Daily Trivia", activeGame: GameType.TRIVIA });
        },
        onSuccess: (data) => {
            setTriviaData({ ...triviaData, questions: data.questions.map((q)=>{
                return {
                    question: q.question,
                    answers: q.answers.map(a=>{
                        return {
                            answer: a.answer,
                            isCorrect: a.isCorrect,
                        }
                    }),
                    userAnswerIndex: null,
                }
            }) });
            setGameData({ ...gameData, activeGame: GameType.TRIVIA });
            // Invalidate and refetch
            queryClient.invalidateQueries({ queryKey: ['fetchDailyTrivia'] })
        },
        onError: (error) => {
            console.error(error);
            addErrorToast();
        }
    })

    const isLoading = 
    crosswordThemedMutation.isPending 
    || crosswordDailyMutation.isPending 
    || triviaThemedMutation.isPending 
    || triviaDailyMutation.isPending;


    return {
        crossword_themed_mutation: crosswordThemedMutation,
        crossword_daily_mutation: crosswordDailyMutation,
        trivia_themed_mutation: triviaThemedMutation,
        trivia_daily_mutation: triviaDailyMutation,
        isLoading
    }
}
