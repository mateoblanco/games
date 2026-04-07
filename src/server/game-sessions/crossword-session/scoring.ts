import "server-only";

export type CrosswordScoreSnapshot = {
  correctWords: number;
  totalWords: number;
  points: number;
  result: string;
  medal: "star" | "gold" | "silver" | "bronze" | null;
  powerUpsUsed: number;
};

type CrosswordScoringSessionShape = {
  status: "active" | "won" | "gave_up";
  annotations: Array<unknown>;
  solvedWordKeys: string[];
  powerUpsUsedCount?: number;
};

const CORRECT_ANSWER_XP = 5;
const POWER_UP_XP_REDUCTION = 2;

const getMedal = (
  points: number,
  maxXpPoints: number,
  powerUpsUsed: number,
  giveUp: boolean
): CrosswordScoreSnapshot["medal"] => {
  if (giveUp) return null;
  if (points === maxXpPoints && powerUpsUsed === 0) return "star";
  if (points >= maxXpPoints * 0.9) return "gold";
  if (points >= maxXpPoints * 0.7) return "silver";
  return "bronze";
};

export const buildCrosswordScoreSnapshot = (
  session: CrosswordScoringSessionShape
): CrosswordScoreSnapshot => {
  const totalWords = session.annotations.length;
  const correctWords = Math.min(session.solvedWordKeys.length, totalWords);
  const powerUpsUsed = Math.max(0, session.powerUpsUsedCount ?? 0);
  const maxXpPoints = totalWords * CORRECT_ANSWER_XP;
  const points = correctWords * CORRECT_ANSWER_XP - powerUpsUsed * POWER_UP_XP_REDUCTION;
  const medal = getMedal(points, maxXpPoints, powerUpsUsed, session.status === "gave_up");

  return {
    correctWords,
    totalWords,
    points,
    result: `${correctWords}/${totalWords}`,
    medal,
    powerUpsUsed,
  };
};
