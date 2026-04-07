import styles from './TriviaIcon.module.scss';
import QuestionMarkIcon from '@/assets/icons/question_mark.svg';
import { useAtomValue } from 'jotai';
import { uiAtom } from '@/store/atoms/uiAtom';
import { GameType } from '@/store/atoms/common';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

const CARDS = [0, 1, 2, 3, 4];
const CYCLE_INTERVAL = 800;
const CENTER_INDEX = Math.floor(CARDS.length / 2);

const TriviaIcon = () => {
    const { gameActive } = useAtomValue(uiAtom);
    const isHovered = gameActive === GameType.TRIVIA;
    const [activeIndex, setActiveIndex] = useState(CENTER_INDEX);
    const [offset, setOffset] = useState(0);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

    useEffect(() => {
        if (!isHovered) {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            return;
        }

        intervalRef.current = setInterval(() => {
            setActiveIndex(prev => (prev + 1) % CARDS.length);
        }, CYCLE_INTERVAL);

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
                setActiveIndex(CENTER_INDEX);
            }
        };
    }, [isHovered]);

    useEffect(() => {
        const activeEl = cardRefs.current[activeIndex];
        const centerEl = cardRefs.current[CENTER_INDEX];
        if (!activeEl || !centerEl) return;
        const activeCenter = activeEl.offsetLeft + activeEl.offsetWidth / 2;
        const centerCenter = centerEl.offsetLeft + centerEl.offsetWidth / 2;
        setOffset(centerCenter - activeCenter);
    }, [activeIndex]);

    return (
        <div className={styles.container}>
            {CARDS.map((cardId) => (
                <motion.div
                    key={cardId}
                    ref={(el) => { cardRefs.current[cardId] = el; }}
                    className={styles.question_card}
                    animate={{
                        x: offset,
                        scale: activeIndex === cardId ? 1 : 0.8,
                    }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                >
                    <QuestionMarkIcon width={15} />
                </motion.div>
            ))}
        </div>
    )
}

export default TriviaIcon
