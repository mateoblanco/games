import { useState } from "react";
import { useAtomValue } from "jotai";
import EndGameModal from "../common/EndGameModal/EndGameModal";
import { CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { useTranslations } from "next-intl";
import { useSetEmptyData } from "@/store/atoms/setters";
import { GameType } from "@/store/atoms/common";
import { useScopedCrosswordAtom, useScopedCrosswordMode } from "./CrosswordModeProvider";
import { useCrosswordGameContext } from "./CrosswordGameProvider";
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

const CrosswordEndGameModal = (props: Props) => {
    const { openFinishedGameModal, setOpenFinishedGameModal } = props;
    const crosswordAtom = useScopedCrosswordAtom();
    const mode = useScopedCrosswordMode();
    const {
        currentPlayerAttemptId,
        gameType,
        leaderboard,
        publicGameConfig,
        setStartGame,
    } = useCrosswordGameContext();
    const crosswordData = useAtomValue(crosswordAtom);
    const t = useTranslations('Games.Crossword.FinishedGameModal');
    const setEmptyData = useSetEmptyData();
    const router = useRouter();
    const [randomIndex] = useState(() => Math.floor(Math.random() * 3));

    const scoreSnapshot = crosswordData.game.scoreSnapshot;

    let title = "";
    if (crosswordData.finishedGame === CrosswordFinishedGame.GIVE_UP) {
        title = t("give_up_title");
    } else if (scoreSnapshot.medal === "gold") {
        const messages = [t("gold_medal_title_1"), t("gold_medal_title_2"), t("gold_medal_title_3")];
        title = messages[randomIndex];
    } else if (scoreSnapshot.medal === "silver") {
        const messages = [t("silver_medal_title_1"), t("silver_medal_title_2"), t("silver_medal_title_3")];
        title = messages[randomIndex];
    } else if (scoreSnapshot.medal === "bronze") {
        const messages = [t("bronze_medal_title_1"), t("bronze_medal_title_2"), t("bronze_medal_title_3")];
        title = messages[randomIndex];
    } else if (scoreSnapshot.medal === "star") {
        const messages = [t("star_medal_title_1"), t("star_medal_title_2"), t("star_medal_title_3")];
        title = messages[randomIndex];
    }

    const timeMessage = `${String(crosswordData.gameTime?.minutes).padStart(2, "0")}:${String(crosswordData.gameTime?.seconds).padStart(2, "0")}`


    const handleTryAnotherTopic = () => {
        const resetScope =
            gameType === GameType.MINI_CROSSWORD
                ? "mini-crossword-daily"
                : (mode === "daily"
                    ? "crossword-daily"
                    : (mode === "public" ? "crossword-public" : "crossword-themed"));

        setEmptyData(resetScope);
        setStartGame(false);
        setOpenFinishedGameModal(false);
    }

    const handlePlayAnotherGame = () => {
        router.push(`/play`);
    }

    return (
        <EndGameModal
            topic={crosswordData.topic}
            difficulty={crosswordData.difficulty}
            text={title}
            time={crosswordData
                .gameConfig.timer.active ? timeMessage : undefined}
            powerUpsUsed={scoreSnapshot.powerUpsUsed}
            result={scoreSnapshot.result}
            openModal={openFinishedGameModal}
            onOpenChange={setOpenFinishedGameModal}
            gameType={gameType}
            gameMode={mode}
            onCloseButton={{
                label: t('review_clues_label'),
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
            medal={scoreSnapshot.medal}
            publicLink={props.publicLink}
            leaderboard={leaderboard}
            publicGameConfig={publicGameConfig}
            currentPlayerAttemptId={currentPlayerAttemptId}
        />
    )

}

export default CrosswordEndGameModal;
