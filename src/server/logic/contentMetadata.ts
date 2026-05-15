import { createHash } from "node:crypto";
import { TopicCategory, TopicCategorySchema, type Difficulty } from "@/server/logic/types";
import type { TriviaQuestionsType } from "@/server/logic/trivia/types";

type CommonContentMetadata = {
  model: string;
  difficulty: Difficulty;
  contentFingerprint: string;
  category: TopicCategory | null;
  generationDurationMs?: number;
};

export type TriviaContentMetadata = CommonContentMetadata & {
  categories: string[];
  questionFingerprints: string[];
  correctAnswers: string[];
};

export type CrosswordContentMetadata = CommonContentMetadata & {
  entryWords: string[];
  gridSize: number;
  puzzleDensity: number | null;
  lengthDistribution: Record<string, number>;
};

const normalizeText = (value: string): string =>
  value
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

const hashValue = (value: string): string =>
  createHash("sha256").update(value).digest("hex");

const createContentFingerprint = (parts: string[]): string =>
  hashValue(parts.slice().sort().join("\n"));

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;

const readStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
};

const readCategory = (value: unknown): TopicCategory | null => {
  const parsedCategory = TopicCategorySchema.safeParse(value);
  return parsedCategory.success ? parsedCategory.data as TopicCategory : null;
};

const readNumber = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const stableDisplayStrings = (values: string[]): string[] => {
  const byNormalized = new Map<string, string>();

  values.forEach((value) => {
    const normalized = normalizeText(value);
    if (!normalized || byNormalized.has(normalized)) return;
    byNormalized.set(normalized, value.trim().replace(/\s+/g, " "));
  });

  return Array.from(byNormalized.values()).sort((a, b) => a.localeCompare(b));
};

export const buildTriviaContentMetadata = (params: {
  model: string;
  difficulty: Difficulty;
  category?: TopicCategory | null;
  questions: TriviaQuestionsType["questions"];
  generationDurationMs?: number;
}): TriviaContentMetadata => {
  const categories = Array.from(new Set(params.questions.map((question) => question.category))).sort();
  const correctAnswers = stableDisplayStrings(
    params.questions.map((question) => question.answers.find((answer) => answer.isCorrect)?.answer ?? "")
  );

  const questionFingerprints = params.questions
    .map((question) => {
      const correctAnswer = question.answers.find((answer) => answer.isCorrect)?.answer ?? "";

      return hashValue(
        [
          normalizeText(question.category),
          normalizeText(question.question),
          normalizeText(correctAnswer),
        ].join("\n")
      );
    })
    .sort();

  return {
    model: params.model,
    difficulty: params.difficulty,
    contentFingerprint: createContentFingerprint(questionFingerprints),
    category: params.category ?? null,
    ...(typeof params.generationDurationMs === "number"
      ? { generationDurationMs: params.generationDurationMs }
      : {}),
    categories,
    questionFingerprints,
    correctAnswers,
  };
};

export const buildCrosswordContentMetadata = (params: {
  model: string;
  difficulty: Difficulty;
  category?: TopicCategory | null;
  grid: string[];
  annotations: Array<{ word: string }>;
  puzzleDensity?: number | null;
  generationDurationMs?: number;
}): CrosswordContentMetadata => {
  const entryWords = Array.from(
    new Set(
      params.annotations
        .map((annotation) => annotation.word.trim().toUpperCase())
        .filter(Boolean)
    )
  ).sort();

  const lengthDistribution = entryWords.reduce<Record<string, number>>((acc, word) => {
    const key = String(word.length);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  return {
    model: params.model,
    difficulty: params.difficulty,
    contentFingerprint: createContentFingerprint(entryWords),
    category: params.category ?? null,
    ...(typeof params.generationDurationMs === "number"
      ? { generationDurationMs: params.generationDurationMs }
      : {}),
    entryWords,
    gridSize: params.grid.length,
    puzzleDensity: params.puzzleDensity ?? null,
    lengthDistribution,
  };
};

export const readTriviaContentMetadata = (value: unknown): Partial<TriviaContentMetadata> => {
  const record = asRecord(value);
  if (!record) return {};

  return {
    category: readCategory(record.category),
    generationDurationMs: readNumber(record.generationDurationMs),
    categories: readStringArray(record.categories),
    questionFingerprints: readStringArray(record.questionFingerprints),
    correctAnswers: readStringArray(record.correctAnswers),
  };
};

export const readCrosswordContentMetadata = (value: unknown): Partial<CrosswordContentMetadata> => {
  const record = asRecord(value);
  if (!record) return {};

  const gridSize = typeof record.gridSize === "number" ? record.gridSize : undefined;
  const puzzleDensity = typeof record.puzzleDensity === "number" ? record.puzzleDensity : null;
  const entryWords = readStringArray(record.entryWords);
  const rawLengthDistribution = asRecord(record.lengthDistribution);
  const lengthDistribution = rawLengthDistribution
    ? (Object.fromEntries(
        Object.entries(rawLengthDistribution).filter(([, count]) => typeof count === "number")
      ) as Record<string, number>)
    : undefined;

  return {
    category: readCategory(record.category),
    generationDurationMs: readNumber(record.generationDurationMs),
    entryWords,
    gridSize,
    puzzleDensity,
    lengthDistribution,
  };
};
