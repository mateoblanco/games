import { Difficulty } from "@/server/logic/types";

export type DailyDifficultyGameType = "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";

const resolveWeekdayDifficulty = (dailyDate: Date): Difficulty => {
  switch (dailyDate.getUTCDay()) {
    case 0:
    case 1:
    case 3:
    case 4:
    case 6:
      return Difficulty.EASY;
    case 2:
    case 5:
      return Difficulty.MEDIUM;
    default:
      return Difficulty.EASY;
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
