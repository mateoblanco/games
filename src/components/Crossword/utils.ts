import { CrosswordPowerUp } from "@/store/atoms/common";
import { Annotation } from "@/store/types";

const CORRECT_ANSWER_XP = 5;
const POWER_UP_XP_REDUCTION = 2;


const getMedal = (correctWordsAmount: number, maxXpPoints: number) => {
    if (correctWordsAmount === 0) return null;
    if (correctWordsAmount === maxXpPoints) return 'gold';
    if (correctWordsAmount >= maxXpPoints * 0.75) return 'silver';
    return 'bronze';
}

export const getCrosswordResults = (
    annotations: Annotation[],
    isWordCompleteAndCorrect: (annotation: Annotation) => boolean,
    usedPowerUps?: CrosswordPowerUp[]
) => {

    const correctWordsAmount = annotations.filter((annotation) =>
        isWordCompleteAndCorrect(annotation)
    ).length;


    const maxXpPoints = annotations.length * CORRECT_ANSWER_XP;

    const medal = getMedal(correctWordsAmount, maxXpPoints);

    const xpAmount = correctWordsAmount * CORRECT_ANSWER_XP - (usedPowerUps?.length || 0) * POWER_UP_XP_REDUCTION;
    const result = `${correctWordsAmount}/${annotations.length}`;

    return {
        xpAmount,
        result,
        medal,
    };
}