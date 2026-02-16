import { GameType } from "@/store/atoms/gameAtom";
import { useEffect, useState } from "react";
import styles from "./Loading.module.scss";

type Props = {
    gameType: GameType;
}

type LoadingMessage = {
    text: string;
    durationMs: number;
};

const crosswordMessages: LoadingMessage[] = [
    { text: "Thinking", durationMs: 3000 },
    { text: "Picking clues", durationMs: 10000 },
    { text: "Building the grid", durationMs: 60000 },
    { text: "Almost ready", durationMs: 60000 },
];

const triviaMessages: LoadingMessage[] = [
    { text: "Thinking", durationMs: 2000 },
    { text: "Writing questions", durationMs: 4000 },
    { text: "Checking answers", durationMs: 60000 },
    { text: "Almost ready", durationMs: 60000 },
];

const messagesByGameType: Record<GameType, LoadingMessage[]> = {
    [GameType.CROSSWORD]: crosswordMessages,
    [GameType.TRIVIA]: triviaMessages,
};

const Loading = (props: Props) => {
    const messages = messagesByGameType[props.gameType];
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
        <p className={styles.text}>{messages[messageIndex]?.text }</p>
    )
}

export default Loading;