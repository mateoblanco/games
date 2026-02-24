import { z } from "zod";
import { TopicCategorySchema } from "../types";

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
  exploreTopics: z.array(ExploreTopicSchema).length(10),
  dailyTopic: ExploreTopicSchema,
});

export type TopicPickerOutput = z.infer<typeof TopicPickerOutputSchema>;