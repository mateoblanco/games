import { generateText } from 'ai';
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
import { logUsage } from '@/server/logic/costs';
import { Config } from '../config';
import { DAILY_CROSSWORD_PROMPT } from '../prompts/dailyCrosswordPrompt';
import { DAILY_GENERATION_PROFILE } from '../utils';
import { THEME_WORDS_FILL_PROMPT } from '../prompts/themedCrosswordPrompt';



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
  }): Promise<{ entries: ClueEntry[] }> => {
    const excludedWords = normalizeWords(params.excludedWords);
    const maxFillLength = Math.min(params.maxFillLength ?? 6, params.gridSize);
    const targetCount = params.targetCount ?? DAILY_GENERATION_PROFILE.target;
  
    const prompt = [
      `Topic: ${params.topic}`,
      `Difficulty: ${params.difficulty}`,
      `Language: ${params.language}`,
      `Answer Language: ${params.language}`,
      `Minimum Entries: ${params.minCount}`,
      `Soft Maximum Entries: ${params.maxCount}`,
      `Allowed Length Range: ${MIN_GRID_WORD_LENGTH}-${maxFillLength}`,
      `ExcludedWords: ${JSON.stringify(excludedWords)}`,
    ].join('\n');
  
    try {
      const requestFill = async (min: number, max: number, usageTag: string) => {
        try {
          const output =  await generateText(
            createGenerateTextConfig({
              systemPrompt: params.brief
                ? THEME_WORDS_FILL_PROMPT({ minCount: min, maxCount: max, brief: params.brief })
                : DAILY_CROSSWORD_PROMPT({
                  targetCount,
                  minCount: min,
                  maxCount: max,
                }),
              prompt,
              schema: ClueEntriesRangeSchema(min, max),
              options: Config.aiConfig,
            })
          );
          logUsage(usageTag, Config.aiConfig.model, output.usage);
          return normalizeEntries(
            output.output.entries.map((entry) => ({ ...entry, source: 'fill' as EntrySource }))
          ).filter(
            (entry) =>
              entry.word.length >= MIN_GRID_WORD_LENGTH &&
              entry.word.length <= maxFillLength &&
              !excludedWords.includes(entry.word)
          );
        } catch (error) {
          console.warn({
            event: 'fill_assist_request_failed',
            min,
            max,
            error: error instanceof Error ? error.message : String(error),
          });
          return [] as ClueEntry[];
        }
      };
  
      let normalized = await requestFill(params.minCount, params.maxCount, 'fillAssistEntries');
  
      if (normalized.length === 0) {
        normalized = await requestFill(1, params.maxCount, 'fillAssistEntriesRelaxed');
      }
  
      for (let round = 0; round < 3 && normalized.length < params.minCount; round += 1) {
        const deficit = params.minCount - normalized.length;
        const topUpMin = Math.max(1, Math.min(deficit + 2, 10));
        const topUpMax = Math.max(topUpMin, Math.min(params.maxCount - normalized.length, topUpMin + 8));
        if (topUpMax < 1) break;
  
        const topUp = await requestFill(topUpMin, topUpMax, 'fillAssistEntriesTopUp');
        normalized = normalizeEntries([...normalized, ...topUp]);
      }
  
      if (normalized.length < params.minCount) {
        console.warn({
          event: 'fill_assist_below_minimum',
          requestedMin: params.minCount,
          requestedMax: params.maxCount,
          returnedCount: normalized.length,
        });
      }
  
      const bounded = normalized.slice(0, params.maxCount);
  
  
      return { entries: bounded };
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to generate fill assist entries: ${errorMessage}`);
    }
  };
  
