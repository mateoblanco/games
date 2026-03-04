import { oc } from "@orpc/contract";
import { z } from "zod";
import { Difficulty } from "@/app/api/_server/logic/types";
import { TopicPickerOutputSchema } from "@/app/api/_server/logic/topics/types";
import { TriviaQuestionsSchema } from "@/app/api/_server/logic/trivia/types";

const localeSchema = z.string().min(2).max(10);

const annotationSchema = z.object({
  index: z.number(),
  vertical: z.boolean(),
  word: z.string(),
  start: z.object({
    x: z.number(),
    y: z.number(),
  }),
  clue: z.string().optional(),
});

const placementStatsSchema = z.object({
  placedCount: z.number(),
  placedThemeCount: z.number(),
  placedFillCount: z.number(),
  themeRatio: z.number(),
  targetReached: z.boolean(),
  phaseReached: z.enum(["core", "density", "micro-fill", "fill-assist"]),
  attempts: z.number(),
  elapsedMs: z.number(),
  deadlineHit: z.boolean(),
});

export const crosswordResponseSchema = z.object({
  grid: z.array(z.string()),
  annotations: z.array(annotationSchema),
  puzzleDensity: z.number().nullable().optional(),
  placementStats: placementStatsSchema.optional(),
});

const unauthorizedErrorSchema = z.object({
  message: z.string(),
});

export const apiContract = {
  dailyTrivia: oc
    .route({
      method: "POST",
      path: "/daily_trivia",
      tags: ["trivia"],
    })
    .input(
      z.object({
        locale: localeSchema,
      })
    )
    .output(TriviaQuestionsSchema)
    .errors({
      UNAUTHORIZED: {
        data: unauthorizedErrorSchema,
      },
    }),
  themedTrivia: oc
    .route({
      method: "POST",
      path: "/themed_trivia",
      tags: ["trivia"],
    })
    .input(
      z.object({
        topic: z.string().min(1),
        difficulty: z.nativeEnum(Difficulty),
        locale: localeSchema,
      })
    )
    .output(TriviaQuestionsSchema)
    .errors({
      UNAUTHORIZED: {
        data: unauthorizedErrorSchema,
      },
    }),
  dailyCrossword: oc
    .route({
      method: "POST",
      path: "/daily_crossword",
      tags: ["crossword"],
    })
    .input(
      z.object({
        locale: localeSchema,
        isMobile: z.boolean(),
      })
    )
    .output(crosswordResponseSchema)
    .errors({
      UNAUTHORIZED: {
        data: unauthorizedErrorSchema,
      },
    }),
  themedCrossword: oc
    .route({
      method: "POST",
      path: "/themed_crossword",
      tags: ["crossword"],
    })
    .input(
      z.object({
        topic: z.string().min(1),
        difficulty: z.nativeEnum(Difficulty),
        locale: localeSchema,
        isMobile: z.boolean(),
      })
    )
    .output(crosswordResponseSchema)
    .errors({
      UNAUTHORIZED: {
        data: unauthorizedErrorSchema,
      },
    }),
  topics: oc
    .route({
      method: "GET",
      path: "/topics",
      tags: ["topics"],
    })
    .input(
      z.object({
        locale: localeSchema,
      })
    )
    .output(TopicPickerOutputSchema),
};
