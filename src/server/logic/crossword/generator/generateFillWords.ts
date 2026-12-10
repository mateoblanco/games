import { generateText } from 'ai';
import { gamesConfig } from '@/config/games';
import {
  ClueEntriesRangeSchema,
  TopicBrief,
} from '@/server/logic/crossword/types';
import {
    MIN_GRID_WORD_LENGTH,
    normalizeEntries,
    normalizeWords,
  type ClueEntry,
  type EntrySource,
} from '@/server/logic/crossword/generator/candidatePool';
import {
    Difficulty, Language } from '@/server/logic/types';
import { createGenerateTextConfig } from '@/server/logic/helpers';
import type { AiUsageTracker } from '@/server/logic/costs';
import { Config } from '../config';
import { DAILY_CROSSWORD_PROMPT } from '../prompts/dailyCrosswordPrompt';
import { DAILY_GENERATION_PROFILE } from '../utils';
import { THEME_WORDS_FILL_PROMPT } from '../prompts/themedCrosswordPrompt';

const toAbortReason = (abortSignal?: AbortSignal): Error | null => {
  if (!abortSignal?.aborted) {
    return null;
  }

  if (abortSignal.reason instanceof Error) {
    return abortSignal.reason;
  }

  return new Error("This operation was aborted");
};



