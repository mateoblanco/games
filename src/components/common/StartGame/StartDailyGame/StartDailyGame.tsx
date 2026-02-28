import Button from "@/components/base/Button/Button";
import { GameConfig, GameType } from "@/store/atoms/common";
import styles from "./StartDailyGame.module.scss";
import { useFormatter, useTranslations } from "next-intl";

import classNames from "classnames";
import Loading from "../Loading/Loading";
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

const StartDailyGame = (props: Props) => {
    const t = useTranslations('Games.Common.StartGame');
    const tPrompt = useTranslations('Prompt');
    const format = useFormatter();
    const dateTime = new Date();
    const buttonVariant = props.gameType === GameType.CROSSWORD ? GameType.CROSSWORD : GameType.TRIVIA;


    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });
    const topicClassName = classNames(styles.topic, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    return (
        <div className={styles.wrapper}>
            <div className={containerClassName}>
                <div className={styles.game_container}>
                    <div className={styles.game_header}>
                        <GameTypeBadge gameType={props.gameType} />
                        <h2 className={topicClassName}>{`${tPrompt("daily_trivia")} - ${format.dateTime(dateTime, { year: 'numeric', month: 'short', day: 'numeric' })}`}</h2>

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

export default StartDailyGame

