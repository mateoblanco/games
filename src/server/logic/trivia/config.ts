import { Difficulty } from "../types";
import { LanguageModel } from "ai";

type ConfigType = {
    defaultDifficulty: Difficulty;
    aiConfig: {
        model: LanguageModel;
        temperature: number;
    };
}

export const Config: ConfigType = {
    defaultDifficulty: Difficulty.MEDIUM,
    aiConfig: {
        // model: "openai/gpt-4o",
        model: "openai/gpt-5.2",
        temperature: 0.5,
    },
}