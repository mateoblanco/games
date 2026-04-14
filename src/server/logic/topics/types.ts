import { z } from "zod";
import { gamesConfig } from "@/config/games";
import { TopicCategorySchema } from "../types";

const { exploreTopicsPerGame } = gamesConfig.topics.generation;

export const TopicSpecificitySchema = z.enum([
  "BROAD",
  "SPECIFIC",
]);

const ShortTopicStringSchema = z
  .string()
  .min(3)
  .max(30)


export const ExploreTopicSchema = z.object({
  topic: ShortTopicStringSchema,
  category: TopicCategorySchema,
  specificity: TopicSpecificitySchema,
});

export const TopicPickerOutputSchema = z.object({
  exploreCrosswordTopics: z.array(ExploreTopicSchema).length(exploreTopicsPerGame),
  exploreTriviaTopics: z.array(ExploreTopicSchema).length(exploreTopicsPerGame),
});

export type TopicPickerOutput = z.infer<typeof TopicPickerOutputSchema>;
