import z from "zod";

const AnswerSchema = z.object({
    answer: z.string(),
    isCorrect: z.boolean(),
});

const QuestionSchema = z.object({
    question: z.string(),
    answers: z.array(AnswerSchema).length(4),
});

export const TriviaQuestionsSchema = z.object({
    questions: z.array(QuestionSchema).length(10),
});

export type TriviaQuestionsType = z.infer<typeof TriviaQuestionsSchema>;
