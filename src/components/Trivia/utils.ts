import { TriviaQuestion } from "@/store/atoms/triviaAtom";

const CORRECT_ANSWER_XP = 10;
const POWER_UP_XP_REDUCTION = 5;

const getMedal = (correctAnswersAmount: number, maxXpPoints: number) => {
    if (correctAnswersAmount === 0) return null;
    if (correctAnswersAmount === maxXpPoints) return 'gold';
    if (correctAnswersAmount >= maxXpPoints * 0.75) return 'silver';
    return 'bronze';
}

export const getTriviaResults = (questions: TriviaQuestion[]) => {
    const correctAnswersAmount = questions.reduce((total, question) => {
        if (question.userAnswerIndex === undefined || question.userAnswerIndex === null) return total;
        return question.answers[question.userAnswerIndex]?.isCorrect ? total + 1 : total;
    }, 0);

    const amountOfPowerUpsUsed = questions.reduce((total, question) => {
        if (question.powerUp) return total + 1;
        return total;
    }, 0);

    const maxXpPoints = questions.length * CORRECT_ANSWER_XP;

    const medal = getMedal(correctAnswersAmount, maxXpPoints);

    const result = `${correctAnswersAmount}/${questions.length}`;

    return {
        xpPoints: correctAnswersAmount * CORRECT_ANSWER_XP - amountOfPowerUpsUsed * POWER_UP_XP_REDUCTION,
        correctAnswersAmount,
        medal,
        result,
    };
}

