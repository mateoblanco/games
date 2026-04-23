import { useAtomValue } from "jotai";
import { useRef, useState } from "react";
import { useScopedCrosswordAtom, useScopedCrosswordMode } from "./CrosswordModeProvider";
import { GameMode, GameType } from "@/store/atoms/common";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useUser } from "@/providers/UserProvider";

type CrosswordPowerUpActions = {
    applyLetterPowerUp: (params: {
        mode: GameMode;
        sessionId: string;
        row: number;
        col: number;
    }) => Promise<void>;
    applyWordPowerUp: (params: {
        mode: GameMode;
        sessionId: string;
        index: number;
        vertical: boolean;
    }) => Promise<void>;
};

export const usePowerUps = (crosswordActions: CrosswordPowerUpActions) => {
    const mode = useScopedCrosswordMode();
    const crosswordAtom = useScopedCrosswordAtom();
    const crosswordData = useAtomValue(crosswordAtom);
    const [isApplyingPowerUp, setIsApplyingPowerUp] = useState(false);
    const isApplyingPowerUpRef = useRef(false);
    const { isAuthenticated } = useUser();

    const handleLetterPowerUp = async () => {
        const activeCell = crosswordData.game.activeCell;
        const sessionId = crosswordData.game.sessionId;
        if (!activeCell || !sessionId || crosswordData.finishedGame || isApplyingPowerUpRef.current) return;

        isApplyingPowerUpRef.current = true;
        setIsApplyingPowerUp(true);

        trackEvent({
            eventName: "ClickOnPowerUp",
            gameType: GameType.CROSSWORD,
            isGuest: !isAuthenticated,
            mode: mode,
            powerUp: "Letter",
        })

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

        trackEvent({
            eventName: "ClickOnPowerUp",
            gameType: GameType.CROSSWORD,
            isGuest: !isAuthenticated,
            mode: mode,
            powerUp: "Word",
        })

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
