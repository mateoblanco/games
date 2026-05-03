import { TOPICS } from '@/components/pages/Topics';
import classNames from 'classnames';
import { motion } from 'motion/react';
import { useState } from 'react';
import styles from './RandomTopicButton.module.scss';
// import Popover from '@/components/base/Popover/Popover';

const DIE_FACE_PIPS: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
};

type Props = {
    language: string,
    currentTopic: string,
    onSetTopic: (topic: string) => void,
    ariaLabel: string,
}

const getRandomTopic = (language: string, currentTopic?: string) => {
    if (TOPICS.length === 0) return '';

    const nextTopicPool = TOPICS.filter((topic) => {
        const localizedTopic = language === 'es' ? topic.es : topic.en;
        return localizedTopic !== currentTopic;
    });
    const randomTopicPool = nextTopicPool.length > 0 ? nextTopicPool : TOPICS;
    const randomTopic = randomTopicPool[Math.floor(Math.random() * randomTopicPool.length)];
    if (!randomTopic) return '';

    return language === 'es' ? randomTopic.es : randomTopic.en;
}

const getRandomFace = (currentFace: number) => {
    const faces = Object.keys(DIE_FACE_PIPS)
        .map(Number)
        .filter((face) => face !== currentFace);

    return faces[Math.floor(Math.random() * faces.length)] ?? currentFace;
}

const RandomTopicButton = (props: Props) => {
    const [face, setFace] = useState(6);
    const [rollCount, setRollCount] = useState(0);

    const handleClick = () => {
        const nextTopic = getRandomTopic(props.language, props.currentTopic);
        if (!nextTopic) return;

        props.onSetTopic(nextTopic);
        setFace((currentFace) => getRandomFace(currentFace));
        setRollCount((currentRollCount) => currentRollCount + 1);
    }

    return (
        // <Popover description={props.ariaLabel}>

        <motion.button
            type="button"
            className={styles.button}
            aria-label={props.ariaLabel}
            onClick={handleClick}
            animate={{ rotate: rollCount * 90 }}
            transition={{ type: "spring", duration: 0.35, bounce: 0 }}
        >
            <span className={styles.face} aria-hidden="true">
                {Array.from({ length: 9 }).map((_, index) => (
                    <span
                        key={index}
                        className={classNames(styles.pip, {
                            [styles.visible]: DIE_FACE_PIPS[face].includes(index),
                        })}
                    />
                ))}
            </span>
        </motion.button>
        // </Popover>
    )
}

export default RandomTopicButton;
