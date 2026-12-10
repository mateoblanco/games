import { FlexibleSchema, LanguageModel, Output } from "ai";
import type { ReasoningEffort } from "@/config/games";

// Builds providerOptions for OpenAI reasoning models. Returns undefined when no
// effort is configured so the provider default applies.
export const reasoningProviderOptions = (reasoningEffort?: ReasoningEffort) =>
    reasoningEffort ? { openai: { reasoningEffort } } : undefined;

// Helper function to create generateText config

export const createGenerateTextConfig = <T>(params: {
    systemPrompt: string;
    prompt: string;
    schema: FlexibleSchema<T>;
    options: { model: LanguageModel; temperature: number; reasoningEffort?: ReasoningEffort };
    abortSignal?: AbortSignal;
}) => ({
    model: params.options.model,
    system: params.systemPrompt,
    prompt: params.prompt,
    output: Output.object({ schema: params.schema }),
    temperature: params.options.temperature,
    providerOptions: reasoningProviderOptions(params.options.reasoningEffort),
    abortSignal: params.abortSignal,
});
