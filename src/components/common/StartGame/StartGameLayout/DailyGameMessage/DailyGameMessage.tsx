import { useTranslations } from "next-intl";
import styles from "./DailyGameMessage.module.scss";
const DailyGameMessage = () => {

    const t = useTranslations('Games.Common.StartGame');

    
    return (
        <>
            <p className={styles.message}>{t('daily_already_played_1')}</p>
            <p className={styles.message}>{t('daily_already_played_2')}</p>
        </>
    )
}

export default DailyGameMessage