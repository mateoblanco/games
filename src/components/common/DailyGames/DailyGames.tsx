'use client';

import styles from './DailyGames.module.scss';
import { useLocale, useTranslations } from 'next-intl';
import { createDailyPlayKey, toUtcDateKey } from '@/store/atoms/commonCrosswordTypes';
import classNames from 'classnames';
import { GameType } from '@/store/atoms/common';
import Spinner from '@/components/base/Spinner/Spinner';
import { motion } from 'motion/react';
import { useUser } from '@/providers/UserProvider';
import DailyCountdown from '@/components/common/DailyCountdown/DailyCountdown';
import { trackEvent } from '@/utils/mixpanel/mixpanel';

type Props = {
    onSelectDate: (dateKey: string) => void;
    playedByDateLocale: Record<string, boolean>;
    dailyStatusLoaded: boolean;
    dailyAvailability: "unknown" | "available" | "unavailable";
    gameType: GameType;
    heading: string;
}

const DailyGames = (props: Props) => {
    const t = useTranslations('Games.Common.DailyGames');
    const { isAuthenticated } = useUser();
    const { dailyAvailability, dailyStatusLoaded, onSelectDate, playedByDateLocale } = props;

    const locale = useLocale();
    const todayDateKey = toUtcDateKey(new Date());
    const todayPlayKey = createDailyPlayKey(locale, todayDateKey);
    const alreadyPlayedToday = playedByDateLocale[todayPlayKey] ?? false;
    const isDisabled = !dailyStatusLoaded || alreadyPlayedToday;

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

        const innerContainerClasses = classNames(styles.inner_container, {
            [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
            [styles.crossword]: props.gameType === GameType.CROSSWORD,
            [styles.trivia]: props.gameType === GameType.TRIVIA
        });

        if (!dailyStatusLoaded) {
            return <div className={dailyGameCardClasses} style={{
                borderRadius: 24,
            }}>
                <div className={innerContainerClasses} style={{
                    borderRadius: 22,
                }} />
                <span style={{
                    zIndex: 2,
                }}>
                    <Spinner variant={props.gameType} size='medium' />
                </span>
            </div>
        } else {
            if (!isAuthenticated && dailyAvailability === "unavailable") {
                return (
                    <div className={dailyGameCardClasses} style={{
                        borderRadius: 24,
                    }}>
                        <div className={innerContainerClasses} style={{
                            borderRadius: 22,
                        }} />
                        <div className={styles.content}>
                            <p className={alreadyPlayedMessageClasses}>{t('daily_unavailable')}</p>
                            {/* <p className={styles.month} suppressHydrationWarning>{`${localDateLabels.month} ${localDateLabels.year}`}</p> */}
                        </div>
                    </div>
                )
            }

            if (alreadyPlayedToday) {
                return (<div className={dailyGameCardClasses} style={{
                    borderRadius: 24,
                }}>
                    <div className={innerContainerClasses} style={{
                        borderRadius: 22,
                    }} />
                    <div className={styles.content}>

                        <p className={alreadyPlayedMessageClasses}>{t('daily_already_played_2')}</p>
                        <DailyCountdown gameType={props.gameType} />
                    </div>
                </div>
                )
            } else {
                return (
                    <motion.button
                        className={dailyGameCardClasses}
                        disabled={isDisabled}
                        onClick={() => {
                            onSelectDate(todayDateKey);
                            trackEvent({
                                eventName: "ClickDailyGame",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                                mode: "daily",
                            })
                        }}
                        type="button"
                        layoutId='daily-to-start-game'
                        style={{
                            borderRadius: 24,
                        }}

                    >
                        <motion.div key="inner-container" className={innerContainerClasses} layoutId="daily-to-start-game-inner" style={{
                            borderRadius: 22,
                        }} />
                        <motion.div
                            className={styles.content}
                            animate={{
                                opacity: 1,
                                filter: "blur(0px)",
                            }}
                            exit={{
                                opacity: 0,
                                filter: "blur(4px)",
                            }}
                            initial={{
                                opacity: 0,
                                filter: "blur(4px)",
                            }}
                            transition={{
                                delay: 0.2,
                            }}
                        >

                            <p className={styles.day} suppressHydrationWarning>{`${localDateLabels.weekday} ${localDateLabels.day}`}</p>
                            <p className={styles.month} suppressHydrationWarning>{`${localDateLabels.month} ${localDateLabels.year}`}</p>
                        </motion.div>
                    </motion.button>
                )
            }
        }
    }

    return (
        <>
            <motion.div className={styles.heading_container}
                initial={{
                    opacity: 0,
                    y: 20,
                }}
                animate={{
                    opacity: 1,
                    y: 0,
                }}
                exit={{
                    opacity: 0,
                    y: 20,
                }}
                transition={{
                    delay: 0.1,
                }}
            >
                <h1 className={styles.heading}>{props.heading}</h1>
            </motion.div>
            <div className={styles.cards_container}>
                {renderContent()}
            </div>
        </>
    )
}

export default DailyGames;
