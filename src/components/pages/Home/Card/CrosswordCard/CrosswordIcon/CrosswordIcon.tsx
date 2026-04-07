import classNames from 'classnames';
import styles from './CrosswordIcon.module.scss';
import { useAtomValue } from 'jotai';
import { uiAtom } from '@/store/atoms/uiAtom';
import { GameType } from '@/store/atoms/common';
import { CSSProperties, useEffect, useRef, useState } from 'react';

const PATTERNS: { active: Set<number>; blocked: Set<number> }[] = [
    { active: new Set([3, 4, 5]), blocked: new Set([2, 6]) },
    { active: new Set([7, 8]), blocked: new Set([2, 6]) },
    { active: new Set([1, 4, 7]), blocked: new Set([2, 6]) },
    { active: new Set([0, 3]), blocked: new Set([2, 6]) },
];


const CYCLE_INTERVAL = 800;

const CrosswordIcon = () => {
    const { gameActive } = useAtomValue(uiAtom);
    const isHovered = gameActive === GameType.CROSSWORD;
    const [patternIndex, setPatternIndex] = useState(0);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        if (!isHovered) {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            return;
        }

        intervalRef.current = setInterval(() => {
            setPatternIndex(prev => (prev + 1) % PATTERNS.length);
        }, CYCLE_INTERVAL);

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [isHovered]);

    const { active, blocked } = PATTERNS[patternIndex];
    const sortedActiveIndices = Array.from(active).sort((a, b) => a - b);

    return (
        <div className={styles.container} key={patternIndex}>
            {Array.from({ length: 9 }, (_, i) => (
                <span
                    key={i}
                    className={classNames(styles.cell, {
                        [styles.blocked]: blocked.has(i),
                        [styles.active]: active.has(i),
                    })}
                    {...active.has(i) && {
                        style: {
                            '--delay': `${(sortedActiveIndices.indexOf(i) % 3) * 0.1}s`,
                        } as CSSProperties,
                    }}
                />
            ))}
        </div>
    )
}

export default CrosswordIcon
