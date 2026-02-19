import { useEffect, useRef, useState } from "react";
import styles from "./Timer.module.scss";
import ClockIcon from "@/assets/icons/clock.svg";
import TimerIcon from "@/assets/icons/timer.svg";
import classNames from "classnames";
import { TimerMode } from "@/store/atoms/common";



export type TimerProps = {
    isGameFinished: boolean;
} & (
        {
            mode: TimerMode.STOPWATCH;
            setTime: (time: { minutes: number, seconds: number }) => void;
            initialTime: { minutes: number, seconds: number };
        } | {
            mode: TimerMode.COUNTDOWN;
            onResetTimer: () => void;
            timeLimit: { minutes: number, seconds: number };
            resetKey?: number;
        }
    )

type TimeValue = { minutes: number; seconds: number };

const toTimeValue = (totalSeconds: number): TimeValue => ({
    minutes: Math.floor(totalSeconds / 60),
    seconds: totalSeconds % 60,
});

const formatTime = (time: TimeValue) =>
    `${String(time.minutes).padStart(2, "0")}:${String(time.seconds).padStart(2, "0")}`;

type UseStopwatchProps = {
    isGameFinished: boolean;
    initialTime: TimeValue;
    onPersist: (time: TimeValue) => void;
};

const useStopwatch = ({ isGameFinished, initialTime, onPersist }: UseStopwatchProps) => {
    const initialSeconds = initialTime.minutes * 60 + initialTime.seconds;
    const elapsedRef = useRef<number>(initialSeconds);
    const [displayTime, setDisplayTime] = useState<TimeValue>(() => toTimeValue(initialSeconds));

    useEffect(() => {
        if (isGameFinished) {
            return;
        }
        const intervalId = window.setInterval(() => {
            elapsedRef.current += 1;
            setDisplayTime(toTimeValue(elapsedRef.current));
        }, 1000);

        return () => window.clearInterval(intervalId);
    }, [isGameFinished]);

    useEffect(() => {
        if (!isGameFinished) {
            return;
        }
        onPersist(toTimeValue(elapsedRef.current));
    }, [isGameFinished, onPersist]);

    useEffect(() => {
        return () => {
            onPersist(toTimeValue(elapsedRef.current));
        };
    }, [onPersist]);

    return displayTime;
};

type UseCountdownProps = {
    isGameFinished: boolean;
    timeLimit: TimeValue;
    onReset: () => void;
};

const useCountdown = ({ isGameFinished, timeLimit, onReset }: UseCountdownProps) => {
    const timeLimitSeconds = timeLimit.minutes * 60 + timeLimit.seconds;
    const elapsedRef = useRef<number>(timeLimitSeconds);
    const isGameFinishedRef = useRef(isGameFinished);
    const [displayTime, setDisplayTime] = useState<TimeValue>(() => toTimeValue(timeLimitSeconds));

    useEffect(() => {
        isGameFinishedRef.current = isGameFinished;
    }, [isGameFinished]);

    useEffect(() => {
        if (isGameFinished) {
            return;
        }
        const intervalId = window.setInterval(() => {
            if (isGameFinishedRef.current) {
                window.clearInterval(intervalId);
                return;
            }
            const nextSeconds = elapsedRef.current - 1;
            if (nextSeconds <= 0) {
                setDisplayTime({ minutes: 0, seconds: 0 });
                onReset();
                elapsedRef.current = timeLimitSeconds;
                return;
            }
            elapsedRef.current = nextSeconds;
            setDisplayTime(toTimeValue(elapsedRef.current));
        }, 1000);

        return () => window.clearInterval(intervalId);
    }, [isGameFinished, onReset, timeLimitSeconds]);

    return displayTime;
};

type StopwatchDisplayProps = {
    isGameFinished: boolean;
    initialTime: TimeValue;
    onPersist: (time: TimeValue) => void;
};

const StopwatchDisplay = ({ isGameFinished, initialTime, onPersist }: StopwatchDisplayProps) => {
    const displayTime = useStopwatch({ isGameFinished, initialTime, onPersist });
    return (
        <div className={styles.timerDisplay}>
            <ClockIcon width={16} height={16} />
            <span>{formatTime(displayTime)}</span>
        </div>
    );
};

type CountdownDisplayProps = {
    isGameFinished: boolean;
    timeLimit: TimeValue;
    onReset: () => void;
};

const CountdownDisplay = ({ isGameFinished, timeLimit, onReset }: CountdownDisplayProps) => {
    const displayTime = useCountdown({ isGameFinished, timeLimit, onReset });
    const classes = classNames(styles.timerDisplay,{
        [styles.hurryUp]: displayTime.minutes === 0 && displayTime.seconds <= 3,
    });
    return (
        <div className={classes}>
            <TimerIcon width={16} height={16} />
            <span>{formatTime(displayTime)}</span>
        </div>
    );
};

const Timer = (props: TimerProps) => {
    const isCountdown = props.mode === TimerMode.COUNTDOWN;

    return (
        <>
            {isCountdown ? (
                <CountdownDisplay
                    key={`${props.timeLimit.minutes}:${props.timeLimit.seconds}:${props.resetKey ?? 0}`}
                    isGameFinished={props.isGameFinished}
                    timeLimit={props.timeLimit}
                    onReset={props.onResetTimer}
                />
            ) : (
                <StopwatchDisplay
                    key={`${props.initialTime.minutes}:${props.initialTime.seconds}`}
                    isGameFinished={props.isGameFinished}
                    initialTime={props.initialTime}
                    onPersist={props.setTime}
                />
            )}
        </>
    )
}

export default Timer;