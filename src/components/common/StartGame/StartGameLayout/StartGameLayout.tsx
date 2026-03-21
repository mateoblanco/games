import Button from "@/components/base/Button/Button";
import { GameConfig, GameType } from "@/store/atoms/common";
import styles from "./StartGameLayout.module.scss";
import { useTranslations } from "next-intl";
import { animate, motion } from "motion/react";
import { useEffect, useState } from "react";
import classNames from "classnames";
import Loading from "./Loading/Loading";
import { Difficulty } from "@/server/logic/types";
import StartGameConfig from "./StartGameConfig/StartGameConfig";
import CloseIcon from "@/assets/icons/close.svg";

type Props = {
    gameType: GameType;
    isLoading: boolean;
    gameConfig: GameConfig;
    difficulty?: Difficulty;
    language: string;
    title: string;
    subtitle?: string;
    onStart: () => void;
    onCancel: () => void;
    onConfigChange: (config: GameConfig) => void;
} & ({
    dailyGame: true,
    dailyStatusLoaded: boolean;
} | {
    dailyGame: false,
});

const StartGameLayout = (props: Props) => {
    const t = useTranslations('Games.Common.StartGame');
    const [gradientAngle, setGradientAngle] = useState(0);

    useEffect(() => {
        if (!props.isLoading) return;

        const controls = animate(0, 360, {
            duration: 2,
            repeat: Infinity,
            ease: "linear",
            onUpdate: (latest) => setGradientAngle(latest),
        });
        return () => controls.stop();
    }, [props.isLoading]);



    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
        [styles.loading]: props.isLoading,
    });

    return (
        <div className={styles.wrapper} >
            <div
                className={containerClassName}
                style={props.isLoading ? ({ "--gradient-angle": `${gradientAngle}deg` } as React.CSSProperties) : undefined}
            >
                <div className={styles.game_header}>
                    <div className={styles.title_container}>
                        <h2 className={styles.title}>{props.title}</h2>
                        {props.subtitle && <p className={styles.subtitle}>{props.subtitle}</p>}
                    </div>
                    <Button icon={<CloseIcon width={14} height={14} />} onClick={props.onCancel} type="button" variant="ghost" />
                </div>
                <div className={styles.game_container}>
                    <StartGameConfig
                        gameType={props.gameType}
                        difficulty={props.difficulty}
                        gameConfig={props.gameConfig}
                        onConfigChange={props.onConfigChange}
                        language={props.language}
                    />
                </div>


                <div className={styles.actions_section}>
                    {props.isLoading && !props.dailyGame && <Loading key={props.gameType} gameType={props.gameType} />}
                    {props.isLoading && props.dailyGame && <Loading key={props.gameType} gameType={props.gameType} dailyGame={true} />}
                    {!props.isLoading && <Button type="button" label={t('play_label')} onClick={props.onStart} variant={props.gameType} disabled={props.isLoading} fullWidth={true} />}
                </div>
            </div>
            <p className={styles.disclaimer}>{t('disclaimer')}</p>
        </div>
    );
}
export default StartGameLayout