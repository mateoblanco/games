import { CrosswordPowerUp } from "@/store/atoms/common";
import { Annotation } from "@/store/types";

const CORRECT_ANSWER_XP = 5;
const POWER_UP_XP_REDUCTION = 2;


const getMedal = (points: number, maxXpPoints: number, powerUpsUsed: number) => {
    if (points === 0) return null;
    if (points === maxXpPoints && powerUpsUsed === 0) return 'star';
    if (points === maxXpPoints) return 'gold';
    if (points >= maxXpPoints * 0.75) return 'silver';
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
    
    const points = correctWordsAmount * CORRECT_ANSWER_XP - (usedPowerUps?.length || 0) * POWER_UP_XP_REDUCTION;
    const medal = getMedal(points, maxXpPoints, usedPowerUps?.length || 0);

    const result = `${correctWordsAmount}/${annotations.length}`;

    return {
        xpPoints: points,
        result,
        medal,
    };
}