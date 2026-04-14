import {
  type DailyCrosswordResult,
  generateDailyCrosswordInternal,
} from "./generateDailyCrosswordInternal";
import { Difficulty } from "@/server/logic/types";
import type { AiUsageTracker } from "@/server/logic/costs";

export const generateDailyClassicCrossword = async (params: {
  difficulty: Difficulty;
  locale: string;
  isMobile: boolean;
  seed: string;
  recentAvoidWords?: string[];
  usageTracker?: AiUsageTracker;
}): Promise<DailyCrosswordResult> => {
  return generateDailyCrosswordInternal({
    ...params,
    variant: "classic",
  });
};
