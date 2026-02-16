import { Difficulty } from "../types";

const DESKTOP_MAX_WORD_LENGTH = 15;
const MOBILE_MAX_WORD_LENGTH = 11;

const AI_CONFIG = {
    model: "openai/gpt-4o" as const,
    temperature: 0.5,
} as const;


export const Config = {
    desktopMaxWordLength: DESKTOP_MAX_WORD_LENGTH,
    mobileMaxWordLength: MOBILE_MAX_WORD_LENGTH,
    aiConfig: AI_CONFIG,
    defaultDifficulty: Difficulty.MEDIUM,
}