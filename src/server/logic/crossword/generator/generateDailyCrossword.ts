import { type DailyCrosswordResult } from './generateDailyCrosswordInternal';
import { generateDailyClassicCrossword } from './generateDailyClassicCrossword';
import { generateDailyMiniCrossword } from './generateDailyMiniCrossword';
import { Difficulty } from '../../types';

export type DailyCrosswordVariant = 'classic' | 'mini';

export const generateDailyCrossword = async (params: {
  locale: string;
  isMobile: boolean;
  difficulty: Difficulty;
  variant?: DailyCrosswordVariant;
}): Promise<DailyCrosswordResult> => {
  const variant = params.variant ?? 'classic';

  if (variant === 'mini') {
    return generateDailyMiniCrossword({
      locale: params.locale,
      isMobile: params.isMobile,
      difficulty: params.difficulty,
    });
  }

  return generateDailyClassicCrossword({
    locale: params.locale,
    isMobile: params.isMobile,
    difficulty: params.difficulty,
  });
};
