import Button from "@/components/base/Button/Button";
import { GameConfig, GameType } from "@/store/atoms/common";
import styles from "./StartGameLayout.module.scss";
import { useTranslations } from "next-intl";
import { animate } from "motion/react";
import { useEffect, useState } from "react";
import classNames from "classnames";
import Loading from "./Loading/Loading";
import GameTypeBadge from "../../GameType/GameTypeBadge";
import { Difficulty } from "@/server/logic/types";
import StartGameConfig from "./StartGameConfig/StartGameConfig";
import DailyGameMessage from "./DailyGameMessage/DailyGameMessage";

type Props = {
    gameType: GameType;
    isLoading: boolean;
    gameConfig: GameConfig;
    difficulty?: Difficulty;
    title: string;
    onStart: () => void;
    onCancel: () => void;
    onConfigChange: (config: GameConfig) => void;
} & ({
    dailyGame: true,
    dailyStatusLoaded: boolean;
    alreadyPlayedToday?: boolean;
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

    const buttonVariant = props.gameType === GameType.CROSSWORD ? GameType.CROSSWORD : GameType.TRIVIA;


    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.loading]: props.isLoading,
    });
    const titleClassName = classNames(styles.title, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const showGameConfig = props.dailyGame ? props.dailyStatusLoaded && !props.alreadyPlayedToday : true;

    return (
        <div className={styles.wrapper}>
            <div
                className={containerClassName}
                style={props.isLoading ? ({ "--gradient-angle": `${gradientAngle}deg` } as React.CSSProperties) : undefined}
            >
                <div className={styles.game_container}>
                    <div className={styles.game_header}>
                        <GameTypeBadge gameType={props.gameType} difficulty={props.difficulty} />
                        <h2 className={titleClassName}>{props.title}</h2>
                    </div>

                    {showGameConfig && <StartGameConfig
                        gameType={props.gameType}
                        gameConfig={props.gameConfig}
                        onConfigChange={props.onConfigChange}
                    />}
                </div>


                {props.isLoading && !props.dailyGame && <div className={styles.actions_section}>
                    <Loading key={props.gameType} gameType={props.gameType} />
                </div>}

                {props.dailyGame && (props.isLoading || !props.dailyStatusLoaded) && <div className={styles.actions_section}>
                    <Loading key={props.gameType} gameType={props.gameType} dailyGame={true} />
                </div>}



                {showGameConfig && !props.isLoading && <div className={styles.actions_section}>
                    <>
                        <Button type="button" label={t('play_label')} onClick={props.onStart} variant={buttonVariant} disabled={props.isLoading} fullWidth={true} />
                        <Button type="button" label={t('cancel_label')} onClick={props.onCancel} variant="secondary" disabled={props.isLoading} fullWidth={true} />
                    </>
                </div>}

                {props.dailyGame && props.alreadyPlayedToday && <div className={styles.daily_game_message_container}><DailyGameMessage /></div>}

            </div>
            {showGameConfig && <p className={styles.disclaimer}>{t('disclaimer')}</p>}
        </div>
    );
}
export default StartGameLayout