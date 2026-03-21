import { LanguageModel } from "ai";

type ConfigType = {
    aiConfig: {
        model: LanguageModel;
        temperature: number;
    };
}

export const Config: ConfigType = {
    aiConfig: {
        // model: "openai/gpt-4o",
        model: "openai/gpt-5.2",
        temperature: 0.5,
    },
}
