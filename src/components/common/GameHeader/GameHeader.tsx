import styles from "./GameHeader.module.scss";
import { useMemo, useState } from "react";
import ArrowLeftIcon from "@/assets/icons/arrow_left.svg";
import Menu, { MenuItemSection } from "@/components/base/Menu/Menu";
import MenuIcon from "@/assets/icons/menu.svg";
import CloseIcon from "@/assets/icons/close.svg";
import QuitModal from "@/components/common/GameHeader/QuitModal/QuitModal";
import ShareModal from "@/components/common/GameHeader/ShareModal/ShareModal";
import Timer, { TimerProps } from "./Timer/Timer";
import { ResetScope, useSetEmptyData } from "@/store/atoms/setters";
import { GameMode, GameType } from "@/store/atoms/common";
import useDailyGameLabel from "../helpers/useDailyGameLabel";
import Button from "@/components/base/Button/Button";
import { CrosswordScoreSnapshot } from "@/store/atoms/commonCrossword";
import { TriviaScoreSnapshot } from "@/store/atoms/triviaAtom";
import GoldMedalIcon from "@/assets/icons/gold_medal.svg";
import SilverMedalIcon from "@/assets/icons/silver_medal.svg";
import BronzeMedalIcon from "@/assets/icons/bronze_medal.svg";
import StarMedalIcon from "@/assets/icons/star_medal.svg";
import TimeIcon from "@/assets/icons/time_insight.svg";
import ResultIcon from "@/assets/icons/result_insight.svg";
import PointsIcon from "@/assets/icons/points_insight.svg";
import classNames from "classnames";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useUser } from "@/providers/UserProvider";
import { useTranslations } from "next-intl";

type Props = {
    menu?: {
        itemsSections: MenuItemSection[];
    };
    gameMode: GameMode;
    powerUps?: {
        render: React.ReactNode;
    }[];
    timerActive: boolean;
    setStartGame: (start: boolean) => void;
    topic: string;
    gameType: GameType;
    onQuit?: () => Promise<void> | void;
    disableNavigation?: boolean;
    disableMenu?: boolean;
    disablePowerUps?: boolean;
    scoreSnapshot?: TriviaScoreSnapshot | CrosswordScoreSnapshot;
    timeSnapshot?: string;
    otherActions?: React.ReactNode;
    publicLink?: {
        url: string | null,
        onCopy: () => void,
        isPublic: boolean,
        onEnable?: () => Promise<void> | void,
        isEnabling?: boolean,
        isLoading?: boolean,
        isCopied?: boolean,
        hasError?: boolean,
    },
} & TimerProps

