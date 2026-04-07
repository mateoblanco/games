import { Difficulty } from "@/server/logic/types";

export type DailyDifficultyGameType = "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";

const resolveWeekdayDifficulty = (dailyDate: Date): Difficulty => {
  switch (dailyDate.getUTCDay()) {
    case 1:
    case 3:
    case 4:
      return Difficulty.MEDIUM;
    case 0:
    case 2:
    case 5:
    case 6:
      return Difficulty.HARD;
    default:
      return Difficulty.MEDIUM;
  }
};

export const resolveDailyDifficulty = (params: {
  gameType: DailyDifficultyGameType;
  dailyDate: Date;
}): Difficulty => {
  switch (params.gameType) {
    case "TRIVIA":
    case "CROSSWORD":
    case "MINI_CROSSWORD":
      return resolveWeekdayDifficulty(params.dailyDate);
  }
};
