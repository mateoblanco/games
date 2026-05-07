import Link from "next/link";
import UserMenu from "../UserMenu/UserMenu";
import styles from "./Header.module.scss";
import { useLocale, useTranslations } from "next-intl";
import { Show } from "@clerk/nextjs";
import LogoText from "@/assets/icons/logo_text.svg";
import classNames from "classnames";
import { GameType } from "@/store/atoms/common";
import Button from "@/components/base/Button/Button";
import Menu from "@/components/base/Menu/Menu";
import MenuIcon from "@/assets/icons/menu.svg";
import CloseIcon from "@/assets/icons/close.svg";
import { useCallback, useMemo, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import FeedbackIcon from "@/assets/icons/feedback.svg";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useSetAtom } from "jotai";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useUser } from "@/providers/UserProvider";
import { AuthSignInButton, AuthSignUpButton, } from "@/components/common/AuthRedirectButtons/AuthRedirectButtons";
import LanguageSwitcher from "../LanguageSwitcher/LanguageSwitcher";

type Props = {
    showNav?: boolean;
    gameType?: GameType;
}

const Header = (props: Props) => {
    const locale = useLocale();
    const t = useTranslations('Games.Common');
    const tMenu = useTranslations("UserMenu");
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const setFeedbackModalOpen = useSetAtom(uiAtom);
    const router = useRouter();
    const logoTextClassName = classNames(styles.logo_icon, {
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });
    const { isAuthenticated } = useUser();


    const handleFeedbackClick = () => {
        setFeedbackModalOpen((prev) => ({ ...prev, feedbackModalOpen: true }));
    }

    const handleTrackNavClick = useCallback(() => {
        trackEvent({
            eventName: "ClickNav",
            isGuest: !isAuthenticated,
        })
    }, [isAuthenticated])

    const navItems = useMemo(() => [
        {
            label: t('game_name_crossword'),
            href: `/${locale}/crossword`,
            gameType: GameType.CROSSWORD,
            onClick: () => {
                handleTrackNavClick();
                router.push(`/crossword`);
            }

        },
        {
            label: t('game_name_trivia'),
            href: `/${locale}/trivia`,
            gameType: GameType.TRIVIA,
            onClick: () => {
                handleTrackNavClick();
                router.push(`/trivia`);
            }
        },
        {
            label: t('game_name_mini_crossword'),
            href: `/${locale}/mini-crossword`,
            gameType: GameType.MINI_CROSSWORD,
            onClick: () => {
                handleTrackNavClick();
                router.push(`/mini-crossword`);
            }
        }

    ], [locale, router, t, handleTrackNavClick]);

    return (
        <header className={styles.header}>
            <div className={styles.left_column}>
                {props.showNav && <div className={styles.mobile_nav}>
                    <Menu
                        onOpenChange={setIsMenuOpen}
                        trigger={isMenuOpen
                            ? <CloseIcon width={15} height={12} />
                            : <MenuIcon width={15} height={12} />}
                        itemsSections={[
                            {
                                items: navItems.map((item) => ({
                                    type: "menu-item",
                                    label: item.label,
                                    onClick: item.onClick,
                                })),
                            }
                        ]}
                    />
                </div>}
                <div className={styles.logo_container}>

                    <Link href={`/${locale}/play`} >
                        <LogoText width={52.62} className={logoTextClassName} />
                    </Link>
                    {/* <div className={classNames(styles.beta_badge, {
                        [styles.trivia]: props.gameType === GameType.TRIVIA,
                        [styles.crossword]: props.gameType === GameType.CROSSWORD,
                        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
                    })}>BETA</div> */}
                </div>

                {props.showNav && <nav className={styles.desktop_nav}>
                    <ul className={styles.nav_list}>


                        {navItems.map((item) => (
                            <li key={item.href} className={classNames(styles.nav_item, {
                                [styles.active]: props.gameType === item.gameType,
                                [styles.crossword]: item.gameType === GameType.CROSSWORD,
                                [styles.trivia]: item.gameType === GameType.TRIVIA,
                                [styles.mini_crossword]: item.gameType === GameType.MINI_CROSSWORD,
                            })}
                            >
                                <Link href={item.href} className={styles.nav_link} onClick={handleTrackNavClick}>{item.label}</Link>
                            </li>
                        ))}

                    </ul>
                </nav>}
            </div>
            <div className={styles.auth_actions}>
                <Show when="signed-out">
                    <div className={styles.hide_on_mobile}>

                        <AuthSignInButton mode="modal" oauthFlow="redirect" >
                            <Button
                                type="button"
                                variant="secondary"
                                label={tMenu("sign_in")}
                                onClick={() => {
                                    trackEvent({
                                        eventName: "Login",
                                    })
                                }}
                            />
                        </AuthSignInButton>
                    </div>

                    <AuthSignUpButton mode="modal" oauthFlow="redirect">
                        <Button
                            type="button"
                            variant="primary"
                            label={tMenu("sign_up")}
                            onClick={() => {
                                trackEvent({
                                    eventName: "Signup",
                                })
                            }}
                        />
                    </AuthSignUpButton>
                    <LanguageSwitcher showIcon hideArrow hideValue />
                </Show>
                <Show when="signed-in">
                    <div className={styles.feedback_button_container}>
                        <Button
                            type="button"
                            variant="secondary"
                            label={tMenu("give_feedback")}
                            icon={<FeedbackIcon width={14} height={14} />}
                            iconPosition="left"
                            onClick={handleFeedbackClick}
                        />
                    </div>
                    <UserMenu gameType={props.gameType} />
                </Show>
            </div>
        </header>
    )
}

export default Header;
