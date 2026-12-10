import { LanguageModel } from "ai";
import { gamesConfig, type GameAiConfig, type ReasoningEffort } from "@/config/games";


type ConfigType = {
    desktopMaxWordLength: number;
    mobileMaxWordLength: number;
    aiConfig: {
        model: LanguageModel;
        fillAssistModel: LanguageModel;
        temperature: number;
        reasoningEffort?: ReasoningEffort;
        fillAssistReasoningEffort?: ReasoningEffort;
    };
}

export const Config: ConfigType = {
    desktopMaxWordLength: gamesConfig.crossword.generation.gridSize.desktop,
    mobileMaxWordLength: gamesConfig.crossword.generation.gridSize.mobile,
    aiConfig: {
        model: gamesConfig.crossword.ai.model as LanguageModel,
        fillAssistModel: gamesConfig.crossword.ai.auxiliaryModels?.fillAssist as LanguageModel,
        temperature: gamesConfig.crossword.ai.temperature,
        reasoningEffort: (gamesConfig.crossword.ai as GameAiConfig).reasoningEffort,
        fillAssistReasoningEffort: gamesConfig.crossword.ai.auxiliaryReasoningEfforts?.fillAssist,
    },
};
