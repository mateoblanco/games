import Pill from "@/components/base/Pill/Pill";
import styles from './Explore.module.scss';
import { useTranslations } from "next-intl";

type Props = {
    exploreTopics: string[] | null,
    homeTopicsLoaded: boolean,
    onTopicClick: (topic: string) => void,
}

const Explore = (props: Props) => {
    const t = useTranslations('Prompt');
    const topicsToRender = props.homeTopicsLoaded
        ? (props.exploreTopics ?? [])
        : [];

    if (topicsToRender.length === 0) {
        return null;
    }

    return (
        <div className={styles.container}>
            <h2 className={styles.title}>{t('explore_heading')}</h2>
            <div className={styles.topics}>
                {topicsToRender.map((topic) => (
                    <Pill
                        key={topic.split(" ").join("-")}
                        label={topic}
                        onClick={() => props.onTopicClick(topic)}
                    />
                ))}
            </div>
        </div>
    )
}

export default Explore;
