import Button from "@/components/base/Button/Button";
import styles from "./Header.module.scss";
import LogoText from "@/assets/icons/logo_text.svg";
import LanguageSwitcher from "@/components/common/LanguageSwitcher/LanguageSwitcher";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AuthSignInButton, AuthSignUpButton } from "@/components/common/AuthRedirectButtons/AuthRedirectButtons";

const Header = () => {
    const t = useTranslations("LandingPage.Header");

    return (
        <header className={styles.header}>
            <Link href="/" style={{ display: 'flex', alignItems: 'center' }} aria-label={t("home_aria_label")}>
                <LogoText width={52.62} />
            </Link>
            <div className={styles.auth_actions}>

                <div className={styles.hide_on_mobile}>
                    <AuthSignInButton mode="modal" oauthFlow="redirect" >
                        <Button variant="ghost" label={t("login_label")} type="button" onClick={() => { }} />
                    </AuthSignInButton>
                </div>

                <AuthSignUpButton mode="modal" oauthFlow="redirect">
                    <Button variant="primary" label={t("start_playing_label")} type="button" onClick={() => { }} />
                </AuthSignUpButton>

                <div className={styles.hide_on_mobile}>
                    <LanguageSwitcher showIcon hideArrow hideValue />
                </div>
            </div>

        </header>
    );
};

export default Header;