import { TriviaQuestion } from "@/store/atoms/triviaAtom";

const CORRECT_ANSWER_XP = 10;
const POWER_UP_XP_REDUCTION = 5;

const getMedal = (points: number, maxXpPoints: number, powerUpsUsed: number) => {
    if (points === 0) return null;
    if (points === maxXpPoints && powerUpsUsed === 0) return 'star';
    if (points === maxXpPoints) return 'gold';
    if (points >= maxXpPoints * 0.75) return 'silver';
    return 'bronze';
}

export const getTriviaResults = (questions: TriviaQuestion[]) => {
    const correctAnswersAmount = questions.reduce((total, question) => {
        if (question.userAnswerIndex === undefined || question.userAnswerIndex === null) return total;
        const effectiveIndex = question.userRepeatAnswerIndex ?? question.userAnswerIndex;
        return question.answers[effectiveIndex]?.isCorrect ? total + 1 : total;
    }, 0);

    const amountOfPowerUpsUsed = questions.reduce((total, question) => {
        if (question.powerUp) return total + 1;
        return total;
    }, 0);

    const maxXpPoints = questions.length * CORRECT_ANSWER_XP;
    const points = Math.max(0, correctAnswersAmount * CORRECT_ANSWER_XP - amountOfPowerUpsUsed * POWER_UP_XP_REDUCTION);
    const medal = getMedal(points, maxXpPoints, amountOfPowerUpsUsed);

    const result = `${correctAnswersAmount}/${questions.length}`;

    return {
        xpPoints: points,
        correctAnswersAmount,
        medal,
        result,
    };
}

