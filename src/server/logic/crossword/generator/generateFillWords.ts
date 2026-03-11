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
  
    const isMini = params.gridSize === 5;
    const prompt = [
      `Topic: ${params.topic}`,
      `Difficulty: ${params.difficulty}`,
      `Language: ${params.language}`,
      `Answer Language: ${params.language}`,
      `Minimum Entries: ${params.minCount}`,
      `Soft Maximum Entries: ${params.maxCount}`,
      `Allowed Length Range: ${MIN_GRID_WORD_LENGTH}-${maxFillLength}`,
      isMini
        ? 'MINI 5x5 priority: maximize fill with 4-letter and 5-letter entries first; use 3-letter entries only as fallback.'
        : undefined,
      `ExcludedWords: ${JSON.stringify(excludedWords)}`,
    ].filter(Boolean).join('\n');
  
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
                  mini5x5: params.gridSize === 5 && maxFillLength <= 5,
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
      normalized = prioritizeMiniEntries(normalizeEntries(normalized));
  
      if (normalized.length === 0) {
        normalized = await requestFill(1, params.maxCount, 'fillAssistEntriesRelaxed');
        normalized = prioritizeMiniEntries(normalizeEntries(normalized));
      }
  
      const maxTopUpRounds = isMini ? 3 : 3;
      for (let round = 0; round < maxTopUpRounds; round += 1) {
        const composition = getMiniComposition(normalized);
        const needsCount = normalized.length < params.minCount;
        const needsComposition = isMini && (composition.ratio45 < 0.8 || composition.ratio4 < 0.35);
        if (!needsCount && !needsComposition) break;

        const deficit = params.minCount - normalized.length;
        const baseTopUpMin = isMini ? 14 : 10;
        const topUpMin = Math.max(1, Math.min(Math.max(deficit + 2, baseTopUpMin), 16));
        const topUpMax = Math.max(topUpMin, Math.min(params.maxCount - normalized.length + 12, topUpMin + 10));
        if (topUpMax < 1) break;
  
        const topUp = await requestFill(topUpMin, topUpMax, 'fillAssistEntriesTopUp');
        normalized = prioritizeMiniEntries(normalizeEntries([...normalized, ...topUp]));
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
  
  
      return { entries: bounded };
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to generate fill assist entries: ${errorMessage}`);
    }
  };
  
