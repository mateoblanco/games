import { useCrosswordQueries } from "@/hooks/GameQueries/useCrosswordQueries";
import { useAtomValue } from "jotai";
import { useScopedCrosswordAtom, useScopedCrosswordMode } from "./CrosswordModeProvider";

export const usePowerUps = () => {
    const mode = useScopedCrosswordMode();
    const crosswordAtom = useScopedCrosswordAtom();
    const crosswordData = useAtomValue(crosswordAtom);
    const { crosswordActions } = useCrosswordQueries();

    const handleLetterPowerUp = async () => {
        const activeCell = crosswordData.game.activeCell;
        const sessionId = crosswordData.game.sessionId;
        if (!activeCell || !sessionId || crosswordData.finishedGame) return;

        await crosswordActions.applyLetterPowerUp({
            mode,
            sessionId,
            row: activeCell.row,
            col: activeCell.col,
        });
    }

    const handleWordPowerUp = async () => {
        const activeWord = crosswordData.game.activeWord;
        const sessionId = crosswordData.game.sessionId;
        if (!activeWord || !sessionId || crosswordData.finishedGame) return;

        await crosswordActions.applyWordPowerUp({
            mode,
            sessionId,
            index: activeWord.index,
            vertical: activeWord.vertical,
        });
    }

    return {
        handleLetterPowerUp,
        handleWordPowerUp,
    }
}
