import { useAtomValue } from "jotai";
import styles from "./GameHeader.module.scss";
import { useState } from "react";
import ArrowLeftIcon from "@/assets/icons/arrow_left.svg";
import Menu, { MenuItemSection } from "@/components/base/Menu/Menu";
import MenuIcon from "@/assets/icons/menu.svg";
import CloseIcon from "@/assets/icons/close.svg";
import QuitModal from "@/components/common/GameHeader/QuitModal/QuitModal";
import Timer, { TimerProps } from "./Timer/Timer";
import { useSetEmptyData } from "@/store/atoms/setters";

type Props = {
    menu?: {
        itemsSections: MenuItemSection[];
    };
    powerUps?: {
        render: React.ReactNode;
    }[];
    timerActive: boolean;
    setStartGame: (start: boolean) => void;
    topic: string;
} & TimerProps

const GameHeader = (props: Props) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [openQuitModal, setOpenQuitModal] = useState(false);
    const setEmptyData = useSetEmptyData();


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

    const handleQuit = () => {
        props.setStartGame(false);
        setEmptyData();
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
                        {props.topic}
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