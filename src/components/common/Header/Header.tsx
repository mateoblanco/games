import UserMenu from "../UserMenu/UserMenu";
import styles from "./Header.module.scss";

const Header = () => {
    
    return (
        <header className={styles.header}>
            <UserMenu />
        </header>
    )
}

export default Header;