import styles from "./Prompt.module.scss";
import TextArea from "./TextArea/TextArea";
import Pill from "../base/Pill/Pill";
import Explore from "./Explore/Explore";
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import { useAtomValue } from "jotai";
import { useTranslations } from "next-intl";


type Props = {
    onGenerateThemed: () => void,
    onGenerateDaily: () => void,
    onGenerateDailyTopic: () => void,

    heading: string,
    dailyGameLabel: string,
    dailyGameIcon: React.ReactNode,
    gameType: GameType,
}

const Prompt = (props: Props) => {
    const t = useTranslations('Prompt');
    const gameData = useAtomValue(gameAtom);

    return (
        <div className={styles.container}>
            <h1 className={styles.heading}>{props.heading}</h1>
            <div className={styles.prompt_container}>
                <TextArea
                    onGenerate={props.onGenerateThemed}
                    gameType={props.gameType}
                />
                <div className={styles.daily_games}>
                    <Pill label={t('daily_topic', { topic: gameData.dailyTopic })}
                        onClick={props.onGenerateDailyTopic}
                        variant={props.gameType}
                        icon={props.dailyGameIcon}
                    />
                    <Pill label={props.dailyGameLabel}
                        onClick={props.onGenerateDaily}
                        variant={props.gameType}
                        icon={props.dailyGameIcon}
                    />

                </div>
            </div>

            <Explore />

        </div>
    )
};

export default Prompt;