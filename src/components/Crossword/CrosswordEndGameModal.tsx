import { useAtomValue, useSetAtom } from "jotai";
import EndGameModal from "../common/EndGameModal/EndGameModal";
import { getCrosswordResults } from "./utils";
import { crosswordAtom, FinishedGame } from "@/store/atoms/crosswordAtom";
import { useTranslations } from "next-intl";
import useCellHandlers from "./CrosswordGrid/Cell/useCellHandlers";
import { useSetEmptyData } from "@/store/atoms/setters";
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { triviaAtom } from "@/store/atoms/triviaAtom";

type Props = {
    openFinishedGameModal: boolean;
    setStartGame: (start: boolean) => void;
    setOpenFinishedGameModal: (open: boolean) => void;
}

const CrosswordEndGameModal = (props: Props) => {
    const { openFinishedGameModal, setStartGame, setOpenFinishedGameModal } = props;
    const crosswordData = useAtomValue(crosswordAtom);
    const triviaData = useAtomValue(triviaAtom);
    const t = useTranslations('Games.Crossword.FinishedGameModal');
    const setEmptyData = useSetEmptyData();
    const setGameData = useSetAtom(gameAtom);
    const { isWordCompleteAndCorrect } = useCellHandlers();

    let title = ""

    const crosswordResults = getCrosswordResults(crosswordData.annotations, isWordCompleteAndCorrect, crosswordData.usedPowerUps);

    if (crosswordData.finishedGame === FinishedGame.WON) {
        title = t('well_done_title');
    } else if (crosswordData.finishedGame === FinishedGame.LOST) {
        title = t('almost_there_title');
    } else if (crosswordData.finishedGame === FinishedGame.REVEALED) {
        title = t('puzzle_revealed_title');
    }

    const timeMessage = `${String(crosswordData.gameTime?.minutes).padStart(2, "0")}:${String(crosswordData.gameTime?.seconds).padStart(2, "0")}`


    const handleTryAnotherTopic = () => {
        setEmptyData();
        setStartGame(false);
        setOpenFinishedGameModal(false);
    }

    const handlePlayTrivia = () => {
        setGameData(prev => ({
            ...prev,
            activeGame: GameType.TRIVIA,
        }));
    }

    const getPlayAnotherGameButton = () => {
        if (triviaData.finishedGame) {
            return null;
        }
        return {
            label: t('play_another_game_label'),
            onClick: handlePlayTrivia,
        }
    }

    return <EndGameModal
        text={title}
        time={crosswordData
            .gameConfig.timer.active ? timeMessage : undefined}
        xpAmount={crosswordResults.xpAmount}
        result={crosswordResults.result}
        openModal={openFinishedGameModal}
        onOpenChange={setOpenFinishedGameModal}
        gameType={GameType.CROSSWORD}
        onCloseButton={{
            label: t('review_clues_label'),
            onClick: () => setOpenFinishedGameModal(false),
        }}
        onTryAnotherTopicButton={{
            label: t('try_another_topic_label'),
            onClick: handleTryAnotherTopic,
        }}
        onPlayAnotherGameButton={getPlayAnotherGameButton()}
        medal={crosswordResults.medal as 'gold' | 'silver' | 'bronze' | null}
    />

}

export default CrosswordEndGameModal;