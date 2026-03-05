import Link from "next/link";
import UserMenu from "../UserMenu/UserMenu";
import styles from "./Header.module.scss";
import { useLocale, useTranslations } from "next-intl";
import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import LogoText from "@/assets/icons/logo_text.svg";
import classNames from "classnames";
import { GameType } from "@/store/atoms/common";


type Props = {
    showNav?: boolean;
    gameType?: GameType;
}

const Header = (props: Props) => {
    const locale = useLocale();
    const t = useTranslations('Games.Common');
    const tMenu = useTranslations("UserMenu");

    const logoTextClassName = classNames(styles.logo_icon, {
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
    });

    return (
        <header className={styles.header}>
            <div className={styles.left_column}>
                <Link href={`/${locale}`} className={styles.logo_container}>
                    <LogoText width={52.62} className={logoTextClassName} />
                </Link>

                {props.showNav && <nav className={styles.nav}>
                    <ul className={styles.nav_list}>
                        <li className={classNames(styles.nav_item, {
                            [styles.active]: props.gameType === GameType.CROSSWORD,
                        })}
                        >
                            <Link href={`/${locale}/crossword`} className={styles.nav_link}>{t('game_name_crossword')}</Link>
                        </li>
                        <li className={classNames(styles.nav_item, {
                            [styles.active]: props.gameType === GameType.TRIVIA,
                        })}
                        >
                            <Link href={`/${locale}/trivia`} className={styles.nav_link}>{t('game_name_trivia')}</Link>
                        </li>
                        <li className={classNames(styles.nav_item, {
                            [styles.active]: props.gameType === GameType.MINI_CROSSWORD,
                        })}
                        >
                            <Link href={`/${locale}/mini`} className={styles.nav_link}>{t('game_name_mini_crossword')}</Link>
                        </li>
                    </ul>
                </nav>}
            </div>
            <Show when="signed-out">
                <div className={styles.auth_actions}>
                    <SignInButton mode="modal">
                        <button className={styles.auth_button} type="button">
                            {tMenu("sign_in")}
                        </button>
                    </SignInButton>
                    <SignUpButton mode="modal">
                        <button className={classNames(styles.auth_button, styles.auth_button_primary)} type="button">
                            {tMenu("sign_up")}
                        </button>
                    </SignUpButton>
                </div>
            </Show>
            <Show when="signed-in">
                <UserMenu gameType={props.gameType} />
            </Show>
        </header>
    )
}

export default Header;
