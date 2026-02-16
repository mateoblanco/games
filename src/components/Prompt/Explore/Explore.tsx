import Pill from "@/components/base/Pill/Pill";
import { TOPICS } from "./Topics";
import { useAtom } from "jotai";
import { gameAtom } from "@/store/atoms/gameAtom";
import styles from './Explore.module.scss';
import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";


const hashString = (value: string) => {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
        hash = (hash << 5) - hash + value.charCodeAt(i);
        hash |= 0;
    }
    return hash >>> 0;
};

const mulberry32 = (seed: number) => {
    let t = seed;
    return () => {
        t = (t + 0x6D2B79F5) | 0;
        let r = Math.imul(t ^ (t >>> 15), 1 | t);
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
};

const getRandomTopics = (count: number, seed: number) => {
    const topics = [...TOPICS];
    const rng = mulberry32(seed);

    for (let i = topics.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        [topics[i], topics[j]] = [topics[j], topics[i]];
    }

    return topics.slice(0, count);
};

const Explore = () => {
    const seedId = useId();
    const [randomTopics, setRandomTopics] = useState(() =>
        getRandomTopics(15, hashString(seedId))
    );
    const [gameData, setGameData] = useAtom(gameAtom);
    const t = useTranslations('Prompt');

    useEffect(() => {
        const seedArray = new Uint32Array(1);
        crypto.getRandomValues(seedArray);
        const seed = seedArray[0];

        const timeoutId = window.setTimeout(() => {
            setRandomTopics(getRandomTopics(10, seed));
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, []);

    const handleTopicClick = (topic: string) => {
        setGameData({ ...gameData, topic });
    }

    return (
        <div className={styles.container}>
            <h2 className={styles.title}>{t('explore_heading')}</h2>
            <div className={styles.topics}>
                {randomTopics.map((topic) => (
                    <Pill
                        key={topic.name.split(" ").join("-")}
                        label={topic.name}
                        onClick={() => handleTopicClick(topic.name)}
                    />
                ))}
            </div>
        </div>
    )
}

export default Explore;