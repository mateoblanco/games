import {
  type DailyCrosswordResult,
  generateDailyCrosswordInternal,
} from "./generateDailyCrosswordInternal";

export const generateDailyMiniCrossword = async (params: {
  locale: string;
  isMobile: boolean;
}): Promise<DailyCrosswordResult> => {
  return generateDailyCrosswordInternal({
    ...params,
    variant: "mini",
  });
};
