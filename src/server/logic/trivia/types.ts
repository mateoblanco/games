import { z } from "zod";
import { gamesConfig } from "@/config/games";
import { TopicCategorySchema } from "../types";

const { answerCount, questionCount } = gamesConfig.trivia.generation;

export const TriviaBriefSchema = z.object({
  isValid: z.boolean(),
  normalizedTopic: z.string().nullable(),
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

const GeneratedAnswerSchema = z.object({
  answer: z.string(),
  isCorrect: z.boolean(),
});

const GeneratedQuestionSchema = z.object({
  category: TopicCategorySchema,
  question: z.string(),
  answers: z.array(GeneratedAnswerSchema).length(answerCount),
});

export const GeneratedTriviaQuestionsSchema = z.object({
  questions: z.array(GeneratedQuestionSchema).length(questionCount),
});

const AnswerSchema = GeneratedAnswerSchema.extend({
  id: z.string(),
});

const QuestionSchema = GeneratedQuestionSchema.extend({
  id: z.string(),
  answers: z.array(AnswerSchema).length(answerCount),
});

export const TriviaQuestionsSchema = z.object({
  questions: z.array(QuestionSchema).length(questionCount),
});

export type GeneratedTriviaQuestionsType = z.infer<typeof GeneratedTriviaQuestionsSchema>;
export type TriviaQuestionsType = z.infer<typeof TriviaQuestionsSchema>;
