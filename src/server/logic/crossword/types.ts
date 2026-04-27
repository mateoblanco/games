import z from "zod";
import { TopicCategorySchema } from "../types";


const WordSchema = z
    .string()
    .regex(/^[A-ZÑñ]+$/, "WORD must be A–Z or Ñ only");

const WordSchemaWithLength = (minLength: number, maxLength: number) =>
    WordSchema.min(minLength).max(maxLength);

const EntrySchema = z.object({
    word: WordSchema,
    clue: z.string().min(3).max(80),
    clueType: z.enum(["STANDARD", "BLANK"]),
});

const EntrySchemaWithWordLength = (minWordLength: number, maxWordLength: number) =>
    z.object({
        word: WordSchemaWithLength(minWordLength, maxWordLength),
        clue: z.string().min(3).max(80),
        clueType: z.enum(["STANDARD", "BLANK"]),
    });

export const ClueEntriesSchema = (length: number) => z
    .object({
        entries: z.array(EntrySchema).length(length),
    })

export const ClueEntriesRangeSchema = (minCount: number, maxCount: number) => z
    .object({
        entries: z.array(EntrySchema).min(minCount).max(maxCount),
    })

export const ClueEntriesRangeSchemaWithWordLength = (
    minCount: number,
    maxCount: number,
    maxWordLength: number,
    minWordLength = 3,
) => z
    .object({
        entries: z.array(EntrySchemaWithWordLength(minWordLength, maxWordLength)).min(minCount).max(maxCount),
    })



export const WordsSchema = (length: number,) =>
    z.object({
        entries: z.array(WordSchema).length(length)
    })

export const WordCandidatesSchema = (minCount: number, maxCount: number) =>
    z.object({
        entries: z.array(WordSchema).min(minCount).max(maxCount)
    })

export const FillEntriesSchema = (length: number) => z
    .object({
        entries: z.array(EntrySchema).length(length),
    })

export type ClueEntriesType = z.infer<ReturnType<typeof ClueEntriesSchema>>;
export type ClueEntriesRangeType = z.infer<ReturnType<typeof ClueEntriesRangeSchema>>;
export type WordsType = z.infer<ReturnType<typeof WordsSchema>>;
export type WordCandidatesType = z.infer<ReturnType<typeof WordCandidatesSchema>>;



export enum TopicCapacity {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
}

export const TopicCapacitySchema = z.object({
    capacity: z.enum(Object.values(TopicCapacity) as [string, ...string[]]),
});


export const TopicClassifierSchema = z.object({
    category: TopicCategorySchema,
});


export const TopicBriefSchema = z.object({
    isValid: z.boolean(),
    normalizedTopic: z.string().nullable(),
    category: TopicCategorySchema,
    entityType: z.string(),
    locale: z.object({
        country: z.string().nullable(),
        city: z.string().nullable(),
    }),
    whatItIs: z.string().min(8).max(140),
    keywords: z
        .array(z.string().regex(/^[A-Z]{3,30}$/))
        .min(12)
        .max(25),
    doNotUse: z
        .array(z.string().regex(/^[A-Z]{2,30}$/))
        .min(8)
        .max(15),
    disambiguation: z.string().min(0).max(220),
});

export type TopicBrief = z.infer<typeof TopicBriefSchema>;
