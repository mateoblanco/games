import { LanguageModel } from "ai";
import { gamesConfig, type GameAiConfig, type ReasoningEffort } from "@/config/games";

type ConfigType = {
    aiConfig: {
        model: LanguageModel;
        temperature: number;
        reasoningEffort?: ReasoningEffort;
    };
}

export const Config: ConfigType = {
    aiConfig: {
        model: gamesConfig.trivia.ai.model as LanguageModel,
        temperature: gamesConfig.trivia.ai.temperature,
        reasoningEffort: (gamesConfig.trivia.ai as GameAiConfig).reasoningEffort,
    },
}
