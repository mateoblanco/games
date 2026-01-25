import styles from "./Prompt.module.scss";
import TextArea from "./TextArea/TextArea";
import { useTranslations } from "next-intl";
import Pill from "../base/Pill/Pill";
import Explore from "./Explore/Explore";

type Props = {
    onGeneratThemedCrossword: () => Promise<void>;
    onGenerateDailyCrossword: () => Promise<void>;
    onGenerateThemedTrivia: () => Promise<void>;
    onGenerateDailyTrivia: () => Promise<void>;
}

const Prompt = (props: Props) => {
    const t = useTranslations('Prompt');


    return (
        <div className={styles.container}>
            <h1 className={styles.heading}>{t('heading')}</h1>
            <div className={styles.prompt_container}>
                <TextArea
                    onGenerateThemedCrossword={props.onGeneratThemedCrossword}
                    onGenerateThemedTrivia={props.onGenerateThemedTrivia}
                />
                <div className={styles.daily_games}>
                    <Pill label={t('daily_crossword')} onClick={props.onGenerateDailyCrossword} variant='crossword' />
                    <Pill label={t('daily_trivia')} onClick={props.onGenerateDailyTrivia} variant='trivia' />
                </div>
            </div>

            <Explore />

        </div>
    )
};

export default Prompt;