import Link from "next/link";
import styles from "./CardBase.module.scss";
import { GameType } from "@/store/atoms/common";
import classNames from "classnames";
import { useSetAtom } from "jotai";
import { uiAtom } from "@/store/atoms/uiAtom";
import { motion } from "motion/react";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useUser } from "@/providers/UserProvider";
import Button from "@/components/base/Button/Button";
import { useTranslations } from "next-intl";
import TimerIcon from "@/assets/icons/timer.svg";
import Popover from "@/components/base/Popover/Popover";

type Props = {
    children: React.ReactNode;
    gameType: GameType;
    href: string;
    label: string,
    description: string,
    cardIndex: number;
    averageTime: number;
}

const MotionLink = motion.create(Link);

const CardBase = (props: Props) => {
    const setUiData = useSetAtom(uiAtom);
    const { isAuthenticated } = useUser();
    const t = useTranslations('Home');

    const handleMouseEnter = () => {
        setUiData(prev => ({ ...prev, gameActive: props.gameType }));

    }
    const handleMouseLeave = () => {
        setUiData(prev => ({ ...prev, gameActive: null }));
    }

    const cardClassName = classNames(styles.card, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    const gameNameClassName = classNames(styles.game_name, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    const gameIconClassName = classNames(styles.game_icon, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    return (
        <MotionLink
            href={props.href}
            className={cardClassName}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: "easeIn", delay: props.cardIndex * 0.1 } }}
            exit={{ opacity: 0, y: 20 }}
            whileHover={{ scale: 0.99, translateY: 1, transition: { duration: 0.1, ease: "easeIn" } }}
            whileTap={{ scale: 0.98, translateY: 2, transition: { duration: 0.1, ease: "easeIn" } }}
            onClick={() => {
                trackEvent({
                    eventName: "ClickHomeCard",
                    gameType: props.gameType,
                    isGuest: !isAuthenticated,
                })
            }}
        >
            <div className={styles.container}>
                <div className={styles.game_time_container}>
                    <Popover description={t('average_time_description')} >
                        <span className={classNames(styles.game_time,{
                            [styles.crossword]: props.gameType === GameType.CROSSWORD,
                            [styles.trivia]: props.gameType === GameType.TRIVIA,
                            [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
                        })}>
                            <TimerIcon width={11} height={11} />
                             {props.averageTime}&apos;</span>
                    </Popover>
                </div>
                <div className={gameIconClassName}>
                    {props.children}
                </div>
                <div className={gameNameClassName}>
                    <h2 className={styles.game_name_title}>{props.label}</h2>
                    <p className={styles.game_name_description}>{props.description}</p>
                    <div className={styles.play_button}>
                        <Button type="button" variant={props.gameType} label={t('play_label')} onClick={() => { }} fullWidth />
                    </div>
                </div>
            </div>
        </MotionLink>
    )
}

export default CardBase