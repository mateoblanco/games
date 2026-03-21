'use client';

import styles from './DailyGames.module.scss';
import { useLocale, useTranslations } from 'next-intl';
import { createDailyPlayKey, toUtcDateKey } from '@/store/atoms/commonCrosswordTypes';
import classNames from 'classnames';
import { GameType } from '@/store/atoms/common';
import { useEffect, useState } from 'react';
import Spinner from '@/components/base/Spinner/Spinner';

type Props = {
    onSelectDate: (dateKey: string) => void;
    playedByDateLocale: Record<string, boolean>;
    dailyStatusLoaded: boolean;
    gameType: GameType;
}

const DailyCountdown = (props: { gameType: GameType }) => {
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
    )

}

const DailyGames = (props: Props) => {
    const t = useTranslations('Games.Common.DailyGames');

    const locale = useLocale();
    const todayDateKey = toUtcDateKey(new Date());
    const todayPlayKey = createDailyPlayKey(locale, todayDateKey);
    const alreadyPlayedToday = props.playedByDateLocale[todayPlayKey] ?? false;
    const isDisabled = !props.dailyStatusLoaded || alreadyPlayedToday;

    const localDateLabels = {
        weekday: new Intl.DateTimeFormat(locale, {
            weekday: 'long',
        }).format(new Date()),
        day: new Intl.DateTimeFormat(locale, {
            day: 'numeric',
        }).format(new Date()),
        month: new Intl.DateTimeFormat(locale, {
            month: 'long',
        }).format(new Date()),
        year: new Intl.DateTimeFormat(locale, {
            year: 'numeric',
        }).format(new Date()),
    };

    const renderContent = () => {

        const dailyGameCardClasses = classNames(styles.daily_game_card, {
            [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
            [styles.crossword]: props.gameType === GameType.CROSSWORD,
            [styles.trivia]: props.gameType === GameType.TRIVIA
        });

        const alreadyPlayedMessageClasses = classNames(styles.already_played_message, {
            [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
            [styles.crossword]: props.gameType === GameType.CROSSWORD,
            [styles.trivia]: props.gameType === GameType.TRIVIA
        });
        
        if (!props.dailyStatusLoaded) {
            return <div className={dailyGameCardClasses}><Spinner variant={props.gameType} size='medium'/></div>
        } else {
            if (alreadyPlayedToday) {
                return (<div className={dailyGameCardClasses}>
                    <p className={alreadyPlayedMessageClasses}>{t('daily_already_played_2')}</p>
                    <DailyCountdown gameType={props.gameType} />
                </div>
                )
            } else {
                return (
                    <button
                        className={dailyGameCardClasses}
                        disabled={isDisabled}
                        onClick={() => props.onSelectDate(todayDateKey)}
                        type="button"
                    >
                        <p className={styles.day} suppressHydrationWarning>{`${localDateLabels.weekday} ${localDateLabels.day}`}</p>
                        <p className={styles.month} suppressHydrationWarning>{`${localDateLabels.month} ${localDateLabels.year}`}</p>
                    </button>
                )
            }
        }
    }

    return (
            <div className={styles.cards_container}>
                {renderContent()}
                
            </div>
    )
}

export default DailyGames;
