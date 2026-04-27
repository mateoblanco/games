import { GameType } from "@/store/atoms/common";
import styles from "./ThemedMessage.module.scss";
import { useTranslations } from "next-intl";
import { motion } from "motion/react";
import classNames from "classnames";
import DailyCountdown from "@/components/common/DailyCountdown/DailyCountdown";
import Button from "@/components/base/Button/Button";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { AuthSignInButton, AuthSignUpButton } from "@/components/common/AuthRedirectButtons/AuthRedirectButtons";

type Props = {
    gameType: GameType;
    variant?: "guest" | "limit-reached";
};

const ThemedMessage = (props: Props) => {
    const t = useTranslations('Prompt');
    const tMenu = useTranslations("UserMenu");

    const variant = props.variant ?? "guest";

    const containerClassName = classNames(styles.container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
        [styles.limit_reached]: variant === "limit-reached",
    });

    return (

        <motion.div
            layoutId="guest-themed-message"
            className={containerClassName}
            style={{ borderRadius: 24 }}
        >
            <motion.div key="inner-container" className={styles.inner_container} layoutId="guest-themed-message-inner" style={{
                borderRadius: 20,
            }} />

            <motion.div className={styles.content} style={{
                borderRadius: 20,
            }}
                animate={{
                    opacity: 1,
                    filter: "blur(0px)",
                }}
                exit={{
                    opacity: 0,
                    filter: "blur(4px)",
                }}
                initial={{
                    opacity: 0,
                    filter: "blur(4px)",
                }}
                transition={{
                    delay: 0.2,
                }}
            >

                <div className={styles.title_container}>
                    {variant === "guest" ? (
                        <>
                            <h2 className={styles.title}>{t('guest_themed_title')}</h2>
                            <p className={styles.subtitle}>{t('guest_themed_description')}</p>

                        </>
                    ) : (
                        <>
                            <h2 className={styles.title}>{t('beta_limit_reached_title')}</h2>
                            <p className={styles.subtitle}>{t('beta_limit_reached_description')}</p>
                            <p className={styles.subtitle}>{t('beta_limit_reached_next_available')}</p>
                            <DailyCountdown gameType={props.gameType} />
                        </>
                    )}
                </div>
                {variant === "guest" && <div className={styles.actions}>
                    <AuthSignInButton mode="modal" oauthFlow="redirect">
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
                </div>}
            </motion.div>
        </motion.div>

    );
}
export default ThemedMessage
