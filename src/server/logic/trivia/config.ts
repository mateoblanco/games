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
        model: gamesConfig.trivia.ai.model as LanguageModel,
        temperature: gamesConfig.trivia.ai.temperature,
    },
}
