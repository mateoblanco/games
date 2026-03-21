import {
  type DailyCrosswordResult,
  generateDailyCrosswordInternal,
} from "./generateDailyCrosswordInternal";
import { Difficulty } from "@/server/logic/types";

export const generateDailyClassicCrossword = async (params: {
  difficulty: Difficulty;
  locale: string;
  isMobile: boolean;
}): Promise<DailyCrosswordResult> => {
  return generateDailyCrosswordInternal({
    ...params,
    variant: "classic",
  });
};
