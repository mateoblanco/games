import { type DailyCrosswordResult } from './generateDailyCrosswordInternal';
import { generateDailyClassicCrossword } from './generateDailyClassicCrossword';
import { generateDailyMiniCrossword } from './generateDailyMiniCrossword';

export type DailyCrosswordVariant = 'classic' | 'mini';

export const generateDailyCrossword = async (params: {
  locale: string;
  isMobile: boolean;
  variant?: DailyCrosswordVariant;
}): Promise<DailyCrosswordResult> => {
  const variant = params.variant ?? 'classic';

  if (variant === 'mini') {
    return generateDailyMiniCrossword({
      locale: params.locale,
      isMobile: params.isMobile,
    });
  }

  return generateDailyClassicCrossword({
    locale: params.locale,
    isMobile: params.isMobile,
  });
};
