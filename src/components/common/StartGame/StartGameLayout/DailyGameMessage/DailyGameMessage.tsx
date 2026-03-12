"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import styles from "./DailyGameMessage.module.scss";
import classNames from "classnames";
import { GameType } from "@/store/atoms/common";



type Props = {
    gameType: GameType;
}

const DailyGameMessage = (props: Props) => {

    const t = useTranslations('Games.Common.StartGame');
    const [hoursLeft, setHoursLeft] = useState(0);
    const [minutesLeft, setMinutesLeft] = useState(0);
    const [secondsLeft, setSecondsLeft] = useState(0);

    useEffect(() => {
        const getTimeUntilTomorrow = () => {
            const now = new Date();
            const tomorrow = new Date(now);
            tomorrow.setHours(24, 0, 0, 0);
            return tomorrow.getTime() - now.getTime();
        };

        const getTimeParts = (milliseconds: number) => {
            const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
            const hours = Math.floor(totalSeconds / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = totalSeconds % 60;

            return { hours, minutes, seconds };
        };

        const updateTimer = () => {
            const { hours, minutes, seconds } = getTimeParts(getTimeUntilTomorrow());
            setHoursLeft(hours);
            setMinutesLeft(minutes);
            setSecondsLeft(seconds);
        };

        updateTimer();
        const intervalId = window.setInterval(updateTimer, 1000);

        return () => {
            window.clearInterval(intervalId);
        };
    }, []);


    const countdownClasses = classNames(styles.countdown, {
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });
    return (
        <div className={styles.container}>
            <p className={styles.message}>{t('daily_already_played_1')}</p>
            <p className={styles.message}>{t('daily_already_played_2')}</p>
            <p className={countdownClasses}>
                {hoursLeft.toString().padStart(2, "0")}:{minutesLeft.toString().padStart(2, "0")}:{secondsLeft.toString().padStart(2, "0")}
            </p>

        </div>
    )
}

export default DailyGameMessage