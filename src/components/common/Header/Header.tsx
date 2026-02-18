import { useAtom } from "jotai";
import styles from "./Header.module.scss";
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { useState } from "react";
import ArrowLeftIcon from "@/assets/icons/arrow_left.svg";
import Menu from "@/components/base/Menu/Menu";
import MenuIcon from "@/assets/icons/menu.svg";
import CloseIcon from "@/assets/icons/close.svg";
import QuitModal from "@/components/common/Header/QuitModal/QuitModal";
import Select from "@/components/base/Select/Select";
import { gameOptionsMeta } from "@/components/gameOptions";
import { useTranslations } from "next-intl";
import Timer, { TimerProps } from "./Timer/Timer";
import SwitchGameModal from "./SwitchGameModal/SwitchGameModal";
import { useSetEmptyData } from "@/store/atoms/setters";

type Props = {
    menu?: {
        options: {
            label: string;
            onClick: () => void;
            disabled?: boolean;
        }[];
    };
    powerUps?: {
        render: React.ReactNode;
    }[];
    timerActive: boolean;
} & TimerProps

const Header = (props: Props) => {
    const [gameData, setGameData] = useAtom(gameAtom);
    const t = useTranslations('Games.Common');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [openQuitModal, setOpenQuitModal] = useState(false);
    const setEmptyData = useSetEmptyData();
    const [openSwitchGameModal, setOpenSwitchGameModal] = useState<
        {
            open: boolean;
            gameType: GameType | null;
        }>({
            open: false,
            gameType: null,
        });

    const handleGoBack = () => {
        if (props.isGameFinished) {
            handleQuit();
        } else {
            setOpenQuitModal(true);
        }
    }

    const handleKeepPlaying = () => {
        setOpenQuitModal(false);
        setOpenSwitchGameModal({
            open: false,
            gameType: null,
        });
    }

    const handleQuit = () => {
        setEmptyData();
    }


    const handleSetSelectedGameType = (value: GameType) => {
        if (props.isGameFinished) {
            setGameData(prev => ({
                ...prev,
                activeGame: value,
            }));
        } else {
            setOpenSwitchGameModal({
                open: true,
                gameType: value,
            });
        }

    }

    const handleSwitchGame = () => {
        setOpenSwitchGameModal({
            open: false,
            gameType: null,
        });

        setGameData(prev => ({
            ...prev,
            activeGame: openSwitchGameModal.gameType,
        }));
    }

    return (
        <>
            <QuitModal
                openModal={openQuitModal}
                onOpenChange={setOpenQuitModal}
                onQuit={handleQuit}
                onKeepPlaying={handleKeepPlaying}
            />
            <SwitchGameModal
                openModal={openSwitchGameModal.open}
                onOpenChange={() => setOpenSwitchGameModal({
                    open: false,
                    gameType: null,
                })}
                onSwitchGame={handleSwitchGame}
                onKeepPlaying={handleKeepPlaying}
            />
            <header className={styles.header}>

                <div className={styles.topic_column}>
                    <button onClick={handleGoBack} className={styles.go_back_button}>
                        <ArrowLeftIcon width={14} height={14} />
                    </button>
                    <p className={styles.topic}>{gameData.topic}</p>
                    <div className={styles.select_game}>
                        <div className={styles.divider} />
                        <Select
                            options={gameOptionsMeta.map(opt => ({
                                ...opt,
                                label: opt.value === GameType.CROSSWORD
                                    ? t('game_name_crossword')
                                    : t('game_name_trivia'),
                            }))}
                            value={gameData.activeGame!}
                            onValueChange={handleSetSelectedGameType}
                        />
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
                        items={props.menu.options}
                    />
                </div>}

            </header>
        </>
    )
}

export default Header;