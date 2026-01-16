import { useAtomValue } from "jotai";
import styles from "./Header.module.scss";
import { gameAtom } from "@/store/atoms/gameAtom";
import { Timer } from "timer-node";
import { useEffect, useRef, useState } from "react";


const Header = () => {
    const gameData = useAtomValue(gameAtom);

    const timerRef = useRef<Timer | null>(null);
    const [elapsed, setElapsed] = useState({ minutes: 0, seconds: 0 });

    useEffect(() => {
        const timer = new Timer();
        timer.start();
        timerRef.current = timer;

        const intervalId = window.setInterval(() => {
            const time = timer.time();
            setElapsed({ minutes: time.m, seconds: time.s });
        }, 1000);

        return () => {
            window.clearInterval(intervalId);
            timer.stop();
        };
    }, []);


    return (
        <header className={styles.header}>
            <div className={styles.topic_container}>    {gameData.topic} </div>
            <div className={styles.actions}>
                <div className={styles.timer}>
                    {elapsed.minutes}:{String(elapsed.seconds).padStart(2, "0")}
                </div>
            </div>
        </header>
    )
}

export default Header;