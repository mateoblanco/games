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
import { useSetAtom } from "jotai";
import { triviaDailyAtom } from "@/store/atoms/triviaAtom";
import { crosswordDailyAtom } from "@/store/atoms/crosswordAtom";
import { miniCrosswordDailyAtom } from "@/store/atoms/miniCrosswordAtom";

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
} & TimerProps

const GameHeader = (props: Props) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [openQuitModal, setOpenQuitModal] = useState(false);
    const setEmptyData = useSetEmptyData();
    const { label: dailyGameLabel } = useDailyGameLabel({ gameType: props.gameType });
    const setTriviaDailyData = useSetAtom(triviaDailyAtom);
    const setCrosswordDailyData = useSetAtom(crosswordDailyAtom);
    const setMiniCrosswordDailyData = useSetAtom(miniCrosswordDailyAtom);
   
    const markDailyAsPlayed = () => {
        if (props.gameMode !== "daily") {
            return;
        }

        if (props.gameType === GameType.TRIVIA) {
            setTriviaDailyData((prev) => ({
                ...prev,
                dailyAlreadyPlayed: true,
            }));
            return;
        }

        if (props.gameType === GameType.CROSSWORD) {
            setCrosswordDailyData((prev) => ({
                ...prev,
                dailyAlreadyPlayed: true,
            }));
            return;
        }

        if (props.gameType === GameType.MINI_CROSSWORD) {
            setMiniCrosswordDailyData((prev) => ({
                ...prev,
                dailyAlreadyPlayed: true,
            }));
            return;
        }
    };

    const handleGoBack = () => {
        if (props.isGameFinished) {
            handleQuit();
        } else {
            setOpenQuitModal(true);
        }
    }

    const handleKeepPlaying = () => {
        setOpenQuitModal(false);

    }

    const getResetScope = (): ResetScope => {
        if (props.gameType === GameType.CROSSWORD) {
            return props.gameMode === "daily" ? "crossword-daily" : "crossword-themed";
        }

        if (props.gameType === GameType.MINI_CROSSWORD) {
            return "mini-crossword-daily";
        }

        return props.gameMode;
    };

    const handleQuit = () => {
        props.setStartGame(false);
        setEmptyData(getResetScope());
        markDailyAsPlayed();
        setOpenQuitModal(false);
    }




    return (
        <>
            <QuitModal
                openModal={openQuitModal}
                onOpenChange={setOpenQuitModal}
                onQuit={handleQuit}
                onKeepPlaying={handleKeepPlaying}
            />

            <header className={styles.header}>

                <div className={styles.topic_column}>
                    <button onClick={handleGoBack} className={styles.go_back_button}>
                        <ArrowLeftIcon width={14} height={14} />
                    </button>

                    <div className={styles.topic}>
                        <div className={styles.divider} />
                        {props.gameMode === "daily" ? dailyGameLabel : props.topic}
                    </div>
                </div>



                {((props.timerActive || props.powerUps && props.powerUps.length > 0) && !props.isGameFinished) ?
                    <div className={styles.actions_column}>
                        {props.timerActive && <Timer
                            {...props}
                        />}
                        {props.timerActive && props.powerUps && props.powerUps.length > 0 && <div className={styles.divider} />}
                        {props.powerUps && props.powerUps.length > 0 && <div className={styles.power_ups_container}>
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
                    />
                </div>}

            </header>
        </>
    )
}

export default GameHeader;
