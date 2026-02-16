import { Difficulty } from "../types";

const AI_CONFIG = {
    model: "openai/gpt-4o" as const,
    temperature: 0.5,
} as const;

export const Config = {
    defaultDifficulty: Difficulty.MEDIUM,
    aiConfig: AI_CONFIG,
}