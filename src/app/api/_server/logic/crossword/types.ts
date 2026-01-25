import z from "zod";

/**
 * Zod schema: { entries: [{ word, clue }, ...] }
 */
const EntrySchema = z.object({
    word: z
        .string()
        .regex(/^[A-Z]+$/, "WORD must be A–Z only")
        .min(3)
        .max(15),
    clue: z.string().min(3).max(80),
});

export const ClueEntriesSchema = z
    .object({
        entries: z.array(EntrySchema).length(150),
    })

export const FillEntriesSchema = z
    .object({
        entries: z.array(EntrySchema).length(40),
    })

export type ClueEntriesType = z.infer<typeof ClueEntriesSchema>;
