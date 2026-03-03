import Pill from "@/components/base/Pill/Pill";
import styles from './Explore.module.scss';
import { useTranslations } from "next-intl";

type Props = {
    exploreTopics: string[] | null,
    loadedTopics: boolean,
    onTopicClick: (topic: string) => void,
}

const Explore = (props: Props) => {
    const t = useTranslations('Prompt');
    const topicsToRender = props.loadedTopics
        ? (props.exploreTopics ?? [])
        : [];



    return (
        <div className={styles.container}>
            {topicsToRender.length > 0 && <>
                <h2 className={styles.title}>{t('explore_heading')}</h2>
                <div className={styles.topics}>
                    {topicsToRender.map((topic) => {
                        return (
                            <Pill
                                key={topic.split(" ").join("-")}
                                label={topic}
                                onClick={() => props.onTopicClick(topic)}
                            />
                        )
                    })}

                </div>
            </>
            }
            {/* <div className={styles.test_topics}>
                {topicsToRender.map((topic) => (
                    <div key={topic.split(" ").join("-")} onClick={() => props.onTopicClick(topic)} className={styles.test_card}>
                        {topic}
                        <div className={styles.test_users}>
                            <div className={styles.test_user}></div>
                            <div className={styles.test_user}></div>
                            <div className={styles.test_user}></div>
                            <div className={styles.test_user}></div>
                        </div>
                        </div>
                    // <Pill
                    //     key={topic.split(" ").join("-")}
                    //     label={topic}
                    //     onClick={() => props.onTopicClick(topic)}
                    // />
                ))}
            </div> */}
        </div>
    )
}

export default Explore;
