import { z } from "zod";
import { TopicCategorySchema } from "../types";

export const TriviaBriefSchema = z.object({
  category: TopicCategorySchema,

  entityType: z.enum([
    "PERSON",
    "TEAM_CLUB",
    "MOVIE_TV",
    "FRANCHISE",
    "PLACE",
    "CONCEPT",
    "EVENT",
    "WORK",
    "ORGANIZATION",
    "OTHER",
  ]),

  locale: z.object({
    country: z.string().nullable(),
    city: z.string().nullable(),
  }),

  whatItIs: z.string().min(10).max(200),

  keywords: z
    .array(
      z.string().min(2).max(60) // allow proper names, multi-word anchors
    )
    .min(8)
    .max(20),

  doNotUse: z
    .array(
      z.string().min(2).max(60)
    )
    .min(5)
    .max(15),

  disambiguation: z.string().min(0).max(400),
});

export type TriviaBrief = z.infer<typeof TriviaBriefSchema>;

const AnswerSchema = z.object({
    answer: z.string(),
    isCorrect: z.boolean(),
});

const QuestionSchema = z.object({
    question: z.string(),
    answers: z.array(AnswerSchema).length(4),
});

export const TriviaQuestionsSchema = z.object({
    questions: z.array(QuestionSchema).length(12),
});

export type TriviaQuestionsType = z.infer<typeof TriviaQuestionsSchema>;
