import Button from "@/components/base/Button/Button";
import Modal from "@/components/base/Modal/Modal";
import { AuthSignInButton, AuthSignUpButton } from "@/components/common/AuthRedirectButtons/AuthRedirectButtons";
import styles from "./GuestModal.module.scss";
import { useTranslations } from "next-intl";
import { GameType } from "@/store/atoms/common";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { Form } from '@base-ui/react/form';
import type { FormEvent } from "react";


type Props = {
    open: boolean;
    playerName: string;
    onPlayerNameChange: (value: string) => void;
    onContinueAsGuest: () => void;
    gameType: GameType;
}

const GuestModal = (props: Props) => {
    const t = useTranslations("Games.Public");

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        props.onContinueAsGuest();
    };

    return (
        <Modal
            open={props.open}
            onOpenChange={() => { }}
            disableCloseOutsideClicks
            withoutBorder
        >
            <div className={styles.guest_modal}>
                <h3 className={styles.guest_modal_title}>{t("guest_modal_title")}</h3>
                <p className={styles.guest_modal_description}>{t("guest_modal_description")}</p>

                <div className={styles.guest_modal_buttons}>

                    <AuthSignInButton mode="modal" oauthFlow="redirect" >
                        <Button
                            type="button"
                            variant="secondary"
                            label={t("sign_in_label")}
                            fullWidth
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
                            label={t("sign_up_label")}
                            fullWidth
                            onClick={() => {
                                trackEvent({
                                    eventName: "Signup",
                                })
                            }}
                        />
                    </AuthSignUpButton>
                </div>

                <div className={styles.guest_modal_divider}>{t("guest_modal_divider")}</div>

                <Form className={styles.guest_modal_form} onSubmit={handleSubmit}>
                    <input
                        id="public-game-name"
                        className={styles.field}
                        value={props.playerName}
                        onChange={(event) => props.onPlayerNameChange(event.target.value)}
                        placeholder={t("player_name_placeholder")}
                        maxLength={40}
                    />

                    <Button
                        type="submit"
                        variant={props.gameType}
                        label={t("guest_modal_guest_label")}
                        disabled={props.playerName.trim().length === 0}
                        fullWidth
                    />
                </Form>
            </div>
        </Modal>
    )
}

export default GuestModal;
