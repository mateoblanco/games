import styles from "./GameHeader.module.scss";
import { useState } from "react";
import ArrowLeftIcon from "@/assets/icons/arrow_left.svg";
import Menu, { MenuItemSection } from "@/components/base/Menu/Menu";
import MenuIcon from "@/assets/icons/menu.svg";
import CloseIcon from "@/assets/icons/close.svg";
import QuitModal from "@/components/common/GameHeader/QuitModal/QuitModal";
import Timer, { TimerProps } from "./Timer/Timer";
import { ResetScope, useSetEmptyData } from "@/store/atoms/setters";
import { GameMode, GameType } from "@/store/atoms/common";
import useDailyGameLabel from "../helpers/useDailyGameLabel";
import Button from "@/components/base/Button/Button";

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
} & TimerProps

const GameHeader = (props: Props) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [openQuitModal, setOpenQuitModal] = useState(false);
    const [isQuitting, setIsQuitting] = useState(false);
    const setEmptyData = useSetEmptyData();
    const { label: dailyGameLabel, miniDate: dailyGameMiniDate } = useDailyGameLabel({ gameType: props.gameType });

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
            return props.gameMode === "daily" ? "crossword-daily" : "crossword-themed";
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




    return (
        <>
            <QuitModal
                openModal={openQuitModal}
                onOpenChange={handleQuitModalOpenChange}
                onQuit={handleQuit}
                onKeepPlaying={handleKeepPlaying}
                isQuitting={isQuitting}
            />

            <header className={styles.header}>

                <div className={styles.topic_column}>
                <Button
                    icon={<ArrowLeftIcon width={14} height={14} />}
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
                    : <div></div>}

                {props.menu && <div className={styles.menu_column}>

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
