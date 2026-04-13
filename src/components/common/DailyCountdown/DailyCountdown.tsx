'use client';

import { GameType } from '@/store/atoms/common';
import classNames from 'classnames';
import { useEffect, useState } from 'react';
import styles from './DailyCountdown.module.scss';

type Props = {
    gameType: GameType;
};

const DailyCountdown = (props: Props) => {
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
        <p className={countdownClasses}>
            {hoursLeft.toString().padStart(2, "0")}:{minutesLeft.toString().padStart(2, "0")}:{secondsLeft.toString().padStart(2, "0")}
        </p>
    );
};

export default DailyCountdown;
