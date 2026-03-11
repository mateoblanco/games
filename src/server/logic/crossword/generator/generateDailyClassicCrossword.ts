import {
  type DailyCrosswordResult,
  generateDailyCrosswordInternal,
} from "./generateDailyCrosswordInternal";

export const generateDailyClassicCrossword = async (params: {
  locale: string;
  isMobile: boolean;
}): Promise<DailyCrosswordResult> => {
  return generateDailyCrosswordInternal({
    ...params,
    variant: "classic",
  });
};
