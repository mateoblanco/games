import { GameMode, GameType } from "./common";
import { crosswordDailyAtom, crosswordThemedAtom } from "./crosswordAtom";
import { miniCrosswordDailyAtom } from "./miniCrosswordAtom";
export {
    CluesViewMode,
    CrosswordFinishedGame,
    Direction,
    type CrosswordBufferedEvent,
    type CrosswordData,
    type CrosswordScoreSnapshot,
} from "./commonCrosswordTypes";

export const getCrosswordAtomByMode = (gameType: GameType, mode: GameMode) => {
    if (gameType === GameType.CROSSWORD) {
        return mode === 'daily' ? crosswordDailyAtom : crosswordThemedAtom;
    }
    if (gameType === GameType.MINI_CROSSWORD) {
        return miniCrosswordDailyAtom
    }
    throw new Error(`Invalid game type: ${gameType}`);
}
