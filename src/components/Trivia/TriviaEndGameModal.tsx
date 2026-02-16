import { triviaAtom } from "@/store/atoms/triviaAtom";
import { useAtomValue, useSetAtom } from "jotai";
import { useTranslations } from "next-intl";
import { getTriviaResults } from "./utils";
import { useSetEmptyData } from "@/store/atoms/setters";
import EndGameModal from "../common/EndGameModal/EndGameModal";
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { crosswordAtom } from "@/store/atoms/crosswordAtom";

type Props = {
    openFinishedGameModal: boolean;
    setStartGame: (start: boolean) => void;
    setOpenFinishedGameModal: (open: boolean) => void;
}
const TriviaEndGameModal = (props: Props) => {
    const { openFinishedGameModal, setStartGame, setOpenFinishedGameModal } = props;
    const t = useTranslations('Games.Trivia');
    const triviaData = useAtomValue(triviaAtom);
    const crosswordData = useAtomValue(crosswordAtom);
    const setEmptyData = useSetEmptyData();
    const setGameData = useSetAtom(gameAtom);


    let title = ""

    const triviaResults = getTriviaResults(triviaData.questions);

    const stop_one = Math.floor(triviaData.questions.length / 3)
    const stop_two = Math.floor(triviaData.questions.length / 2)
    const stop_three = Math.floor(triviaData.questions.length / 3 * 2)


    if (triviaResults.correctAnswersAmount === 0) {
        title = t('FinishedGameModal.score_0_title');
    } else if (triviaResults.correctAnswersAmount <= stop_one) {
        title = t('FinishedGameModal.score_3_title');
    } else if (triviaResults.correctAnswersAmount <= stop_two) {
        title = t('FinishedGameModal.score_5_title');
    } else if (triviaResults.correctAnswersAmount <= stop_three) {
        title = t('FinishedGameModal.score_7_title');
    } else if (triviaResults.correctAnswersAmount <= triviaData.questions.length - 1) {
        title = t('FinishedGameModal.score_9_title');
    } else if (triviaResults.correctAnswersAmount === triviaData.questions.length) {
        title = t('FinishedGameModal.score_10_title');
    }

    const handleTryAnotherTopic = () => {
        setEmptyData();
        setStartGame(false);
        setOpenFinishedGameModal(false);
    }

    const handlePlayCrossword = () => {
        setGameData(prev => ({
            ...prev,
            activeGame: GameType.CROSSWORD,
        }));
    }

    const getPlayAnotherGameButton = () => {
        if (crosswordData.finishedGame) {
            return null;
        }
        return {
            label: t('FinishedGameModal.play_another_game_label'),
            onClick: handlePlayCrossword,
        }
    }


    return <EndGameModal
        text={title}
        xpAmount={triviaResults.xpPoints}
        result={triviaResults.result}
        openModal={openFinishedGameModal}
        onOpenChange={setOpenFinishedGameModal}
        gameType={GameType.TRIVIA}
        onCloseButton={{
            label: t('FinishedGameModal.review_answers_label'),
            onClick: () => setOpenFinishedGameModal(false),
        }}
        onTryAnotherTopicButton={{
            label: t('FinishedGameModal.try_another_topic_label'),
            onClick: handleTryAnotherTopic,
        }}
        onPlayAnotherGameButton={getPlayAnotherGameButton()}
        medal={triviaResults.medal as 'gold' | 'silver' | 'bronze' | null}
    />
}

export default TriviaEndGameModal;