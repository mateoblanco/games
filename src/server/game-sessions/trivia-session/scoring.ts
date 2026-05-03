import "server-only";

export type TriviaScoreSnapshot = {
  correctAnswers: number;
  totalQuestions: number;
  points: number;
  result: string;
  medal: "star" | "gold" | "silver" | "bronze" | null;
  powerUpsUsed: number;
};

type TriviaScoringQuestion = {
  correctAnswerId: string;
  userAnswerId: string | null;
  userRepeatAnswerId: string | null;
  powerUp: "bomb" | "repeat" | "skip" | null;
};

type TriviaScoringSessionShape = {
  status: "active" | "finished" | "gave_up";
  questions: TriviaScoringQuestion[];
  powerUpsUsedCount: number;
};

const CORRECT_ANSWER_XP = 10;
const POWER_UP_XP_REDUCTION = 5;

const getMedal = (
  points: number,
  maxXpPoints: number,
  powerUpsUsed: number,
  gaveUp: boolean
): TriviaScoreSnapshot["medal"] => {
  if (gaveUp) return null;
  if (points === maxXpPoints && powerUpsUsed === 0) return "star";
  if (points >= maxXpPoints * 0.9) return "gold";
  if (points >= maxXpPoints * 0.7) return "silver";
  return "bronze";
};

export const buildTriviaScoreSnapshot = (session: TriviaScoringSessionShape): TriviaScoreSnapshot => {
  const totalQuestions = session.questions.length;
  const correctAnswers = session.questions.reduce((total, question) => {
    const effectiveAnswerId = question.userRepeatAnswerId ?? question.userAnswerId;
    const answeredCorrectly = effectiveAnswerId === question.correctAnswerId;
    const resolvedWithSkip = effectiveAnswerId === null && question.powerUp === "skip";

    return total + (answeredCorrectly || resolvedWithSkip ? 1 : 0);
  }, 0);

  const powerUpsUsed = Math.max(0, session.powerUpsUsedCount);
  const maxXpPoints = totalQuestions * CORRECT_ANSWER_XP;
  const points = Math.max(0, correctAnswers * CORRECT_ANSWER_XP - powerUpsUsed * POWER_UP_XP_REDUCTION);

  return {
    correctAnswers,
    totalQuestions,
    points,
    result: `${correctAnswers}/${totalQuestions}`,
    medal: getMedal(points, maxXpPoints, powerUpsUsed, session.status === "gave_up"),
    powerUpsUsed,
  };
};
