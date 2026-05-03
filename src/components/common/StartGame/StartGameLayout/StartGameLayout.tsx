import Button from "@/components/base/Button/Button";
import { GameConfig, GameType } from "@/store/atoms/common";
import styles from "./StartGameLayout.module.scss";
import { useTranslations } from "next-intl";
import { motion } from "motion/react";
import classNames from "classnames";
import Loading from "./Loading/Loading";
import LoadingGrid from "./LoadingGrid";
import { Difficulty } from "@/server/logic/types";
import StartGameConfig from "./StartGameConfig/StartGameConfig";
import CloseIcon from "@/assets/icons/close.svg";

type Props = {
    gameType: GameType;
    isLoading: boolean;
    isStarting?: boolean;
    gameConfig: GameConfig;
    difficulty?: Difficulty;
    language: string;
    title: string;
    subtitle?: string;
    onStart: () => void;
    onCancel: () => void;
    onConfigChange: (config: GameConfig) => void;
    starterGame?:boolean,
} & ({
    dailyGame: true,
    dailyStatusLoaded: boolean;
} | {
    dailyGame: false,
});

const StartGameLayout = (props: Props) => {
    const t = useTranslations('Games.Common.StartGame');

    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
        // [styles.loading]: props.isLoading,
    });

    const containerLayoutId = props.dailyGame
        ? 'daily-to-start-game'
        : props.starterGame
            ? 'on-boarding-games'
            : 'prompt-to-start-game';
    const containerInnerLayoutId = props.dailyGame
        ? 'daily-to-start-game-inner'
        : props.starterGame
            ? 'on-boarding-games-inner'
            : 'prompt-to-start-game-inner';

    return (

        <motion.div
            layoutId={containerLayoutId}
            className={containerClassName}
            style={{ borderRadius: 24 }}
        >
            {props.isLoading && <motion.div style={{
                borderRadius: 24,
            }}
                animate={{
                    opacity: 1,
                }}
                exit={{
                    opacity: 0,
                }}
                initial={{
                    opacity: 0,
                }}
                transition={{
                    delay: 0.2,
                }}
            ><LoadingGrid gameType={props.gameType} />
            </motion.div>}
            <motion.div key="inner-container" className={classNames(styles.inner_container, {
                [styles.crossword]: props.gameType === GameType.CROSSWORD,
                [styles.trivia]: props.gameType === GameType.TRIVIA,
                [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
            })} layoutId={containerInnerLayoutId} style={{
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

                <motion.div key="game-header" className={styles.game_header}>
                    <div className={styles.title_container}>
                        <h2 className={styles.title}>{props.title}</h2>
                        {props.subtitle && <p className={styles.subtitle}>{props.subtitle}</p>}
                    </div>
                    <Button ariaLabel={"Close"} icon={<CloseIcon width={14} height={14} />} onClick={props.onCancel} type="button" variant="ghost" disabled={props.isStarting} />
                </motion.div>

                <motion.div key="game-container" className={styles.game_container}>
                    <StartGameConfig
                        gameType={props.gameType}
                        difficulty={props.difficulty}
                        gameConfig={props.gameConfig}
                        isLoading={props.isLoading}
                        isStarting={props.isStarting}
                        allowConfigWhileLoading={!props.starterGame}
                        onConfigChange={props.onConfigChange}
                        language={props.language}
                        gameMode={props.dailyGame ? "daily" : "themed"}
                    />
                </motion.div>

                <motion.div key="actions-section" className={styles.actions_section}>
                    {props.isLoading && !props.dailyGame && <Loading key={props.gameType} gameType={props.gameType} />}
                    {props.isLoading && props.dailyGame && <Loading key={props.gameType} gameType={props.gameType} dailyGame={true} />}
                    {!props.isLoading && <Button type="button" label={t('play_label')} onClick={props.onStart} variant={props.gameType} disabled={props.isStarting} isLoading={props.isStarting} fullWidth={true} />}
                </motion.div>
                <motion.p className={styles.disclaimer}>{t('disclaimer')}</motion.p>
            </motion.div>

        </motion.div>

    );
}
export default StartGameLayout
