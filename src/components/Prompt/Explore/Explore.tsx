import Pill from "@/components/base/Pill/Pill";
import { TOPICS } from "./Topics";
import { useAtom } from "jotai";
import { gameAtom } from "@/store/atoms/gameAtom";
import styles from './Explore.module.scss';
import { useMemo } from "react";
import { useTranslations } from "next-intl";


const getRandomTopics = (count: number) => {
    return TOPICS.sort(() => Math.random() - 0.5).slice(0, count);
}

const Explore = () => {
    const randomTopics = useMemo(() => getRandomTopics(15), []);
    const [gameData, setGameData] = useAtom(gameAtom);
    const t = useTranslations('Prompt');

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