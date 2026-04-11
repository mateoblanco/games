import { GameType } from "@/store/atoms/common";
import styles from "./GuestThemedMessage.module.scss";
// import { useTranslations } from "next-intl";
import { motion } from "motion/react";
import classNames from "classnames";

type Props = {
    gameType: GameType;
};

const GuestThemedMessage = (props: Props) => {
    // const t = useTranslations('Games.Common.StartGame');

    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    return (

        <motion.div
            layoutId="guest-themed-message"
            className={containerClassName}
            style={{ borderRadius: 24 }}
        >
            <motion.div key="inner-container" className={styles.inner_container} layoutId="guest-themed-message-inner" style={{
                borderRadius: 20,
            }} />

            <motion.div className={styles.content} style={{
                borderRadius: 20,
            }}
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

                <div className={styles.title_container}>
                    <h2 className={styles.title}>Sign in to choose a topic</h2>
                    <p className={styles.subtitle}>
                        Create an account to play custom games and pick your favorite topics.
                    </p>
                </div>

            </motion.div>
        </motion.div>

    );
}
export default GuestThemedMessage