export const getFillAssistEntries = async (params: {
    topic: string;
    difficulty: Difficulty;
    language: Language;
    minCount: number;
    maxCount: number;
    gridSize: number;
    excludedWords: string[];
    brief?: TopicBrief;
    maxFillLength?: number;
    targetCount?: number;
    usageTracker?: AiUsageTracker;
    abortSignal?: AbortSignal;
  }): Promise<{ entries: ClueEntry[] }> => {
    const startedAt = Date.now();
    const fillAssistModel = Config.aiConfig.fillAssistModel ?? Config.aiConfig.model;
    let requestsCount = 0;
    const excludedWords = normalizeWords(params.excludedWords, params.language);
    const maxFillLength = Math.min(params.maxFillLength ?? 6, params.gridSize);
    const targetCount = params.targetCount ?? DAILY_GENERATION_PROFILE.target;
  
    const isMini = params.gridSize === gamesConfig.miniCrossword.generation.gridSize;
    const prompt = [
      `Topic: ${params.topic}`,
      `Difficulty: ${params.difficulty}`,
      `Language: ${params.language}`,
      `Answer Language: ${params.language}`,
      `Minimum Entries: ${params.minCount}`,
      `Soft Maximum Entries: ${params.maxCount}`,
      `Allowed Length Range: ${MIN_GRID_WORD_LENGTH}-${maxFillLength}`,
      isMini
        ? 'MINI 5x5 length mix target: 4-letter entries 40-50%, 5-letter entries 35-45%, 3-letter entries 10-20%. Include 2-5 three-letter crossing words as glue, but keep the grid dominated by 4 and 5-letter entries.'
        : undefined,
      `ExcludedWords: ${JSON.stringify(excludedWords)}`,
    ].filter(Boolean).join('\n');
  
    try {
      const requestFill = async (min: number, max: number, usageTag: string) => {
        const requestStartedAt = Date.now();
        requestsCount += 1;
        try {
          const output =  await generateText(
            createGenerateTextConfig({
              systemPrompt: params.brief
                ? THEME_WORDS_FILL_PROMPT({ minCount: min, maxCount: max, brief: params.brief })
                : DAILY_CROSSWORD_PROMPT({
                  targetCount,
                  minCount: min,
                  maxCount: max,
                  mini5x5:
                    params.gridSize === gamesConfig.miniCrossword.generation.gridSize
                    && maxFillLength <= gamesConfig.miniCrossword.generation.maxWordLength,
                }),
              prompt,
              schema: ClueEntriesRangeSchema(min, max),
              options: {
                model: fillAssistModel,
                temperature: Config.aiConfig.temperature,
                reasoningEffort: Config.aiConfig.fillAssistReasoningEffort,
              },
              abortSignal: params.abortSignal,
            })
          );
          params.usageTracker?.record(usageTag, fillAssistModel, output.usage);
          const normalizedEntries = normalizeEntries(
            output.output.entries.map((entry) => ({ ...entry, source: 'fill' as EntrySource }))
          , params.language).filter(
            (entry) =>
              entry.word.length >= MIN_GRID_WORD_LENGTH &&
              entry.word.length <= maxFillLength &&
              !excludedWords.includes(entry.word)
          );
          console.info({
            event: 'fill_assist_request_timing',
            usageTag,
            model: fillAssistModel,
            min,
            max,
            elapsedMs: Date.now() - requestStartedAt,
            returnedCount: normalizedEntries.length,
          });
          return normalizedEntries;
        } catch (error) {
          const abortReason = toAbortReason(params.abortSignal);
          if (abortReason) {
            throw abortReason;
          }

          console.warn({
            event: 'fill_assist_request_failed',
            min,
            max,
            model: fillAssistModel,
            elapsedMs: Date.now() - requestStartedAt,
            error: error instanceof Error ? error.message : String(error),
          });
          return [] as ClueEntry[];
        }
      };
  
      const getMiniComposition = (entries: ClueEntry[]) => {
        if (entries.length === 0) return { ratio45: 0, ratio4: 0 };
        const len4 = entries.filter((e) => e.word.length === 4).length;
        const len5 = entries.filter((e) => e.word.length === 5).length;
        return {
          ratio45: (len4 + len5) / entries.length,
          ratio4: len4 / entries.length,
        };
      };
      const prioritizeMiniEntries = (entries: ClueEntry[]) => {
        if (!isMini) return entries;
        const preferred4 = entries.filter((e) => e.word.length === 4);
        const preferred5 = entries.filter((e) => e.word.length === 5);
        const fallback3 = entries.filter((e) => e.word.length === 3);
        return [...preferred4, ...preferred5, ...fallback3];
      };

      let normalized = await requestFill(params.minCount, params.maxCount, 'fillAssistEntries');
      normalized = prioritizeMiniEntries(normalizeEntries(normalized, params.language));
  
      if (normalized.length === 0) {
        normalized = await requestFill(1, params.maxCount, 'fillAssistEntriesRelaxed');
        normalized = prioritizeMiniEntries(normalizeEntries(normalized, params.language));
      }
  
      const maxTopUpRounds = isMini ? 1 : 3;
      for (let round = 0; round < maxTopUpRounds; round += 1) {
        const composition = getMiniComposition(normalized);
        const needsCount = normalized.length < params.minCount;
        const needsComposition = isMini && (composition.ratio45 < 0.75 || composition.ratio4 < 0.3);
        if (!needsCount && !needsComposition) break;

        const deficit = params.minCount - normalized.length;
        const baseTopUpMin = isMini ? 14 : 10;
        const topUpMin = Math.max(1, Math.min(Math.max(deficit + 2, baseTopUpMin), 16));
        const topUpMax = Math.max(topUpMin, Math.min(params.maxCount - normalized.length + 12, topUpMin + 10));
        if (topUpMax < 1) break;
  
        const topUp = await requestFill(topUpMin, topUpMax, 'fillAssistEntriesTopUp');
        normalized = prioritizeMiniEntries(normalizeEntries([...normalized, ...topUp], params.language));
      }
  
      if (normalized.length < params.minCount) {
        console.warn({
          event: 'fill_assist_below_minimum',
          requestedMin: params.minCount,
          requestedMax: params.maxCount,
          returnedCount: normalized.length,
        });
      }
  
      const bounded = prioritizeMiniEntries(normalized).slice(0, params.maxCount);
  
      console.info({
        event: 'fill_assist_generation_timing',
        model: fillAssistModel,
        requestsCount,
        elapsedMs: Date.now() - startedAt,
        requestedMin: params.minCount,
        requestedMax: params.maxCount,
        returnedCount: bounded.length,
        topic: params.topic,
        gridSize: params.gridSize,
      });

  
      return { entries: bounded };
    } catch (error) {
      const abortReason = toAbortReason(params.abortSignal);
      if (abortReason) {
        throw abortReason;
      }

      console.error(error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to generate fill assist entries: ${errorMessage}`);
    }
  };
  
