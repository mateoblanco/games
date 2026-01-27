import { useEffect, useRef } from "react";
import styles from "./Time.module.scss";

type Props = {
    isGameFinished: boolean;
    setTime: (time: { minutes: number, seconds: number }) => void;
    time: { minutes: number, seconds: number } | null;
}

const Timer = (props: Props) => {
    const { isGameFinished, setTime, time } = props;
    const lastEmittedRef = useRef<{ minutes: number; seconds: number } | null>(null);
    const elapsedRef = useRef<number>(time ? time.minutes * 60 + time.seconds : 0);
    const timeMinutes = time?.minutes;
    const timeSeconds = time?.seconds;

    useEffect(() => {
        if (isGameFinished) {
            return;
        }
        const intervalId = window.setInterval(() => {
            elapsedRef.current += 1;
            const minutes = Math.floor(elapsedRef.current / 60);
            const seconds = elapsedRef.current % 60;
            lastEmittedRef.current = { minutes, seconds };
            setTime({ minutes, seconds });
        }, 1000);

        return () => window.clearInterval(intervalId);
    }, [isGameFinished, setTime]);

    useEffect(() => {
        if (timeMinutes === undefined || timeSeconds === undefined) {
            return;
        }
        const lastEmitted = lastEmittedRef.current;
        if (lastEmitted && lastEmitted.minutes === timeMinutes && lastEmitted.seconds === timeSeconds) {
            return;
        }
        elapsedRef.current = timeMinutes * 60 + timeSeconds;
    }, [timeMinutes, timeSeconds]);

    return (
        <div className={styles.timer}>
            {String(time?.minutes ?? 0).padStart(2, "0")}:{String(time?.seconds ?? 0).padStart(2, "0")}
        </div>
    )
}

export default Timer;