const GameHeader = (props: Props) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [openQuitModal, setOpenQuitModal] = useState(false);
    const [openShareModal, setOpenShareModal] = useState(false);
    const [isQuitting, setIsQuitting] = useState(false);
    const tHeader = useTranslations('Games.Common.Header');
    const setEmptyData = useSetEmptyData();
    const { label: dailyGameLabel, miniDate: dailyGameMiniDate } = useDailyGameLabel({ gameType: props.gameType });
    const { isAuthenticated } = useUser();

    const handleGoBack = () => {
        if (props.disableNavigation) {
            return;
        }

        if (props.isGameFinished) {
            void handleQuit();
        } else {
            setOpenQuitModal(true);
        }
    }

    const handleKeepPlaying = () => {
        if (isQuitting) {
            return;
        }
        setOpenQuitModal(false);

    }

    const handleQuitModalOpenChange = (open: boolean) => {
        if (isQuitting && !open) {
            return;
        }
        setOpenQuitModal(open);
    };

    const getResetScope = (): ResetScope => {
        if (props.gameType === GameType.CROSSWORD) {
            if (props.gameMode === "daily") {
                return "crossword-daily";
            }
            if (props.gameMode === "public") {
                return "crossword-public";
            }
            return "crossword-themed";
        }

        if (props.gameType === GameType.MINI_CROSSWORD) {
            return "mini-crossword-daily";
        }

        return props.gameMode;
    };

    const handleQuit = async () => {
        if (isQuitting) {
            return;
        }

        setIsQuitting(true);

        try {
            if (props.onQuit) {
                try {
                    trackEvent({
                        eventName: "ClickQuitGame",
                        gameType: props.gameType,
                        isGuest: !isAuthenticated,
                        mode: props.gameMode,
                    })
                    await props.onQuit();
                } catch {
                    return;
                }
            } else {
                props.setStartGame(false);
            }

            setEmptyData(getResetScope());
            setOpenQuitModal(false);
        } finally {
            setIsQuitting(false);
        }
    }

    const MedalIcon = useMemo(() => {

        let Icon
        switch (props.scoreSnapshot?.medal) {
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

        return <Icon width={16} height={22} className={styles.medal_icon} />;
    }, [props.scoreSnapshot?.medal]);


    return (
        <>
            <QuitModal
                openModal={openQuitModal}
                onOpenChange={handleQuitModalOpenChange}
                onQuit={handleQuit}
                onKeepPlaying={handleKeepPlaying}
                isQuitting={isQuitting}
            />
            {props.publicLink && props.isGameFinished && (
                <ShareModal
                    openModal={openShareModal}
                    onOpenChange={setOpenShareModal}
                    gameType={props.gameType}
                    publicLink={props.publicLink}
                />
            )}

            <header className={styles.header}>

                <div className={styles.topic_column}>
                    <Button
                        icon={<ArrowLeftIcon width={14} height={14} />}
                        ariaLabel={"Go back"}
                        onClick={handleGoBack}
                        type="button"
                        variant="ghost"
                        disabled={props.disableNavigation}
                    />

                    <div className={styles.topic}>
                        <div className={styles.divider} />
                        {props.gameMode === "daily" ? `${dailyGameLabel} - ${dailyGameMiniDate}` : props.topic}
                    </div>
                </div>


                {((props.timerActive || props.powerUps && props.powerUps.length > 0) && !props.isGameFinished) ?
                    <div className={styles.actions_column}>
                        {props.timerActive && <Timer
                            {...props}
                        />}
                        {props.timerActive && props.powerUps && props.powerUps.length > 0 && <div className={styles.divider} />}
                        {props.powerUps && props.powerUps.length > 0 && <div className={styles.power_ups_container} data-disabled={props.disablePowerUps || undefined}>
                            {props.powerUps?.map((powerUp) => (
                                powerUp.render
                            ))}
                        </div>}

                    </div>
                    : props.scoreSnapshot && props.isGameFinished ? <div className={styles.score_column}>
                        {props.scoreSnapshot.medal && <div className={styles.score_item}>
                            {MedalIcon}
                        </div>}
                        {props.scoreSnapshot.medal && <div className={styles.divider} />}
                        <div className={styles.score_item}>
                            <ResultIcon width={16} height={16} />
                            <p className={classNames(styles.score_value, styles.result)}>{props.scoreSnapshot.result}</p>
                        </div>
                        <div className={styles.divider} />
                        <div className={styles.score_item}>
                            <PointsIcon width={16} height={16} />
                            <p className={classNames(styles.score_value, styles.points)}>{props.scoreSnapshot.powerUpsUsed}</p>
                        </div>
                        {props.timeSnapshot && <div className={styles.divider} />}
                        {props.timeSnapshot && <div className={styles.score_item}>
                            <TimeIcon width={16} height={16} />
                            <p className={classNames(styles.score_value, styles.time)}>{props.timeSnapshot}</p>
                        </div>}
                    </div>
                        : <div />}

                {props.menu && <div className={styles.menu_column}>
                    {props.publicLink && props.isGameFinished && (
                        <>
                            <Button
                                label={tHeader('share_label')}
                                type="button"
                                variant="secondary"
                                onClick={() => setOpenShareModal(true)}
                            />
                            <div className={styles.divider} />
                        </>
                    )}
                    {props.otherActions && !props.isGameFinished && <div >
                        {props.otherActions}
                    </div>}
                    {props.otherActions && !props.isGameFinished && <div className={styles.divider} />}
                    <Menu
                        onOpenChange={setIsMenuOpen}
                        trigger={isMenuOpen
                            ? <CloseIcon width={15} height={12} />
                            : <MenuIcon width={15} height={12} />}
                        itemsSections={props.menu!.itemsSections}
                        disabled={props.disableMenu}
                    />
                </div>}

            </header>
        </>
    )
}

export default GameHeader;
