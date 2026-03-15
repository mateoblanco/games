import LanguageSwitcher from '@/components/common/LanguageSwitcher/LanguageSwitcher';
import styles from './PreferencesTab.module.scss';
import { useTranslations } from 'next-intl';

const PreferencesTab = () => {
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

export default PreferencesTab;