import Button from '@/components/base/Button/Button';
import styles from './LoginInfoModal.module.scss';
import Modal from "@/components/base/Modal/Modal";
import { GameType } from '@/store/atoms/common';
import { AuthSignUpButton } from '../AuthRedirectButtons/AuthRedirectButtons';
import { trackEvent } from '@/utils/mixpanel/mixpanel';
import { useLocale, useTranslations } from 'next-intl';
import useAnimatedPlaceholder from '../Prompt/useAnimatedPlaceholder';
import { useMemo } from 'react';
import { LOGIN_INFO_MODAL_TOPICS } from '@/components/pages/Topics';
import classNames from 'classnames';

type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
    gameType: GameType;
}

const LoginInfoModal = (props: Props) => {

    const t = useTranslations("LoginInfoModal");
    const tMenu = useTranslations("UserMenu");
    const locale = useLocale();
    const topics = useMemo(() => {

        return LOGIN_INFO_MODAL_TOPICS.map((topic) => locale === "es" ? topic.es : topic.en);
    }, [locale]);

    const placeholder = useAnimatedPlaceholder({ topics, showPlaceholder: false });


    const handleTryFirst = () => {
        trackEvent({
            eventName: "TryFirst",
        })
        props.onOpenChange(false);
    }

    const handleSignUp = () => {
        trackEvent({
            eventName: "Signup",
        })
        props.onOpenChange(false);
    }

    const modalContainerClassName = classNames(styles.modal_container, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const inputClassName = classNames(styles.fake_input, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const topicsItemClassName = classNames(styles.topics_item, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const shareItemClassName = classNames(styles.share_item, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const podiumBaseClassName = classNames(styles.podium_base, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const podiumStep2ClassName = classNames(styles.podium_step_2, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const podiumStep1ClassName = classNames(styles.podium_step_1, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const podiumStep3ClassName = classNames(styles.podium_step_3, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const podiumStepNumberClassName = classNames(styles.podium_step_number, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    const itemTitleClassName = classNames(styles.item_title, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange}>
            <div className={modalContainerClassName}>
                <div className={styles.heading_container}>
                    <h3 className={styles.heading}>{t("title")}</h3>
                   
                </div>
                <div className={styles.benefits_container}>
                    <div className={topicsItemClassName}>
                        <div className={inputClassName} aria-hidden="true">
                            <span className={styles.fake_input_text}>{placeholder}</span>
                            <span className={styles.fake_input_caret} />
                        </div>
                        <p className={itemTitleClassName}>{t("create_themed_games")}</p>
                    </div>
                    <div className={shareItemClassName}>
                        <div className={styles.podium_container}>
                            <div className={styles.podium_steps}>
                                <div className={podiumStep2ClassName}>
                                    <span className={podiumStepNumberClassName}>2</span>
                                </div>
                                    <div className={podiumStep1ClassName}>
                                    <span className={podiumStepNumberClassName}>1</span>
                                </div>
                                <div className={podiumStep3ClassName}>
                                    <span className={podiumStepNumberClassName}>3</span>
                                </div>
                            </div>
                            <div className={podiumBaseClassName} />
                        </div>
                        <p className={itemTitleClassName}>{t("share_with_friends")}</p>


                    </div>
                </div>

                <div className={styles.actions}>
                    <Button
                        label={tMenu("try_first")}
                        type="button"
                        variant="secondary"
                        onClick={handleTryFirst}
                        fullWidth
                    />

                    <AuthSignUpButton mode="modal" oauthFlow="redirect">

                        <Button
                            label={tMenu("sign_up")}
                            type="button"
                            variant="primary"
                            onClick={handleSignUp}
                            fullWidth
                        />
                    </AuthSignUpButton>

                </div>
            </div>

        </Modal>
    )
}

export default LoginInfoModal
