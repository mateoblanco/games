import { generateText } from "ai";
import { Language, TopicCategory } from "../types";
import { TopicPickerOutput, TopicPickerOutputSchema } from "./types";
import { TOPIC_PICKER_SYSTEM_PROMPT } from "./topicsPrompt";
import { Config } from "./config";
import { createGenerateTextConfig } from "../helpers";
import { logUsage } from "../costs";


const getDailyAndExploreTopics = async (params: {
    language: Language,
}): Promise<TopicPickerOutput> => {

    const prompt = `\nLanguage: ${params.language}. \nAllowedCategories: ${JSON.stringify(Object.values(TopicCategory))}`

    try {
        const topics= await generateText(createGenerateTextConfig({
            systemPrompt: TOPIC_PICKER_SYSTEM_PROMPT,
            prompt: prompt,
            schema: TopicPickerOutputSchema,
            options: Config.aiConfig,
        }))

        logUsage("TopicPicker", Config.aiConfig.model, topics.usage);

        return topics.output;

    } catch (error) {
        console.error(error)
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        throw new Error(`Failed to generate topics: ${errorMessage}`);
    }
};

const getTopics = async (locale: string) => {
    const language = locale === 'es' ? Language.Spanish : Language.English;

    const topics = await getDailyAndExploreTopics({
        language: language,
    });
    return topics;
}

export const TopicsLogic = {
    getTopics,
}