import Modal from "../../base/Modal/Modal";
import Button from "../../base/Button/Button";
import styles from "./EndGameModal.module.scss";
import TimeIcon from "@/assets/icons/time_insight.svg";
import ResultIcon from "@/assets/icons/result_insight.svg";
import PointsIcon from "@/assets/icons/points_insight.svg";
import classNames from "classnames";
import { GameMode, GameType } from "@/store/atoms/common";
import GoldMedalIcon from "@/assets/icons/gold_medal_large.svg";
import StarMedalIcon from "@/assets/icons/star_medal_large.svg";
import SilverMedalIcon from "@/assets/icons/silver_medal_large.svg";
import BronzeMedalIcon from "@/assets/icons/bronze_medal_large.svg";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Difficulty } from "@/server/logic/types";
import useDailyGameLabel from "../helpers/useDailyGameLabel";
import { AnimatePresence, motion } from "motion/react";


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
    },
    gameType: GameType,
    time?: string,
    powerUpsUsed: number,
    result: string,
    medal: 'gold' | 'silver' | 'bronze' | 'star' | null,
    topic: string,
    difficulty: Difficulty,
    gameMode: GameMode,
}

const EndGameModal = (props: Props) => {
    const t = useTranslations('Games.Common.EndGameModal');
    const { label: dailyGameLabel, miniDate: dailyGameMiniDate } = useDailyGameLabel({ gameType: props.gameType });
    const wrapperClasses = classNames(styles.wrapper, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    const headingClasses = classNames(styles.modal_heading, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });
    const topicClasses = classNames(styles.topic, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    const MedalIcon = useMemo(() => {
        switch (props.medal) {
            case 'star':
                return <StarMedalIcon width={102} height={120} />;
            case 'gold':
                return <GoldMedalIcon width={102} height={120} />;
            case 'silver':
                return <SilverMedalIcon width={102} height={120} />;
            case 'bronze':
                return <BronzeMedalIcon width={102} height={120} />;
            default:
                return null;
        }
    }, [props.medal]);


    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange} withoutBorder={true}>
            <div className={wrapperClasses}>
                <div className={headingClasses}>
                    <p className={topicClasses}>
                        {props.gameMode === "daily" ? dailyGameLabel : props.topic}
                    </p>
                    {props.gameMode === "daily" && <p className={styles.mini_date}>{dailyGameMiniDate}</p>}
                </div>
                <div className={styles.modal_content}>
                    <div className={styles.medal_container}>
                        <AnimatePresence>
                            {props.medal && <motion.div
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.5 }}
                            transition={{ duration: 0.2,delay: 0.2 }}
                            >
                                {MedalIcon}

                            </motion.div>}
                        </AnimatePresence>
                        <p className={styles.text}>{props.text}</p>
                    </div>
                    <div className={styles.insights_container}
                        style={{
                            '--items-amount': props.time ? 3 : 2,
                        } as React.CSSProperties}
                    >
                        <div className={styles.insight_item}>
                            <p className={styles.result_insight_header}>{t('result')}</p>
                            <p className={styles.result_insight_value}>
                                <ResultIcon width={14} height={14} />
                                {props.result}
                            </p>
                        </div>
                        {props.time && <div className={styles.insight_item}>
                            <p className={styles.time_insight_header}>{t('time')}</p>
                            <p className={styles.time_insight_value}>
                                <TimeIcon width={14} height={14} />
                                {props.time}
                            </p>
                        </div>}

                        <div className={styles.insight_item}>
                            <p className={styles.points_insight_header}>{t('power_ups')}</p>
                            <p className={styles.points_insight_value}>
                                <PointsIcon width={14} height={14} />
                                {props.powerUpsUsed}
                            </p>
                        </div>
                    </div>
                </div>
                <div className={styles.modal_actions}>
                    {props.gameMode === "daily" && <>
                        <Button
                            label={props.onPlayAnotherGameButton.label}
                            type="button"
                            variant={props.gameType}
                            onClick={props.onPlayAnotherGameButton.onClick}
                        />
                    </>}

                    {props.gameMode === "themed" && <>
                        <Button
                            label={props.onTryAnotherTopicButton.label}
                            type="button" variant={props.gameType}
                            onClick={props.onTryAnotherTopicButton.onClick}
                        />
                        <Button
                            label={props.onPlayAnotherGameButton.label}
                            type="button"
                            variant="secondary"
                            onClick={props.onPlayAnotherGameButton.onClick}
                        />
                    </>}

                </div>
            </div>
        </Modal>
    )
}

export default EndGameModal;
