import { useAtom, } from "jotai";
import styles from "./Header.module.scss";
import { emptyGameData, gameAtom } from "@/store/atoms/gameAtom";
import { Timer } from "timer-node";
import { useEffect, useRef, useState } from "react";
import ArrowLeftIcon from "@/assets/icons/arrow_left.svg";
import { useTranslations } from "next-intl";
import GoBackModal from "@/components/common/GoBackModal/GoBackModal";
import { emptyTriviaData, triviaAtom } from "@/store/atoms/triviaAtom";


const Header = () => {
    const [gameData, setGameData] = useAtom(gameAtom);

    const timerRef = useRef<Timer | null>(null);
    const [elapsed, setElapsed] = useState({ minutes: 0, seconds: 0 });
    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const [openGoBackModal, setOpenGoBackModal] = useState(false);

    useEffect(() => {
        if (triviaData.finishedGame) {
            setTriviaData(prev => ({
                ...prev,
                finishedGameTime: `${String(elapsed.minutes).padStart(2, "0")}:${String(elapsed.seconds).padStart(2, "0")}`,
            }));
        }
    }, [elapsed.minutes, elapsed.seconds, setTriviaData, triviaData.finishedGame]);

    useEffect(() => {
        const timer = new Timer();
        timer.start();
        timerRef.current = timer;

        const intervalId = window.setInterval(() => {
            if (triviaData.finishedGame) {
                timer.stop();
                return;
            }
            const time = timer.time();
            setElapsed({ minutes: time.m, seconds: time.s });
        }, 1000);

        return () => {
            window.clearInterval(intervalId);
            timer.stop();
        };
    }, [triviaData.finishedGame,]);

    const handleGoBack = () => {
        if(triviaData.finishedGame) {
            handleQuit();
        }else{
            setOpenGoBackModal(true);
        }
    }

    const handleContinue = () => {
        setOpenGoBackModal(false);
    }

    const handleQuit = () => {
        setGameData(emptyGameData);
        setTriviaData(emptyTriviaData);
    }

    return (
        <>
            <GoBackModal
                openModal={openGoBackModal}
                onOpenChange={setOpenGoBackModal}
                onQuit={handleQuit}
                onContinue={handleContinue}
            />
            <header className={styles.header}>
                <div className={styles.topic_container}>
                    <button onClick={handleGoBack}>
                        <ArrowLeftIcon width={16} height={16} />
                    </button>
                    <p className={styles.topic}>{gameData.topic}</p>
                </div>

                {/* <div className={styles.actions}>
                    <div className={styles.timer}>
                        {elapsed.minutes}:{String(elapsed.seconds).padStart(2, "0")}
                    </div>
                    <div className={styles.menu}>
                        <Menu
                            ref={menuRef}
                            onOpenChange={setIsMenuOpen}
                            trigger={isMenuOpen
                                ? <CloseIcon width={15} height={12} />
                                : <MenuIcon width={15} height={12} />}
                            items={[
                                {
                                    label: t('clear_label'),
                                    onClick: handleClear,
                                    disabled: Boolean(crosswordData.finishedGame),
                                },
                                {
                                    label: t('reveal_label'),
                                    onClick: handleReveal,
                                    disabled: Boolean(crosswordData.finishedGame),
                                }
                            ]}
                        />
                    </div>
                </div> */}
            </header>
        </>
    )
}

export default Header;