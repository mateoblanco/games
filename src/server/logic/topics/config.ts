import { LanguageModel } from "ai";
import { gamesConfig } from "@/config/games";

type ConfigType = {
    aiConfig: {
        model: LanguageModel;
        temperature: number;
    };
}

export const Config: ConfigType = {
    aiConfig: {
        model: gamesConfig.topics.ai.model as LanguageModel,
        temperature: gamesConfig.topics.ai.temperature,
    },
}
