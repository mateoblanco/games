import z from "zod";

/**
 * Zod schema: { entries: [{ word, clue }, ...] }
 */
const EntrySchema =  z.object({
    word: z
        .string()
        .regex(/^[A-Z]+$/, "WORD must be A–Z only"),
    clue: z.string().min(3).max(80),
});

export const ClueEntriesSchema = (length: number) => z
    .object({
        entries: z.array(EntrySchema).length(length),
    })



export const WordsSchema = (length: number,) =>
    z.object({
        entries: z.array(z.string()).length(length)
    })

export const FillEntriesSchema = (length: number) => z
    .object({
        entries: z.array(EntrySchema).length(length),
    })

export type ClueEntriesType = z.infer<ReturnType<typeof ClueEntriesSchema>>;
export type WordsType = z.infer<ReturnType<typeof WordsSchema>>;



export enum TopicCategory {
    MOVIES_TV = "Movies & TV",
    POP_CULTURE = "Pop Culture",
    MUSIC = "Music",

    ARTS_AND_DESIGN = "Arts & Design",

    HISTORY = "History",
    PHILOSOPHY = "Philosophy",
    PSYCHOLOGY_AND_SOCIETY = "Psychology & Society",

    SCIENCE = "Science",
    SPACE = "Space",
    TECHNOLOGY_AND_ENGINEERING = "Technology & Engineering",

    NATURE_AND_ANIMALS = "Nature & Animals",
    GEOGRAPHY = "Geography",

    SPORTS = "Sports",
    FOOD_AND_DRINK = "Food & Drink"
}

export enum TopicCapacity {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
}

export const TopicCapacitySchema = z.object({
    capacity: z.enum(Object.values(TopicCapacity) as [string, ...string[]]),
  });

export const TopicCategorySchema = z.enum(
    Object.values(TopicCategory) as [string, ...string[]]
  );

  export const TopicClassifierSchema = z.object({
    category: TopicCategorySchema,
  });