'use client'

import Header from "@/components/common/Header/Header";
import styles from "./NotFoundPage.module.scss";
import Button from "@/components/base/Button/Button";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

const NotFoundPage = () => {
    const router = useRouter();
    const t = useTranslations('NotFound');
    const locale = useLocale();
    return (
        <section className={styles.wrapper} >
            <div className={styles.container}>
                <Header showNav={true} gameType={undefined} />
                <div className={styles.content}>
                    <div className={styles.heading_content}>

                        <h1 className={styles.title}>{t('title')}</h1>
                        <p className={styles.description}>{t('description')}</p>
                    </div>
                    <Button variant="primary" label={t('go_home')} type="button" onClick={() => router.push(`/play`)} />
                </div>
            </div>

        </section>
    )
}

export default NotFoundPage;
