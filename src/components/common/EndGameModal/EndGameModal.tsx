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
import StarDecorationIcon from "@/assets/icons/star_deco.svg";
import CircleDecorationIcon from "@/assets/icons/circle_deco.svg";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useUser } from "@/providers/UserProvider";
import CloseIcon from "@/assets/icons/close.svg";
import { AuthSignUpButton } from "@/components/common/AuthRedirectButtons/AuthRedirectButtons";
import CopyIcon from "@/assets/icons/copy.svg";
import CheckIcon from "@/assets/icons/check.svg";
import LeaderBoard from "@/components/public-games/LeaderBoard/LeaderBoard";
import { LeaderboardEntry, PublicGameConfig } from "@/components/public-games/types";
import Switch from "@/components/base/Switch/Switch";

type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
    text: string,
    onCloseButton: {
        label: string,
        onClick: () => void,
    },
    // esto que te lleve a la home del juego que estas.
    onTryAnotherTopicButton: {
        label: string,
        onClick: () => void,
    },
    onPlayAnotherGameButton: {
        label: string,
        onClick: () => void,
    },
    publicLink?: {
        url: string | null,
        onCopy: () => void,
        isPublic: boolean,
        onEnable: () => Promise<void> | void,
        isEnabling?: boolean,
        isLoading?: boolean,
        isCopied?: boolean,
        hasError?: boolean,
    },
    gameType: GameType,
    time?: string,
    powerUpsUsed: number,
    result: string,
    medal: 'gold' | 'silver' | 'bronze' | 'star' | null,
    topic: string,
    difficulty: Difficulty,
    gameMode: GameMode,
    leaderboard?: LeaderboardEntry[],
    publicGameConfig?: PublicGameConfig,
    currentPlayerAttemptId?: string | null,
}

