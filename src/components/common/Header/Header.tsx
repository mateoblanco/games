import Link from "next/link";
import UserMenu from "../UserMenu/UserMenu";
import styles from "./Header.module.scss";
import { useLocale } from "next-intl";
import Logo from "@/assets/icons/logo.svg";


type Props = {
    showNav?: boolean;
}

const Header = (props: Props) => {
    const locale = useLocale();

    return (
        <header className={styles.header}>
            <div className={styles.left_column}>
                <Link href={`/${locale}`} className={styles.logo}>
                    <Logo width={52.62} />
                </Link>
               {props.showNav && <nav className={styles.nav}>
                    <ul className={styles.nav_list}>
                        <li className={styles.nav_item}>
                            <Link href={`/${locale}/crossword`} className={styles.nav_link}>Crossword</Link>
                        </li>
                        <li className={styles.nav_item}>
                            <Link href={`/${locale}/trivia`} className={styles.nav_link}>Trivia</Link>
                        </li>
                        <li className={styles.nav_item}>
                            <Link href={`/${locale}/mini`} className={styles.nav_link}>Mini Crossword</Link>
                        </li>
                    </ul>
                </nav>}
            </div>
            <UserMenu />
        </header>
    )
}

export default Header;