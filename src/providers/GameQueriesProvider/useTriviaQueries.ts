import type { TriviaQuestionsType } from "@/app/api/_server/logic/trivia/types";
import { Difficulty } from "@/app/api/_server/logic/types";
import { TriviaQuestion, triviaAtom } from "@/store/atoms/triviaAtom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useAddErrorToast } from "./useAddErrorToast";

type ThemedTriviaVariables = {
    topic: string;
    difficulty: Difficulty;
};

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

export const useTriviaQueries = () => {
    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const queryClient = useQueryClient();
    const locale = useLocale();
    const tPrompt = useTranslations("Prompt");
    const addErrorToast = useAddErrorToast();
    const format = useFormatter();
    const dateTime = new Date();

    const triviaThemedMutation = useMutation({
        mutationKey: ["fetchThemedTrivia"],
        mutationFn: ({ topic, difficulty }: ThemedTriviaVariables) => fetchThemedTrivia(topic, difficulty, locale),
        onMutate: (variables) => {
            setTriviaData(prev => ({ ...prev, topic: variables.topic }));
        },
        onSuccess: (data) => {
            const questions: TriviaQuestion[] = data.questions.map((question) => {
                const sortedAnswers = [...question.answers].sort((answerA, answerB) =>
                    answerA.answer.localeCompare(answerB.answer)
                );
                return {
                    ...question,
                    answers: sortedAnswers,
                    userAnswerId: null,
                    userRepeatAnswerId: null,
                    status: "idle",
                };
            });

            setTriviaData(prev => ({
                ...prev,
                itDailyTrivia: false,
                questions,
            }));
            queryClient.invalidateQueries({ queryKey: ["fetchThemedTrivia"] });
        },
        onError: (error) => {
            console.error(error);
            addErrorToast();
        },
    });

    const triviaDailyMutation = useMutation({
        mutationKey: ["fetchDailyTrivia"],
        mutationFn: () => fetchDailyTrivia(locale),
        onMutate: () => {
            setTriviaData(prev => ({ ...prev, topic: `${tPrompt("daily_trivia")} - ${format.dateTime(dateTime, { year: 'numeric', month: 'short', day: 'numeric' })}` }));
        },
        onSuccess: (data) => {
            const questions: TriviaQuestion[] = data.questions.map((question) => {
                const sortedAnswers = [...question.answers].sort((answerA, answerB) =>
                    answerA.answer.localeCompare(answerB.answer)
                );
                return {
                    ...question,
                    answers: sortedAnswers,
                    userAnswerId: null,
                    userRepeatAnswerId: null,
                    status: "idle",
                };
            });

            setTriviaData(prev => ({
                ...prev,
                itDailyTrivia: true,
                questions,
            }));
            queryClient.invalidateQueries({ queryKey: ["fetchDailyTrivia"] });
        },
        onError: (error) => {
            console.error(error);
            addErrorToast();
        },
    });

    const onGenerateDailyTopicTrivia = async () => {
        if (!triviaData.homeTopics.dailyTopic) {
            return;
        }

        await triviaThemedMutation.mutateAsync({
            topic: triviaData.homeTopics.dailyTopic,
            difficulty: triviaData.difficulty,
        });
    };

    const onGenerateThemedTrivia = async () => {
        await triviaThemedMutation.mutateAsync({
            topic: triviaData.topic,
            difficulty: triviaData.difficulty,
        });
    };

    const onGenerateDailyTrivia = async () => {
        await triviaDailyMutation.mutateAsync();
    };

    return {
        onGenerateThemedTrivia,
        onGenerateDailyTrivia,
        onGenerateDailyTopicTrivia,
        isLoading: triviaThemedMutation.isPending || triviaDailyMutation.isPending,
        error: triviaThemedMutation.error || triviaDailyMutation.error,
    };
};
