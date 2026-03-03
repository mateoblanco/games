import { TriviaFinishedGame } from "@/store/atoms/triviaAtom";
import { useAtomValue } from "jotai";
import { useTranslations } from "next-intl";
import { getTriviaResults } from "./utils";
import { useSetEmptyData } from "@/store/atoms/setters";
import EndGameModal from "../common/EndGameModal/EndGameModal";
import {  GameMode, GameType } from "@/store/atoms/common";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useScopedTriviaAtom, useScopedTriviaMode } from "./TriviaModeProvider";

type Props = {
    openFinishedGameModal: boolean;
    setStartGame: (start: boolean) => void;
    setOpenFinishedGameModal: (open: boolean) => void;  
    gameMode: GameMode;
}
const TriviaEndGameModal = (props: Props) => {
    const { openFinishedGameModal, setStartGame, setOpenFinishedGameModal } = props;
    const t = useTranslations('Games.Trivia.FinishedGameModal');
    const triviaAtom = useScopedTriviaAtom();
    const mode = useScopedTriviaMode();
    const triviaData = useAtomValue(triviaAtom);
    const setEmptyData = useSetEmptyData();
    const router = useRouter();
    const [randomIndex] = useState(() => Math.floor(Math.random() * 3));


    const triviaResults = getTriviaResults(triviaData.questions, triviaData.finishedGame === TriviaFinishedGame.GIVE_UP);

    let title = "";
    if (triviaData.finishedGame === TriviaFinishedGame.GIVE_UP) {
        title = t("give_up_title");
    } else if (triviaResults.medal === "gold") {
        const messages = [t("gold_medal_title_1"), t("gold_medal_title_2"), t("gold_medal_title_3")];
        title = messages[randomIndex];
    } else if (triviaResults.medal === "silver") {
        const messages = [t("silver_medal_title_1"), t("silver_medal_title_2"), t("silver_medal_title_3")];
        title = messages[randomIndex];
    } else if (triviaResults.medal === "bronze") {
        const messages = [t("bronze_medal_title_1"), t("bronze_medal_title_2"), t("bronze_medal_title_3")];
        title = messages[randomIndex];
    } else if (triviaResults.medal === "star") {
        const messages = [t("star_medal_title_1"), t("star_medal_title_2"), t("star_medal_title_3")];
        title = messages[randomIndex];
    }


    const handleTryAnotherTopic = () => {
        setEmptyData(mode);
        setStartGame(false);
        setOpenFinishedGameModal(false);
    }

    const handlePlayAnotherGame = () => {
        router.push("/");
    }


    return <EndGameModal
        topic={triviaData.topic}
        difficulty={triviaData.difficulty}
        text={title}
        powerUpsUsed={triviaResults.powerUpsUsed}
        result={triviaResults.result}
        openModal={openFinishedGameModal}
        onOpenChange={setOpenFinishedGameModal}
        gameType={GameType.TRIVIA}
        gameMode={props.gameMode}
        onCloseButton={{
            label: t('review_answers_label'),
            onClick: () => setOpenFinishedGameModal(false),
        }}
        onTryAnotherTopicButton={{
            label: t('try_another_topic_label'),
            onClick: handleTryAnotherTopic,
        }}
        onPlayAnotherGameButton={{
            label: t('play_another_game_label'),
            onClick: handlePlayAnotherGame,
        }}
        medal={triviaResults.medal as 'gold' | 'silver' | 'bronze' | null}
    />
}

export default TriviaEndGameModal;
