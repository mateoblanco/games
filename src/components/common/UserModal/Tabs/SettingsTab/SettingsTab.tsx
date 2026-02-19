import LanguageSwitcher from '@/components/Prompt/LanguageSwitcher/LanguageSwitcher';
import styles from './SettingsTab.module.scss';
import { useTranslations } from 'next-intl';

const SettingsTab = () => {
    const t = useTranslations('UserModal');

    return (
        <div className={styles.settings_list}>
            <div className={styles.settings_item}>
                <p className={styles.settings_item_label}>
                    {t('language')}
                </p>
                <LanguageSwitcher />
            </div>
        </div>
    )
}

export default SettingsTab;