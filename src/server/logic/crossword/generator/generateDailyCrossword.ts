import { type DailyCrosswordResult } from './generateDailyCrosswordInternal';
import { generateDailyClassicCrossword } from './generateDailyClassicCrossword';
import { generateDailyMiniCrossword } from './generateDailyMiniCrossword';
import { Difficulty } from '../../types';
import type { AiUsageTracker } from '../../costs';

export type DailyCrosswordVariant = 'classic' | 'mini';

export const generateDailyCrossword = async (params: {
  locale: string;
  isMobile: boolean;
  difficulty: Difficulty;
  seed: string;
  recentAvoidWords?: string[];
  variant?: DailyCrosswordVariant;
  usageTracker?: AiUsageTracker;
}): Promise<DailyCrosswordResult> => {
  const variant = params.variant ?? 'classic';

  if (variant === 'mini') {
    return generateDailyMiniCrossword({
      locale: params.locale,
      isMobile: params.isMobile,
      difficulty: params.difficulty,
      seed: params.seed,
      recentAvoidWords: params.recentAvoidWords,
      usageTracker: params.usageTracker,
    });
  }

  return generateDailyClassicCrossword({
    locale: params.locale,
    isMobile: params.isMobile,
    difficulty: params.difficulty,
    seed: params.seed,
    recentAvoidWords: params.recentAvoidWords,
    usageTracker: params.usageTracker,
  });
};
