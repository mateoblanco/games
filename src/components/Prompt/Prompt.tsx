import styles from "./Prompt.module.scss";
import TextArea from "./TextArea/TextArea";
import Pill from "../base/Pill/Pill";
import Explore from "./Explore/Explore";
import { GameType } from "@/store/atoms/common";
import { useAtomValue } from "jotai";
import { useFormatter, useTranslations } from "next-intl";
import { Difficulty } from "@/app/api/_server/logic/types";


type Props = {
    onGenerateThemed: () => void,
    onGenerateDaily: () => void,
    onGenerateDailyTopic: () => void,

    heading: string,
    dailyGameLabel: string,
    dailyGameIcon: React.ReactNode,
    gameType: GameType,
    difficulty: Difficulty,
    topic: string,
    dailyTopic: string | null,
    exploreTopics: string[] | null,
    homeTopicsLoaded: boolean,

    onSetTopic: (topic: string) => void,
    onSetDifficulty: (difficulty: Difficulty) => void,
}

const Prompt = (props: Props) => {
    const t = useTranslations('Prompt');

    const format = useFormatter();
    const dateTime = new Date();



    const handleTopicClick = (topic: string) => {
        props.onSetTopic(topic);
    }

    return (
        <div className={styles.container}>
            <h1 className={styles.heading}>{props.heading}</h1>
            <div className={styles.prompt_container}>
                <TextArea
                    onGenerate={props.onGenerateThemed}
                    gameType={props.gameType}
                    topic={props.topic}
                    difficulty={props.difficulty}
                    onSetTopic={props.onSetTopic}
                    onSetDifficulty={props.onSetDifficulty}
                />
                <div className={styles.daily_games}>
                    <Pill label={`${props.dailyGameLabel} - ${format.dateTime(dateTime, { year: 'numeric', month: 'short', day: 'numeric' })}`}
                        onClick={props.onGenerateDaily}
                        variant={props.gameType}
                    />
                    {props.homeTopicsLoaded && props.dailyTopic && (
                        <Pill label={t('daily_topic', { topic: props.dailyTopic })}
                            onClick={props.onGenerateDailyTopic}
                            variant={props.gameType}
                        />
                    )}


                </div>
            </div>

            <Explore exploreTopics={props.exploreTopics} homeTopicsLoaded={props.homeTopicsLoaded} onTopicClick={handleTopicClick} />

        </div>
    )
};

export default Prompt;
