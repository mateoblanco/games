import Modal from "@/components/base/Modal/Modal";
import styles from "./UserModal.module.scss";
import { useEffect, useMemo, useState } from "react";
import classNames from "classnames";
import SettingsTab from "./Tabs/SettingsTab/SettingsTab";
import ProfileTab from "./Tabs/ProfileTab/ProfileTab";
import ProfileIcon from "@/assets/icons/profile.svg";
import SettingsIcon from "@/assets/icons/settings.svg";
import { useTranslations } from "next-intl";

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
    const tabs: TabItem[] = useMemo(() => [
        {
            label: t("profile_tab"),
            value: UserModalTab.PROFILE,
            icon: <ProfileIcon width={18} height={18} />,
        },
        {
            label: t("settings_tab"),
            value: UserModalTab.SETTINGS,
            icon: <SettingsIcon width={18} height={18} />,
        },
    ], [t]);

    const [selectedTab, setSelectedTab] = useState<TabItem>();

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSelectedTab(tabs.find(tab => tab.value === props.openTab));
    }, [props, props.openTab, tabs]);

    const handleSelectTab = (tab: TabItem) => {
        setSelectedTab(tab);
    }

    const renderTabContent = () => {
        switch (selectedTab?.value) {
            case UserModalTab.PROFILE:
                return <ProfileTab />;
            case UserModalTab.SETTINGS:
                return <SettingsTab />;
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