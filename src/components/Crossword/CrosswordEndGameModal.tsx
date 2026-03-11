import { useState } from "react";
import { useAtomValue } from "jotai";
import EndGameModal from "../common/EndGameModal/EndGameModal";
import { CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useSetEmptyData } from "@/store/atoms/setters";
import { GameMode, GameType } from "@/store/atoms/common";
import { useScopedCrosswordAtom, useScopedCrosswordMode } from "./CrosswordModeProvider";

type Props = {
    openFinishedGameModal: boolean;
    setStartGame: (start: boolean) => void;
    setOpenFinishedGameModal: (open: boolean) => void;
    gameMode: GameMode;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
}

const CrosswordEndGameModal = (props: Props) => {
    const { openFinishedGameModal, setStartGame, setOpenFinishedGameModal } = props;
    const crosswordAtom = useScopedCrosswordAtom();
    const mode = useScopedCrosswordMode();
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
            props.gameType === GameType.MINI_CROSSWORD
                ? "mini-crossword-daily"
                : (mode === "daily" ? "crossword-daily" : "crossword-themed");

        setEmptyData(resetScope);
        setStartGame(false);
        setOpenFinishedGameModal(false);
    }

    const handlePlayAnotherGame = () => {
        router.push("/");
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
            gameType={props.gameType}
            gameMode={props.gameMode}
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
        />
    )

}

export default CrosswordEndGameModal;
