import styles from "./UserMenu.module.scss";
import { useClerk } from "@clerk/nextjs";
import Menu from "@/components/base/Menu/Menu";
import { useUser } from "@/providers/UserProvider";
import { useTranslations } from "next-intl";
import ProfileIcon from "@/assets/icons/profile.svg";
import LogoutIcon from "@/assets/icons/logout.svg";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useSetAtom } from "jotai";
import { UserModalTab } from "../UserModal/UserModal";
import LanguageSwitcher from "@/components/common/LanguageSwitcher/LanguageSwitcher";
import { GameType } from "@/store/atoms/common";
import classNames from "classnames";
import FaceIcon from "@/assets/icons/face.svg";

type Props = {
    gameType?: GameType;
}

const UserMenu = (props: Props) => {
    const tMenu = useTranslations('UserMenu');
    const clerk = useClerk();
    const userData = useUser();
    const setUiData = useSetAtom(uiAtom);
    const avatarLetter = userData.name.charAt(0).toUpperCase() || "?";

    return (
        <Menu
            trigger={<div className={classNames(styles.user_avatar, {
                [styles.crossword]: props.gameType === GameType.CROSSWORD,
                [styles.trivia]: props.gameType === GameType.TRIVIA,
                [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
            })}>
                {/* {avatarLetter} */}
                <FaceIcon width={16} height={16} />
            </div>}
            menuHeader={<div className={styles.menu_header}>
                <div className={styles.menu_header_user}>{userData.name}</div>
                <div className={styles.menu_header_email}>{userData.email}</div>
            </div>}
            itemsSections={[
                {
                    items: [{
                        type: "menu-item",
                        label: tMenu("profile"),
                        icon: <ProfileIcon width={16} height={16} />,
                        onClick: () => {
                            setUiData(prev => ({ ...prev, userModalOpen: true, userModalTab: UserModalTab.PROFILE }))
                        }
                    },
                    ]
                },
                {
                    items: [{
                        type: "menu-render",
                        label: tMenu("language"),
                        renderAction: <LanguageSwitcher />
                    },],
                    sectionTitle: tMenu("preferences"),
                },
                {
                    items: [{
                        type: "menu-item",
                        label: tMenu("logout"),
                        icon: <LogoutIcon width={16} height={16} />,
                        onClick: () => {
                            void clerk.signOut();
                        },
                    }],
                }

            ]}
        />
    )
}

export default UserMenu;
