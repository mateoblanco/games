import { GameType } from "@/store/atoms/common";
import { useEffect, useMemo, useState } from "react";
import styles from "./Loading.module.scss";
import { useTranslations } from "next-intl";
import classNames from "classnames";
import spinners, { BrailleSpinnerName } from 'unicode-animations';

type Props = {
    gameType: GameType;
    dailyGame?: boolean;
}

type LoadingMessage = {
    key: string;
    durationMs: number;
};

const crosswordMessageKeys = [
    { key: "thinking", durationMs: 3000 },
    { key: "picking_clues", durationMs: 10000 },
    { key: "building_grid", durationMs: 60000 },
    { key: "almost_ready", durationMs: 60000 },
] as const satisfies readonly LoadingMessage[];

const miniCrosswordMessageKeys = [
    { key: "thinking", durationMs: 3000 },
    { key: "picking_clues", durationMs: 10000 },
    { key: "building_grid", durationMs: 60000 },
    { key: "almost_ready", durationMs: 60000 },
] as const satisfies readonly LoadingMessage[];

const triviaMessageKeys = [
    { key: "thinking", durationMs: 2000 },
    { key: "writing_questions", durationMs: 4000 },
    { key: "checking_answers", durationMs: 60000 },
    { key: "almost_ready", durationMs: 60000 },
] as const satisfies readonly LoadingMessage[];

const messagesByGameType = {
    [GameType.CROSSWORD]: crosswordMessageKeys,
    [GameType.TRIVIA]: triviaMessageKeys,
    [GameType.MINI_CROSSWORD]: miniCrosswordMessageKeys,
} as const satisfies Record<GameType, readonly LoadingMessage[]>;

const Loading = (props: Props) => {
    const t = useTranslations('Games.Common.Loading');
    const messages = useMemo(() => messagesByGameType[props.gameType], [props.gameType]);
    const [messageIndex, setMessageIndex] = useState(0);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            setMessageIndex((currentIndex) => (currentIndex + 1) % messages.length);
        }, messages[messageIndex].durationMs);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [messageIndex, messages]);
    
    const loadingIconClassName = classNames(styles.loading_icon, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    return (
        <div className={styles.text}>
            {/* <LogoIcon width={16} className={loadingIconClassName} /> */}
            <Spinner name="braille" />
            { props.dailyGame ? t('daily_game_loading') : t(messages[messageIndex]?.key)}
        </div>
    )
}

export default Loading;





function Spinner({ name = 'braille' }: { name: BrailleSpinnerName }) {
  const [frame, setFrame] = useState(0);
  const s = spinners[name];

  useEffect(() => {
    const timer = setInterval(
      () => setFrame(f => (f + 1) % s.frames.length),
      s.interval
    );
    return () => clearInterval(timer);
  }, [name]);

  return <span style={{ fontFamily: 'monospace' }}>{s.frames[frame]} </span>;
}

