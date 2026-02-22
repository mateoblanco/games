import { createContext, useContext } from 'react';
import type { TriviaQuestionsType } from "@/app/api/_server/logic/trivia/types";
import { Annotation } from "@/store/types";
import { ToastType } from "@/components/base/Toast/Toast";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { triviaAtom } from "@/store/atoms/triviaAtom";

import { Toast as BaseToast } from "@base-ui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useLocale, useTranslations } from "next-intl";
import { useDeviceType } from '@/hooks/useDeviceType';
import { Difficulty } from '@/app/api/_server/logic/types';



type CrosswordResponse = {
    grid: string[];
    annotations: Annotation[];
};

type TriviaResponse = TriviaQuestionsType


type ThemedCrosswordVariables = {
    topic: string;
    difficulty: Difficulty;
};

type ThemedTriviaVariables = {
    topic: string;
    difficulty: Difficulty;
};

type GameQueriesContextType = {
    onGenerateThemedCrossword: () => Promise<void>;
    onGenerateDailyCrossword: () => Promise<void>;
    onGenerateThemedTrivia: () => Promise<void>;
    onGenerateDailyTrivia: () => Promise<void>;
    onGenerateDailyCrosswordTopic: () => Promise<void>;
    onGenerateDailyTopicTrivia: () => Promise<void>;
    isLoading: boolean;
};

const GameQueriesContext = createContext<GameQueriesContextType>({} as GameQueriesContextType);



const fetchThemedCrossword = async (topic: string, difficulty: Difficulty, locale: string, isMobile: boolean) => {
    const response = await fetch('/api/themed_crossword', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, difficulty, locale, isMobile }),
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

const fetchThemedTrivia = async (topic: string, difficulty: Difficulty, locale: string) => {
    const response = await fetch('/api/themed_trivia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, difficulty, locale }),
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

export const GameQueriesProvider = ({ children }: { children: React.ReactNode }) => {

    const [gameData, setGameData] = useAtom(gameAtom);
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const queryClient = useQueryClient()
    const locale = useLocale();
    const t = useTranslations('Error');
    const tPrompt = useTranslations('Prompt');
    const toastManager = BaseToast.useToastManager();
    const { isMobile } = useDeviceType();

    const addErrorToast = () => {
        toastManager.add({
            title: t('title'),
            description: t('message'),
            type: ToastType.ERROR
        });
    }

    const crosswordThemedMutation = useMutation({
        mutationKey: ['fetchThemedCrossword'],
        mutationFn: ({ topic, difficulty }: ThemedCrosswordVariables) => fetchThemedCrossword(topic, difficulty, locale, isMobile),
        onMutate: (variables) => {
            setGameData({ ...gameData, topic: variables.topic, activeGame: GameType.CROSSWORD });
        },
        onSuccess: (data) => {
            setCrosswordData({
                ...crosswordData,
                grid: data.grid,
                annotations: data.annotations,
                itDailyCrossword: false
            });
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
        mutationFn: () => fetchDailyCrossword(locale, isMobile),
        onMutate: () => {
            setGameData({ ...gameData, topic: tPrompt('daily_crossword'), activeGame: GameType.CROSSWORD });
        },
        onSuccess: (data) => {
            setCrosswordData({
                ...crosswordData,
                grid: data.grid,
                annotations: data.annotations,
                itDailyCrossword: true
            });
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
        mutationFn: ({ topic, difficulty }: ThemedTriviaVariables) => fetchThemedTrivia(topic, difficulty, locale),
        onMutate: (variables) => {
            setGameData({ ...gameData, topic: variables.topic, activeGame: GameType.TRIVIA });
        },
        onSuccess: (data) => {

            
            setTriviaData({
                ...triviaData,
                itDailyTrivia: false,
                questions: data.questions.map((q) => {
                    const sortedAnswers = q.answers.sort((answerA, answerB) =>
                        answerA.answer.localeCompare(answerB.answer)
                    );
                    return {
                        question: q.question,
                        answers: sortedAnswers.map(a => {
                            
                            return {
                                answer: a.answer,
                                isCorrect: a.isCorrect,
                            }
                        }),
                        userAnswerIndex: null,
                    }
                })
            });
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
            setGameData({ ...gameData, topic: tPrompt('daily_trivia'), activeGame: GameType.TRIVIA });
        },
        onSuccess: (data) => {
            
            setTriviaData({
                ...triviaData,
                itDailyTrivia: true,
                questions: data.questions.map((q) => {
                    const sortedAnswers = q.answers.sort((answerA, answerB) =>
                        answerA.answer.localeCompare(answerB.answer)
                    );
                    return {
                        question: q.question,
                        answers: sortedAnswers.map(a => {
                            return {
                                answer: a.answer,
                                isCorrect: a.isCorrect,
                            }
                        }),
                        userAnswerIndex: null,
                    }
                })
            });
            setGameData({ ...gameData, activeGame: GameType.TRIVIA });
            // Invalidate and refetch
            queryClient.invalidateQueries({ queryKey: ['fetchDailyTrivia'] })
        },
        onError: (error) => {
            console.error(error);
            addErrorToast();
        }
    })


    const handleGenerateThemedCrossword = async () => {
        await crosswordThemedMutation.mutateAsync({ topic: gameData.topic, difficulty: gameData.difficulty });
    }

    const handleGenerateDailyCrosswordTopic = async () => {
        await crosswordThemedMutation.mutateAsync({ topic: gameData.dailyTopic, difficulty: gameData.difficulty });
    }

    const handleGenerateDailyCrossword = async () => {
        await crosswordDailyMutation.mutateAsync();
    }

    const handleGenerateDailyTopicTrivia = async () => {
        await triviaThemedMutation.mutateAsync({ topic: gameData.dailyTopic, difficulty: gameData.difficulty });
    }

    const handleGenerateThemedTrivia = async () => {
        await triviaThemedMutation.mutateAsync({ topic: gameData.topic, difficulty: gameData.difficulty });
    }

    const handleGenerateDailyTrivia = async () => {
        await triviaDailyMutation.mutateAsync();
    }

    const isLoading =
        crosswordThemedMutation.isPending
        || crosswordDailyMutation.isPending
        || triviaThemedMutation.isPending
        || triviaDailyMutation.isPending;

    return (
        <GameQueriesContext.Provider
            value={{
                onGenerateThemedCrossword: handleGenerateThemedCrossword,
                onGenerateDailyCrossword: handleGenerateDailyCrossword,
                onGenerateThemedTrivia: handleGenerateThemedTrivia,
                onGenerateDailyTrivia: handleGenerateDailyTrivia,
                onGenerateDailyCrosswordTopic: handleGenerateDailyCrosswordTopic,
                onGenerateDailyTopicTrivia: handleGenerateDailyTopicTrivia,
                isLoading: isLoading,
            }}
        >
            {children}
        </GameQueriesContext.Provider>
    );
};

export const useGameQueries = () => useContext(GameQueriesContext); 
