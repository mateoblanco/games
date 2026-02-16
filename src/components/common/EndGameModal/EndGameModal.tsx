import Modal from "../../base/Modal/Modal";
import Button from "../../base/Button/Button";
import styles from "./EndGameModal.module.scss";
import TimeIcon from "@/assets/icons/time_insight.svg";
import PointsIcon from "@/assets/icons/points_insight.svg";
import ResultIcon from "@/assets/icons/result_insight.svg";
import classNames from "classnames";
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { useAtomValue } from "jotai";
import GoldMedalIcon from "@/assets/icons/gold_medal.svg";
import SilverMedalIcon from "@/assets/icons/silver_medal.svg";
import BronzeMedalIcon from "@/assets/icons/bronze_medal.svg";
import GameTypeBadge from "../GameType/GameTypeBadge";
import { useMemo } from "react";


type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
    text: string,
    onCloseButton: {
        label: string,
        onClick: () => void,
    },
    onTryAnotherTopicButton: {
        label: string,
        onClick: () => void,
    },
    onPlayAnotherGameButton: {
        label: string,
        onClick: () => void,
    } | null,
    gameType: GameType,
    time?: string,
    xpAmount: number,
    result: string,
    medal: 'gold' | 'silver' | 'bronze' | null,
}

const EndGameModal = (props: Props) => {
    const gameData = useAtomValue(gameAtom);
    const wrapperClasses = classNames(styles.wrapper, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const headingClasses = classNames(styles.modal_heading, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });
    const topicClasses = classNames(styles.topic, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const MedalIcon = useMemo(() => {
        switch (props.medal) {
            case 'gold':
                return <GoldMedalIcon width={62} height={80} />;
            case 'silver':
                return <SilverMedalIcon width={62} height={80} />;
            case 'bronze':
                return <BronzeMedalIcon width={62} height={80} />;
            default:
                return null;
        }
    }, [props.medal]);


    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange} withoutBorder={true}>
            <div className={wrapperClasses}>
                <div className={headingClasses}>
                    <GameTypeBadge />
                    <p className={topicClasses}>{gameData.topic}</p>
                </div>
                <div className={styles.modal_content}>
                    <div className={styles.medal_container}>
                        {MedalIcon}
                        <p className={styles.text}>{props.text}</p>
                    </div>
                    <div className={styles.insights_container}
                        style={{
                            '--items-amount': props.time ? 3 : 2,
                        } as React.CSSProperties}
                    >
                        <div className={styles.insight_item}>
                            <p className={styles.result_insight_header}>Result</p>
                            <p className={styles.result_insight_value}>
                                <ResultIcon width={16} height={16} />
                                {props.result}
                            </p>
                        </div>
                        {props.time && <div className={styles.insight_item}>
                            <p className={styles.time_insight_header}>Time</p>
                            <p className={styles.time_insight_value}>
                                <TimeIcon width={16} height={16} />
                                {props.time}
                            </p>
                        </div>}

                        <div className={styles.insight_item}>
                            <p className={styles.points_insight_header}>Points</p>
                            <p className={styles.points_insight_value}>
                                <PointsIcon width={16} height={16} />
                                {props.xpAmount}
                            </p>
                        </div>
                    </div>
                </div>
                <div className={styles.modal_actions}>
                    <Button
                        label={props.onTryAnotherTopicButton.label}
                        type="button" variant={props.gameType}
                        onClick={props.onTryAnotherTopicButton.onClick}
                    />
                    {props.onPlayAnotherGameButton ? <Button
                        label={props.onPlayAnotherGameButton.label}
                        type="button"
                        variant="secondary"
                        onClick={props.onPlayAnotherGameButton.onClick}
                    /> : <Button
                    label={props.onCloseButton.label}
                    type="button"
                    variant="secondary"
                    onClick={props.onCloseButton.onClick}
                />}
                </div>
            </div>
        </Modal>
    )
}

export default EndGameModal;