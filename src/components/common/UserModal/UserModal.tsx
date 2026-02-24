import Modal from "@/components/base/Modal/Modal";
import styles from "./UserModal.module.scss";
import { useMemo, useState } from "react";
import classNames from "classnames";
import PreferencesTab from "./Tabs/PreferencesTab/PreferencesTab";
import ProfileTab from "./Tabs/ProfileTab/ProfileTab";
import ProfileIcon from "@/assets/icons/profile.svg";
import SettingsIcon from "@/assets/icons/settings.svg";
import { useTranslations } from "next-intl";
import Menu from "@/components/base/Menu/Menu";
import MenuIcon from "@/assets/icons/menu.svg";
import CloseIcon from "@/assets/icons/close.svg";

export enum UserModalTab {
    PROFILE = "profile",
    SETTINGS = "settings",
}

type TabItem = {
    label: string;
    value: UserModalTab;
    icon: React.ReactNode;
}

type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
    openTab: UserModalTab;
}

const UserModal = (props: Props) => {
    const t = useTranslations('UserModal');
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const tabs: TabItem[] = useMemo(() => [
        {
            label: t("profile_tab"),
            value: UserModalTab.PROFILE,
            icon: <ProfileIcon width={18} height={18} />,
        },
        {
            label: t("preferences_tab"),
            value: UserModalTab.SETTINGS,
            icon: <SettingsIcon width={18} height={18} />,
        },
    ], [t]);

    const [selectedTabValue, setSelectedTabValue] = useState(props.openTab);
    const [prevOpenTab, setPrevOpenTab] = useState(props.openTab);

    if (props.openTab !== prevOpenTab) {
        setPrevOpenTab(props.openTab);
        setSelectedTabValue(props.openTab);
    }

    const selectedTab = useMemo(
        () => tabs.find(tab => tab.value === selectedTabValue),
        [tabs, selectedTabValue],
    );

    const handleSelectTab = (tab: TabItem) => {
        setSelectedTabValue(tab.value);
    }

    const renderTabContent = () => {
        switch (selectedTab?.value) {
            case UserModalTab.PROFILE:
                return <ProfileTab />;
            case UserModalTab.SETTINGS:
                return <PreferencesTab />;
            default:
                return null;
        }
    }

    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange} scrollable>
            <div className={styles.wrapper}>
                <aside className={styles.aside}>
                    <ul className={styles.aside_menu}>
                        {tabs.map((tab) => {
                            const itemClassName = classNames(styles.menu_item, {
                                [styles.selected]: selectedTab?.value === tab.value,
                            });

                            return (
                                <li key={tab.value} onClick={() => handleSelectTab(tab)} className={itemClassName}>
                                    {tab.icon}
                                    {tab.label}
                                </li>
                            )
                        })}
                    </ul>
                </aside>
                <div className={styles.content}>
                    <div className={styles.content_header}>
                        <div className={styles.menu_mobile}>

                            <Menu
                                onOpenChange={setIsMenuOpen}
                                trigger={isMenuOpen
                                    ? <CloseIcon width={15} height={12} />
                                    : <MenuIcon width={15} height={12} />}
                                itemsSections={[
                                    {
                                        items: tabs.map((tab) => ({
                                            type: "menu-item",
                                            label: tab.label,
                                            onClick: () => handleSelectTab(tab),
                                            icon: tab.icon,
                                        })),
                                    }
                                ]}
                            />
                        </div>
                        <h3 className={styles.tab_title}>{selectedTab?.label}</h3>
                    </div>
                    <div className={styles.tab_content}>
                        {renderTabContent()}


                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default UserModal