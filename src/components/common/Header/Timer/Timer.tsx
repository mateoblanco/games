import { useEffect, useRef, useState } from "react";
import styles from "./Time.module.scss";

type Props = {
    isGameFinished: boolean;
    setTime: (time: { minutes: number, seconds: number }) => void;
    time: { minutes: number, seconds: number } | null;
}

const Timer = (props: Props) => {
    const { isGameFinished, setTime, time } = props;
    const elapsedRef = useRef<number>(time ? time.minutes * 60 + time.seconds : 0);
    const [displayTime, setDisplayTime] = useState<{ minutes: number; seconds: number }>(
        time ? { minutes: time.minutes, seconds: time.seconds } : { minutes: 0, seconds: 0 },
    );

    useEffect(() => {
        if (isGameFinished) {
            return;
        }
        const intervalId = window.setInterval(() => {
            elapsedRef.current += 1;
            const minutes = Math.floor(elapsedRef.current / 60);
            const seconds = elapsedRef.current % 60;
            setDisplayTime({ minutes, seconds });
        }, 1000);

        return () => window.clearInterval(intervalId);
    }, [isGameFinished]);

    useEffect(() => {
        if (!isGameFinished) {
            return;
        }
        const minutes = Math.floor(elapsedRef.current / 60);
        const seconds = elapsedRef.current % 60;
        setTime({ minutes, seconds });
    }, [isGameFinished, setTime]);

    useEffect(() => {
        return () => {
            const minutes = Math.floor(elapsedRef.current / 60);
            const seconds = elapsedRef.current % 60;
            setTime({ minutes, seconds });
        };
    }, [setTime]);

    return (
        <div className={styles.timer}>
            {String(displayTime.minutes).padStart(2, "0")}:{String(displayTime.seconds).padStart(2, "0")}
        </div>
    )
}

export default Timer;