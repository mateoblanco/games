import { Difficulty } from "../types";
import { LanguageModel } from "ai";

const DESKTOP_MAX_WORD_LENGTH = 15;
const MOBILE_MAX_WORD_LENGTH = 11;


type ConfigType = {
    desktopMaxWordLength: number;
    mobileMaxWordLength: number;
    aiConfig: {
        model: LanguageModel;
        temperature: number;
    };
    defaultDifficulty: Difficulty;
}

export const Config: ConfigType = {
    desktopMaxWordLength: DESKTOP_MAX_WORD_LENGTH,
    mobileMaxWordLength: MOBILE_MAX_WORD_LENGTH,
    aiConfig: {
        model:"openai/gpt-5.2",
        temperature: 0.5,
    },
    defaultDifficulty: Difficulty.MEDIUM,
}