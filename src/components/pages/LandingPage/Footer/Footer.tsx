import Link from "next/link";
import styles from "./Footer.module.scss";
import LogoText from "@/assets/icons/logo_text.svg";
import { useLocale, useTranslations } from "next-intl";

const Footer = () => {
    const locale = useLocale();
    const t = useTranslations("LandingPage.Footer");


    return (
        <footer className={styles.footer}>
            <div className={styles.footer_content}>

                <div>
                    <LogoText width={80} />
                </div>

                <div className={styles.nav_column}>
                    <p className={styles.nav_title}>{t("play_title")}</p>
                    <ul className={styles.nav_list}>
                        <li >
                            <Link href={`/${locale}/crossword`} className={styles.nav_link}>{t("crossword_link")}</Link>
                        </li>
                        <li >
                            <Link href={`/${locale}/trivia`} className={styles.nav_link}>{t("trivia_link")}</Link>
                        </li>
                        <li >
                            <Link href={`/${locale}/trivia/topics`} className={styles.nav_link}>{t("trivia_topics_link")}</Link>
                        </li>
                        <li >
                            <Link href={`/${locale}/crossword/topics`} className={styles.nav_link}>{t("crossword_topics_link")}</Link>
                        </li>
                        <li >
                            <Link href={`/${locale}/mini-crossword`} className={styles.nav_link}>{t("mini_crossword_link")}</Link>
                        </li>
                    </ul>

                </div>

                <div className={styles.nav_column}>
                    <p className={styles.nav_title}>{t("contact_title")}</p>
                    <ul className={styles.nav_list}>
                    <li >
                            <Link href={`https://www.instagram.com/pausa_games`} target="_blank" className={styles.nav_link}>Instagram</Link>
                        </li>
                        <li >
                            <Link href={`mailto:contact@pausa.games`} className={styles.nav_link}>contact@pausa.games</Link>
                        </li>
                        

                    </ul>

                </div>

                <div>
                    <p className={styles.copyright_column}>{t("copyright")}</p>
                </div>

                <ul className={styles.nav_list}>
                    <li >
                        <Link href={`/${locale}/privacy-policy`} className={styles.nav_link}>{t("privacy_policy_link")}</Link>
                    </li>
                    <li >
                        <Link href={`/${locale}/terms-of-use`} className={styles.nav_link}>{t("terms_of_use_link")}</Link>
                    </li>
                </ul>
                <div/>

            </div>
        </footer>
    )
}

export default Footer;