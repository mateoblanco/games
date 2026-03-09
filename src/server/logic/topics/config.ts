import { LanguageModel } from "ai";

type ConfigType = {
    aiConfig: {
        model: LanguageModel;
        temperature: number;
    };
}

export const Config: ConfigType = {
    aiConfig: {
        model:"openai/gpt-4o-mini",
        temperature: 0.8,
    },
}