const EndGameModal = (props: Props) => {
    const t = useTranslations('Games.Common.EndGameModal');
    const { isAuthenticated } = useUser();
    const { label: dailyGameLabel, miniDate: dailyGameMiniDate } = useDailyGameLabel({ gameType: props.gameType });
    const wrapperClasses = classNames(styles.wrapper, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });
    const showPublicLeaderboard = props.gameMode === "public"
        && Boolean(props.leaderboard)
        && Boolean(props.publicGameConfig);
    const publicLinkDisabled = Boolean(
        props.publicLink
        && (!props.publicLink.isPublic || props.publicLink.isLoading || props.publicLink.isEnabling || !props.publicLink.url)
    );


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

        let Icon
        switch (props.medal) {
            case 'star':
                Icon = StarMedalIcon;
                break;
            case 'gold':
                Icon = GoldMedalIcon;
                break;
            case 'silver':
                Icon = SilverMedalIcon;
                break;
            case 'bronze':
                Icon = BronzeMedalIcon;
                break;
            default:
                return null;
        }

        return <Icon width={102} height={120} className={styles.medal_icon} />;
    }, [props.medal]);

    {/* si es daily y sos guest te tiene que pedir login */ }
    {/* si es themed y sos guest te tiene que pedir login */ }
    {/* si es public y sos guest te tiene que pedir login */ }
    {/* si es public yte tiene que mostrar el leaderboard */ }
    const renderButtons = () => {
        if (props.gameMode === "daily" && !isAuthenticated) {
            return (
                <>
                    <AuthSignUpButton mode="modal" oauthFlow="redirect">
                        <Button
                            label={t('play_your_own_theme_label')}
                            type="button" 
                            variant={props.gameType}
                            onClick={() => {
                                trackEvent({
                                    eventName: "ClickPlayYourOwnTheme",
                                    gameType: props.gameType,
                                    isGuest: !isAuthenticated,
                                    mode: props.gameMode,
                                })
                            }}
                        />
                    </AuthSignUpButton>
                    <Button
                        label={props.onPlayAnotherGameButton.label}
                        type="button"
                        variant={"secondary"}
                        onClick={() => {
                            trackEvent({
                                eventName: "ClickPlayAnotherGame",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                                mode: props.gameMode,
                            })
                            props.onPlayAnotherGameButton.onClick();
                        }}
                    />
                </>
            )
        } else if (props.gameMode === "daily" && isAuthenticated) {
            return (
                <>
                    <Button
                        label={t('play_your_own_theme_label')}
                        type="button" variant={props.gameType}
                        onClick={() => {
                            props.onTryAnotherTopicButton.onClick();
                            trackEvent({
                                eventName: "ClickTryAnotherTopic",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                                mode: props.gameMode,
                            })
                        }}
                    />
                    <Button
                        label={props.onPlayAnotherGameButton.label}
                        type="button"
                        variant={"secondary"}
                        onClick={() => {
                            trackEvent({
                                eventName: "ClickPlayAnotherGame",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                                mode: props.gameMode,
                            })
                            props.onPlayAnotherGameButton.onClick();
                        }}
                    />
                </>
            )
        } else if (props.gameMode === "public" && !isAuthenticated) {
            return (
                <>
                <AuthSignUpButton mode="modal" oauthFlow="redirect">
                        <Button
                            label={t('play_your_own_theme_label')}
                            type="button" variant={props.gameType}
                            onClick={() => {
                                trackEvent({
                                    eventName: "ClickPlayYourOwnTheme",
                                    gameType: props.gameType,
                                    isGuest: !isAuthenticated,
                                    mode: props.gameMode,
                                })
                            }}
                        />
                    </AuthSignUpButton>
                    <Button
                        label={props.onPlayAnotherGameButton.label}
                        type="button"
                        variant={"secondary"}
                        onClick={() => {
                            trackEvent({
                                eventName: "ClickPlayAnotherGame",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                                mode: props.gameMode,
                            })
                            props.onPlayAnotherGameButton.onClick();
                        }}
                    />
                </>

            )
        } else if (props.gameMode === "public" && isAuthenticated) {
            return (
                <>
                    <Button
                        label={props.onTryAnotherTopicButton.label}
                        type="button" variant={props.gameType}
                        onClick={() => {
                            props.onTryAnotherTopicButton.onClick();
                            trackEvent({
                                eventName: "ClickTryAnotherTopic",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                                mode: props.gameMode,
                            })
                        }}
                    />
                </>

            )
        } else if (props.gameMode === "themed" && !isAuthenticated) {
            return (
                <>
                    <AuthSignUpButton mode="modal" oauthFlow="redirect">
                        <Button
                            label={t('play_your_own_theme_label')}
                            type="button" variant={props.gameType}
                            onClick={() => {
                                trackEvent({
                                    eventName: "ClickPlayYourOwnTheme",
                                    gameType: props.gameType,
                                    isGuest: !isAuthenticated,
                                    mode: props.gameMode,
                                })
                            }}
                        />
                    </AuthSignUpButton>

                    <Button
                        label={props.onPlayAnotherGameButton.label}
                        type="button"
                        variant="secondary"
                        onClick={() => {
                            props.onPlayAnotherGameButton.onClick();
                            trackEvent({
                                eventName: "ClickPlayAnotherGame",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                                mode: props.gameMode,
                            })
                        }}
                    />
                </>

            )
        } else if (props.gameMode === "themed" && isAuthenticated) {
            return (
                <>
                    <Button
                        label={props.onTryAnotherTopicButton.label}
                        type="button" variant={props.gameType}
                        onClick={() => {
                            props.onTryAnotherTopicButton.onClick();
                            trackEvent({
                                eventName: "ClickTryAnotherTopic",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                                mode: props.gameMode,
                            })
                        }}
                    />
                    <Button
                        label={props.onPlayAnotherGameButton.label}
                        type="button"
                        variant="secondary"
                        onClick={() => {
                            props.onPlayAnotherGameButton.onClick();
                            trackEvent({
                                eventName: "ClickPlayAnotherGame",
                                gameType: props.gameType,
                                isGuest: !isAuthenticated,
                                mode: props.gameMode,
                            })
                        }}
                    />
                </>
            )
        } else {
            return null
        }

    }


    return (
        <Modal
            open={props.openModal}
            onOpenChange={props.onOpenChange}
            withoutBorder={true}
            scrollable={showPublicLeaderboard}
        >
            <div className={wrapperClasses}>
                <div className={headingClasses}>
                    <div className={styles.close_button}>
                        <Button ariaLabel={"Close"} icon={<CloseIcon width={14} height={14} />} onClick={() => props.onOpenChange(false)} type="button" variant="ghost" />
                    </div>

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
                                transition={{ duration: 0.2, delay: 0.2 }}
                                style={{ position: "relative" }}
                            >
                                {MedalIcon}
                                <motion.span className={styles.deco} style={{ top: "20%", left: "-30%" }}
                                    initial={{ opacity: 0, scale: 0.5 }}
                                    animate={{ opacity: [0.8, 1, 0.8], scale: [0.8, 1.2, 0.8], rotate: [0, 10, 0] }}
                                    exit={{ opacity: 0, scale: 0.5 }}
                                    transition={{ repeat: Infinity, duration: 3, ease: "easeInOut", delay: 0.2 }}
                                >
                                    <StarDecorationIcon width={16} height={16} />
                                </motion.span>
                                <motion.span className={styles.deco} style={{ bottom: "20%", left: "-20%" }}
                                    initial={{ opacity: 0, scale: 0.5 }}
                                    animate={{ opacity: [0.8, 1, 0.8], scale: [1, 1.3, 1] }}
                                    exit={{ opacity: 0, scale: 0.5 }}
                                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                                >
                                    <CircleDecorationIcon width={8} height={8} />
                                </motion.span>
                                <motion.span className={styles.deco} style={{ bottom: "10%", right: "-20%" }}
                                    initial={{ opacity: 0, scale: 0.5 }}
                                    animate={{ opacity: [0.8, 1, 0.8], scale: [0.9, 1.3, 0.9], rotate: [0, -10, 0] }}
                                    exit={{ opacity: 0, scale: 0.5 }}
                                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut", delay: 0.4 }}
                                >
                                    <StarDecorationIcon width={16} height={16} />

                                </motion.span>
                                <motion.span className={styles.deco} style={{ top: "10%", right: "-35%" }}
                                    initial={{ opacity: 0, scale: 0.5 }}
                                    animate={{ opacity: [0.6, 1, 0.6], scale: [0.8, 1.2, 0.8] }}
                                    exit={{ opacity: 0, scale: 0.5 }}
                                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut", delay: 0.8 }}
                                >
                                    <CircleDecorationIcon width={10} height={10} />
                                </motion.span>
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
                    {props.publicLink && (
                        <div className={styles.public_link_container}>
                            {/* <p className={styles.public_link_title}>{t('public_link_title')}</p>
                            <p className={styles.public_link_subtitle}>{t('public_link_subtitle')}</p> */}
                            <div className={styles.public_link_toggle}>
                                <Switch
                                    label={t('public_link_title')}
                                    checked={props.publicLink.isPublic}
                                    labelPosition="left"
                                    onChange={(checked) => {
                                        if (checked && !props.publicLink!.isPublic) {
                                            void props.publicLink!.onEnable();
                                        }
                                    }}
                                    disabled={Boolean(
                                        props.publicLink.isLoading
                                        || props.publicLink.isEnabling
                                        || props.publicLink.isPublic
                                        || !props.publicLink.url
                                    )}
                                />
                                <p className={styles.public_link_helper}>
                                    {props.publicLink.isPublic
                                        ? t('public_link_helper_label')
                                        : t('public_link_subtitle')}
                                </p>
                                {/* {props.publicLink.hasError && (
                                    <p className={styles.public_link_error}>{t('public_link_error_label')}</p>
                                )} */}
                            </div>
                            <div className={classNames(styles.public_link_row, {
                                [styles.public_link_row_disabled]: publicLinkDisabled,
                            })}>
                                <input
                                    className={styles.public_link_value}
                                    readOnly
                                    disabled={publicLinkDisabled}
                                    aria-label={"Public link"}
                                    value={props.publicLink.url ?? (props.publicLink.isLoading ? t('public_link_loading_label') : "")}
                                     />

                                <Button
                                    type="button"
                                    variant="ghost"
                                    ariaLabel={props.publicLink.isCopied ? t('link_copied_label') : t('copy_link_label')}
                                    icon={props.publicLink.isCopied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
                                    onClick={() => {
                                        props.publicLink!.onCopy();
                                        trackEvent({
                                            eventName: "CopyGameLink",
                                            gameType: props.gameType,
                                            isGuest: !isAuthenticated,
                                        })
                                    }}
                                    isLoading={Boolean(props.publicLink.isLoading || props.publicLink.isEnabling)}
                                    disabled={publicLinkDisabled}
                                />
                            </div>
                        </div>
                    )}
                    {showPublicLeaderboard && props.leaderboard && props.publicGameConfig && (
                        <div className={styles.leaderboard_section}>
                            <LeaderBoard
                                leaderboard={props.leaderboard}
                                gameType={props.gameType}
                                gameConfig={props.publicGameConfig}
                                currentPlayerAttemptId={props.currentPlayerAttemptId}
                            />
                        </div>
                    )}
                </div>


                <div className={styles.modal_actions}>
                    {renderButtons()}
                </div>
            </div>
        </Modal>
    )
}

export default EndGameModal;
