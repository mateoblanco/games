import styles from "./Prompt.module.scss";
import TextArea from "./TextArea/TextArea";
import Explore from "./Explore/Explore";
import { GameType } from "@/store/atoms/common";
import { Difficulty } from "@/app/api/_server/logic/types";


type Props = {
    onGenerateThemed: () => void,

    heading: string,
    dailyGameLabel: string,
    dailyGameIcon: React.ReactNode,
    gameType: GameType,
    difficulty: Difficulty,
    topic: string,
    exploreTopics: string[] | null,
    exploreTopicsLoaded: boolean,

    onSetTopic: (topic: string) => void,
    onSetDifficulty: (difficulty: Difficulty) => void,
}

const Prompt = (props: Props) => {


    const handleTopicClick = (topic: string) => {
        props.onSetTopic(topic);
    }

    return (
        <div className={styles.container}>
            <div className={styles.heading_container}>
               
                <h1 className={styles.heading}>{props.heading}</h1>
            </div>
            <div className={styles.prompt_container}>
                <TextArea
                    onGenerate={props.onGenerateThemed}
                    gameType={props.gameType}
                    topic={props.topic}
                    difficulty={props.difficulty}
                    onSetTopic={props.onSetTopic}
                    onSetDifficulty={props.onSetDifficulty}
                />
            </div>

            <Explore exploreTopics={props.exploreTopics} loadedTopics={props.exploreTopicsLoaded} onTopicClick={handleTopicClick} />

        </div>
    )
};

export default Prompt;
