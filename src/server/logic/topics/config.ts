import { LanguageModel } from "ai";
import { gamesConfig, type ReasoningEffort } from "@/config/games";

type ConfigType = {
    aiConfig: {
        model: LanguageModel;
        temperature: number;
        reasoningEffort?: ReasoningEffort;
    };
}

export const Config: ConfigType = {
    aiConfig: {
        model: gamesConfig.topics.ai.model as LanguageModel,
        temperature: gamesConfig.topics.ai.temperature,
        reasoningEffort: gamesConfig.topics.ai.reasoningEffort,
    },
}
