import { GameType } from "@/store/atoms/gameAtom";
import { useEffect, useMemo, useState } from "react";
import styles from "./Loading.module.scss";
import { useTranslations } from "next-intl";

type Props = {
    gameType: GameType;
}

type LoadingMessage = {
    key: string;
    durationMs: number;
};

const crosswordMessageKeys: LoadingMessage[] = [
    { key: "thinking", durationMs: 3000 },
    { key: "picking_clues", durationMs: 10000 },
    { key: "building_grid", durationMs: 60000 },
    { key: "almost_ready", durationMs: 60000 },
];

const triviaMessageKeys: LoadingMessage[] = [
    { key: "thinking", durationMs: 2000 },
    { key: "writing_questions", durationMs: 4000 },
    { key: "checking_answers", durationMs: 60000 },
    { key: "almost_ready", durationMs: 60000 },
];

const messagesByGameType: Record<GameType, LoadingMessage[]> = {
    [GameType.CROSSWORD]: crosswordMessageKeys,
    [GameType.TRIVIA]: triviaMessageKeys,
};

const Loading = (props: Props) => {
    const t = useTranslations('Games.Common.Loading');
    const messages = useMemo(() => messagesByGameType[props.gameType], [props.gameType]);
    const [messageIndex, setMessageIndex] = useState(0);

    useEffect(() => {
        if (messages.length === 0) {
            return;
        }

        const timeoutId = window.setTimeout(() => {
            setMessageIndex((currentIndex) => (currentIndex + 1) % messages.length);
        }, messages[messageIndex].durationMs);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [messageIndex, messages]);

    return (
        <p className={styles.text}>{t(messages[messageIndex]?.key)}</p>
    )
}

export default Loading;
