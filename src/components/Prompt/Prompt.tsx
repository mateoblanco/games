import styles from "./Prompt.module.scss";
import TextArea from "./TextArea/TextArea";
import { useTranslations } from "next-intl";
import Pill from "../base/Pill/Pill";
import Explore from "./Explore/Explore";
import { useGameQueries } from "@/providers/GameQueriesProvider";
import LanguageSwitcher from "../pages/LanguageSwitcher/LanguageSwitcher";




const Prompt = () => {

    const t = useTranslations('Prompt');

    const {
        onGenerateDailyCrossword,
        onGenerateThemedCrossword,
        onGenerateThemedTrivia,
        onGenerateDailyTrivia,
    } = useGameQueries();

    return (
        <>
        <div className={styles.language_switcher_container}>
            <LanguageSwitcher />
        </div>

            <div className={styles.container}>
                <h1 className={styles.heading}>{t('heading')}</h1>
                <div className={styles.prompt_container}>
                    <TextArea
                        onGenerateThemedCrossword={onGenerateThemedCrossword}
                        onGenerateThemedTrivia={onGenerateThemedTrivia}
                    />
                    <div className={styles.daily_games}>
                        <Pill label={t('daily_crossword')} onClick={onGenerateDailyCrossword} variant='crossword' />
                        <Pill label={t('daily_trivia')} onClick={onGenerateDailyTrivia} variant='trivia' />
                    </div>
                </div>

                <Explore />

            </div>
        </>
    )
};

export default Prompt;