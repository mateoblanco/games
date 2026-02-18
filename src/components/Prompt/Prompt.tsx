import styles from "./Prompt.module.scss";
import TextArea from "./TextArea/TextArea";
import { useTranslations } from "next-intl";
import Pill from "../base/Pill/Pill";
import Explore from "./Explore/Explore";
import { useGameQueries } from "@/providers/GameQueriesProvider";
import { GameType } from "@/store/atoms/gameAtom";
import GameIcon from "../common/GameIcon/GameIcon";
import Menu from "../base/Menu/Menu";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useSetAtom } from "jotai";
import { UserModalTab } from "../common/UserModal/UserModal";
import { useUser } from "@/providers/UserProvider";
import ProfileIcon from "@/assets/icons/profile.svg";
import SettingsIcon from "@/assets/icons/settings.svg";
import LogoutIcon from "@/assets/icons/logout.svg";

const Prompt = () => {

    const t = useTranslations('Prompt');
    const tMenu = useTranslations('UserMenu');
    const setUiData = useSetAtom(uiAtom);
    const userData = useUser()
    const {
        onGenerateDailyCrossword,
        onGenerateThemedCrossword,
        onGenerateThemedTrivia,
        onGenerateDailyTrivia,
    } = useGameQueries();

    return (
        <>
            <div className={styles.language_switcher_container}>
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
                        }]} />
            </div>

            <div className={styles.container}>
                <h1 className={styles.heading}>{t('heading')}</h1>
                <div className={styles.prompt_container}>
                    <TextArea
                        onGenerateThemedCrossword={onGenerateThemedCrossword}
                        onGenerateThemedTrivia={onGenerateThemedTrivia}
                    />
                    <div className={styles.daily_games}>
                        <Pill label={t('daily_crossword')}
                            onClick={onGenerateDailyCrossword}
                            variant='crossword'
                            icon={<GameIcon gameType={GameType.CROSSWORD} size={16} withBackground={true} />}
                        />
                        <Pill label={t('daily_trivia')}
                            onClick={onGenerateDailyTrivia}
                            variant='trivia'
                            icon={<GameIcon gameType={GameType.TRIVIA} size={16} withBackground={true} />}
                        />
                    </div>
                </div>

                <Explore />

            </div>
        </>
    )
};

export default Prompt;