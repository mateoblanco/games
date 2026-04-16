import { FlexibleSchema, LanguageModel, Output } from "ai";

// Helper function to create generateText config

export const createGenerateTextConfig = <T>(params: {
    systemPrompt: string;
    prompt: string;
    schema: FlexibleSchema<T>;
    options: { model: LanguageModel; temperature: number };
    abortSignal?: AbortSignal;
}) => ({
    model: params.options.model,
    system: params.systemPrompt,
    prompt: params.prompt,
    output: Output.object({ schema: params.schema }),
    temperature: params.options.temperature,
    abortSignal: params.abortSignal,
});
