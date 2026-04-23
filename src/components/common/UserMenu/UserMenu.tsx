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
import { useDeviceType } from "@/hooks/useDeviceType";
import FeedbackIcon from "@/assets/icons/feedback.svg";
import type { MenuItemSection } from "@/components/base/Menu/Menu";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

type Props = {
    gameType?: GameType;
}

const UserMenu = (props: Props) => {
    const tMenu = useTranslations('UserMenu');
    const clerk = useClerk();
    const userData = useUser();
    const setUiData = useSetAtom(uiAtom);
    const { isDesktop} = useDeviceType();
    const profileSection = {
        items: [{
            type: "menu-item" as const,
            label: tMenu("profile"),
            icon: <ProfileIcon width={16} height={16} />,
            onClick: () => {
                trackEvent({
                    eventName: "ClickProfile",
                })
                setUiData(prev => ({ ...prev, userModalOpen: true, userModalTab: UserModalTab.PROFILE }))
            }
        }]
    } satisfies MenuItemSection;

    const mobileFeedbackSection = {
        items: [{
            type: "menu-item" as const,
            label: tMenu("give_feedback"),
            icon: <FeedbackIcon width={16} height={16} />,
            onClick: () => {
                trackEvent({
                    eventName: "ClickGiveFeedback",
                })
                setUiData(prev => ({ ...prev, feedbackModalOpen: true }))
            }
        }]
    } satisfies MenuItemSection;

    const preferencesSection = {
        items: [{
            type: "menu-render" as const,
            label: tMenu("language"),
            renderAction: <LanguageSwitcher />
        }],
        sectionTitle: tMenu("preferences"),
    } satisfies MenuItemSection;

    const logoutSection = {
        items: [{
            type: "menu-item" as const,
            label: tMenu("logout"),
            icon: <LogoutIcon width={16} height={16} />,
            onClick: () => {
                trackEvent({
                    eventName: "Logout",
                })
                void clerk.signOut();
            },
        }],
    } satisfies MenuItemSection;

    const itemsSections: MenuItemSection[] = [
        profileSection,
        ...(!isDesktop ? [mobileFeedbackSection] : []),
        preferencesSection,
        logoutSection
    ];

    return (
        <Menu
            trackEvent={() => {
                trackEvent({
                    eventName: "ClickAvatar",
                })
            }}
            trigger={<div className={classNames(styles.user_avatar, {
                [styles.crossword]: props.gameType === GameType.CROSSWORD,
                [styles.trivia]: props.gameType === GameType.TRIVIA,
                [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
            })}>
                <FaceIcon width={16} height={16} />
            </div>}
            menuHeader={<div className={styles.menu_header}>
                <div className={styles.menu_header_user}>{userData.name}</div>
                <div className={styles.menu_header_email}>{userData.email}</div>
            </div>}
            itemsSections={itemsSections}
        />
    )
}

export default UserMenu;
