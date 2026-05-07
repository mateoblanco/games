import { TriviaFinishedGame } from "@/store/atoms/triviaAtom";
import { useAtomValue } from "jotai";
import { useTranslations } from "next-intl";
import { useSetEmptyData } from "@/store/atoms/setters";
import EndGameModal from "../common/EndGameModal/EndGameModal";
import { useState } from "react";
import { useScopedTriviaAtom, useScopedTriviaMode } from "./TriviaModeProvider";
import { useTriviaGameContext } from "./TriviaGameProvider";
import { useRouter } from "@/i18n/navigation";

type Props = {
    openFinishedGameModal: boolean;
    setOpenFinishedGameModal: (open: boolean) => void;
    publicLink?: {
        url: string | null;
        onCopy: () => void;
        isPublic: boolean;
        onEnable: () => Promise<void> | void;
        isEnabling?: boolean;
        isLoading?: boolean;
        isCopied?: boolean;
        hasError?: boolean;
    };
}
const TriviaEndGameModal = (props: Props) => {
    const { openFinishedGameModal, setOpenFinishedGameModal } = props;
    const t = useTranslations('Games.Trivia.FinishedGameModal');
    const triviaAtom = useScopedTriviaAtom();
    const mode = useScopedTriviaMode();
    const {
        currentPlayerAttemptId,
        gameType,
        leaderboard,
        publicGameConfig,
        setStartGame,
    } = useTriviaGameContext();
    const triviaData = useAtomValue(triviaAtom);
    const setEmptyData = useSetEmptyData();
    const router = useRouter();
    const [randomIndex] = useState(() => Math.floor(Math.random() * 3));

    const triviaSnapshot = triviaData.scoreSnapshot;

    let title = "";
    if (triviaData.finishedGame === TriviaFinishedGame.GIVE_UP) {
        title = t("give_up_title");
    } else if (triviaSnapshot.medal === "gold") {
        const messages = [t("gold_medal_title_1"), t("gold_medal_title_2"), t("gold_medal_title_3")];
        title = messages[randomIndex];
    } else if (triviaSnapshot.medal === "silver") {
        const messages = [t("silver_medal_title_1"), t("silver_medal_title_2"), t("silver_medal_title_3")];
        title = messages[randomIndex];
    } else if (triviaSnapshot.medal === "bronze") {
        const messages = [t("bronze_medal_title_1"), t("bronze_medal_title_2"), t("bronze_medal_title_3")];
        title = messages[randomIndex];
    } else if (triviaSnapshot.medal === "star") {
        const messages = [t("star_medal_title_1"), t("star_medal_title_2"), t("star_medal_title_3")];
        title = messages[randomIndex];
    }


    const handleTryAnotherTopic = () => {
        setEmptyData(mode);
        setStartGame(false);
        setOpenFinishedGameModal(false);
    }

    const handlePlayAnotherGame = () => {
        router.push(`/play`);
    }


    return <EndGameModal
        topic={triviaData.topic}
        difficulty={triviaData.difficulty}
        text={title}
        powerUpsUsed={triviaSnapshot.powerUpsUsed}
        result={triviaSnapshot.result}
        openModal={openFinishedGameModal}
        onOpenChange={setOpenFinishedGameModal}
        gameType={gameType}
        gameMode={mode}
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
        medal={triviaSnapshot.medal}
        publicLink={props.publicLink}
        leaderboard={leaderboard}
        publicGameConfig={publicGameConfig}
        currentPlayerAttemptId={currentPlayerAttemptId}
    />
}

export default TriviaEndGameModal;
