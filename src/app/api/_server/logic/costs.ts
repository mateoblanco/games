import type { LanguageModel, LanguageModelUsage } from "ai";

// Costs per 1M tokens (USD)
const MODEL_COSTS: Record<string, { input: number; output: number }> = {
  "openai/gpt-4o": { input: 2.5, output: 10 },
  "openai/gpt-5.2": { input: 1.75, output: 14 },
};

export const logUsage = (
  label: string,
  model: LanguageModel,
  usage: LanguageModelUsage
) => {
  const inputTokens = usage.inputTokens ?? 0;
  const outputTokens = usage.outputTokens ?? 0;
  const costs = MODEL_COSTS[model as string];
  const cost = costs
    ? (inputTokens / 1_000_000) * costs.input +
      (outputTokens / 1_000_000) * costs.output
    : null;

  console.log(
    `[${label}] Model: ${model} | Tokens: ${inputTokens} in / ${outputTokens} out | Cost: ${cost !== null ? `$${cost.toFixed(4)}` : "unknown model"}`
  );
};
