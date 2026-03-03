import Button from "@/components/base/Button/Button";
import { GameConfig, GameType } from "@/store/atoms/common";
import styles from "./StartThemedGame.module.scss";
import { useTranslations } from "next-intl";
import { animate } from "motion/react";
import { useEffect, useState } from "react";
import classNames from "classnames";
import Loading from "../StartGameLayout/Loading/Loading";
import GameTypeBadge from "../../GameType/GameTypeBadge";
import { Difficulty } from "@/app/api/_server/logic/types";
import StartGameConfig from "../StartGameConfig/StartGameConfig";

type Props = {
    onStart: () => void;
    onCancel: () => void;
    gameType: GameType;
    isLoading: boolean;
    gameConfig: GameConfig;
    onConfigChange: (config: GameConfig) => void;
    difficulty: Difficulty;
    topic: string;
};

const StartThemedGame = (props: Props) => {
    const t = useTranslations('Games.Common.StartGame');
    const [gradientAngle, setGradientAngle] = useState(0);

    useEffect(() => {
        if (!props.isLoading) return;

        const controls = animate(0, 360, {
            duration: 4,
            repeat: Infinity,
            ease: "linear",
            onUpdate: (latest) => setGradientAngle(latest),
        });
        return () => controls.stop();
    }, [props.isLoading]);

    const buttonVariant = props.gameType === GameType.CROSSWORD ? GameType.CROSSWORD : GameType.TRIVIA;


    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.loading]: props.isLoading,
    });
    const topicClassName = classNames(styles.topic, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    return (
        <div className={styles.wrapper}>
            <div
                className={containerClassName}
                style={props.isLoading ? ({ "--gradient-angle": `${gradientAngle}deg` } as React.CSSProperties) : undefined}
            >
                <div className={styles.game_container}>
                    <div className={styles.game_header}>
                        <GameTypeBadge gameType={props.gameType} difficulty={props.difficulty} />
                        <h2 className={topicClassName}>{props.topic}</h2>
                    </div>
                    <StartGameConfig
                        gameType={props.gameType}
                        gameConfig={props.gameConfig}
                        onConfigChange={props.onConfigChange}
                    />
                </div>



                <div className={styles.actions_section}>
                    {props.isLoading && <Loading key={props.gameType} gameType={props.gameType} />}
                    {!props.isLoading && <>
                        <Button type="button" label={t('play_label')} onClick={props.onStart} variant={buttonVariant} disabled={props.isLoading} fullWidth={true} />
                        <Button type="button" label={t('cancel_label')} onClick={props.onCancel} variant="secondary" disabled={props.isLoading} fullWidth={true} />
                    </>}
                </div>
            </div>
            <p className={styles.disclaimer}>{t('disclaimer')}</p>
        </div>
    );

}

export default StartThemedGame