import type { LanguageModel, LanguageModelUsage } from "ai";

type ModelCost = {
  input: number;
  output: number;
};

export type AiUsageEntry = {
  label: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: string | null;
};

export type AiUsageSnapshot = {
  models: string[];
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: string | null;
  entries: AiUsageEntry[];
};

export type AiUsageTracker = {
  record: (
    label: string,
    model: LanguageModel | string,
    usage: LanguageModelUsage,
    elapsedMs?: number,
  ) => AiUsageEntry;
  summary: () => AiUsageSnapshot;
};

// Costs per 1M text tokens (USD), based on the current OpenAI API pricing table.
const MODEL_COSTS: Record<string, ModelCost> = {
  "openai/gpt-4o": { input: 2.5, output: 10 },
  "openai/gpt-4o-mini": { input: 0.15, output: 0.6 },
  "openai/gpt-5.2": { input: 1.75, output: 14 },
  "openai/gpt-5.4": { input: 2.5, output: 15 },
  "openai/gpt-6.2-sol": { input: 2, output: 10 },
  "openai/gpt-6.1-terra": { input: 1, output: 5 },
  "openai/gpt-6-luna": { input: 0.1, output: 0.5 },
};

const ZERO_COST_USD = "0.00000000";

const toModelId = (model: LanguageModel | string): string => String(model);

const formatUsd = (value: number): string => value.toFixed(8);

const computeEntryCost = (model: string, inputTokens: number, outputTokens: number): string | null => {
  const costs = MODEL_COSTS[model];
  if (!costs) {
    return null;
  }

  const total =
    (inputTokens / 1_000_000) * costs.input +
    (outputTokens / 1_000_000) * costs.output;

  return formatUsd(total);
};

export const createEmptyAiUsageSnapshot = (): AiUsageSnapshot => ({
  models: [],
  inputTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
  costUsd: ZERO_COST_USD,
  entries: [],
});

const logEntry = (entry: AiUsageEntry, elapsedMs?: number) => {
  const elapsed = elapsedMs !== undefined ? ` | ${elapsedMs}ms` : "";
  console.log(
    `[${entry.label}] Model: ${entry.model} | Tokens: ${entry.inputTokens} in / ${entry.outputTokens} out | Cost: ${entry.costUsd !== null ? `$${entry.costUsd}` : "unknown model"}${elapsed}`
  );
};

export const createAiUsageTracker = (): AiUsageTracker => {
  const entries: AiUsageEntry[] = [];

  return {
    record: (label, model, usage, elapsedMs) => {
      const modelId = toModelId(model);
      const inputTokens = usage.inputTokens ?? 0;
      const outputTokens = usage.outputTokens ?? 0;
      const entry: AiUsageEntry = {
        label,
        model: modelId,
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        costUsd: computeEntryCost(modelId, inputTokens, outputTokens),
      };

      entries.push(entry);
      logEntry(entry, elapsedMs);

      return entry;
    },
    summary: () => {
      if (entries.length === 0) {
        return createEmptyAiUsageSnapshot();
      }

      const inputTokens = entries.reduce((total, entry) => total + entry.inputTokens, 0);
      const outputTokens = entries.reduce((total, entry) => total + entry.outputTokens, 0);
      const models = Array.from(new Set(entries.map((entry) => entry.model))).sort();
      const hasUnknownCost = entries.some((entry) => entry.costUsd === null);
      const costUsd = hasUnknownCost
        ? null
        : formatUsd(entries.reduce((total, entry) => total + Number(entry.costUsd ?? 0), 0));

      return {
        models,
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        costUsd,
        entries: entries.map((entry) => ({ ...entry })),
      };
    },
  };
};

export const logUsage = (
  label: string,
  model: LanguageModel,
  usage: LanguageModelUsage
) => {
  const tracker = createAiUsageTracker();
  tracker.record(label, model, usage);
};
