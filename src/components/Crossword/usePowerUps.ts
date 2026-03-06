import { useCrosswordQueries } from "@/hooks/GameQueries/useCrosswordQueries";
import { useAtomValue } from "jotai";
import { useRef, useState } from "react";
import { useScopedCrosswordAtom, useScopedCrosswordMode } from "./CrosswordModeProvider";

export const usePowerUps = () => {
    const mode = useScopedCrosswordMode();
    const crosswordAtom = useScopedCrosswordAtom();
    const crosswordData = useAtomValue(crosswordAtom);
    const { crosswordActions } = useCrosswordQueries();
    const [isApplyingPowerUp, setIsApplyingPowerUp] = useState(false);
    const isApplyingPowerUpRef = useRef(false);

    const handleLetterPowerUp = async () => {
        const activeCell = crosswordData.game.activeCell;
        const sessionId = crosswordData.game.sessionId;
        if (!activeCell || !sessionId || crosswordData.finishedGame || isApplyingPowerUpRef.current) return;

        isApplyingPowerUpRef.current = true;
        setIsApplyingPowerUp(true);

        try {
            await crosswordActions.applyLetterPowerUp({
                mode,
                sessionId,
                row: activeCell.row,
                col: activeCell.col,
            });
        } finally {
            isApplyingPowerUpRef.current = false;
            setIsApplyingPowerUp(false);
        }
    }

    const handleWordPowerUp = async () => {
        const activeWord = crosswordData.game.activeWord;
        const sessionId = crosswordData.game.sessionId;
        if (!activeWord || !sessionId || crosswordData.finishedGame || isApplyingPowerUpRef.current) return;

        isApplyingPowerUpRef.current = true;
        setIsApplyingPowerUp(true);

        try {
            await crosswordActions.applyWordPowerUp({
                mode,
                sessionId,
                index: activeWord.index,
                vertical: activeWord.vertical,
            });
        } finally {
            isApplyingPowerUpRef.current = false;
            setIsApplyingPowerUp(false);
        }
    }

    return {
        handleLetterPowerUp,
        handleWordPowerUp,
        isApplyingPowerUp,
    }
}
