import styles from "./UserMenu.module.scss";
import Menu from "@/components/base/Menu/Menu";
import { useUser } from "@/providers/UserProvider";
import { useTranslations } from "next-intl";
import ProfileIcon from "@/assets/icons/profile.svg";
import SettingsIcon from "@/assets/icons/settings.svg";
import LogoutIcon from "@/assets/icons/logout.svg";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useSetAtom } from "jotai";
import { UserModalTab } from "../UserModal/UserModal";



const UserMenu = () => {
    const tMenu = useTranslations('UserMenu');
    const userData = useUser();
    const setUiData = useSetAtom(uiAtom);

    return (
        <Menu
            trigger={<div className={styles.user_avatar}>{userData.name.charAt(0)}</div>}
            menuHeader={<div className={styles.menu_header}>
                <div className={styles.menu_header_user}>{userData.name}</div>
                <div className={styles.menu_header_email}>{userData.email}</div>
            </div>}
            items={[
                {
                    label: tMenu("profile"),
                    icon: <ProfileIcon width={16} height={16} />,
                    onClick: () => {
                        console.log("profile");
                        setUiData(prev => ({ ...prev, userModalOpen: true, userModalTab: UserModalTab.PROFILE }))
                    }
                },
                {
                    label: tMenu("settings"),
                    icon: <SettingsIcon width={16} height={16} />,
                    onClick: () => {
                        setUiData(prev => ({ ...prev, userModalOpen: true, userModalTab: UserModalTab.SETTINGS }))
                    }
                },
                {
                    label: tMenu("logout"),
                    withSeparator: true,
                    icon: <LogoutIcon width={16} height={16} />,
                    onClick: () => {
                        console.log("logout");
                    },
                }]}
        />
    )
}

export default UserMenu;