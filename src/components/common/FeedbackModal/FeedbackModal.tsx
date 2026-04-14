import Modal from "@/components/base/Modal/Modal";
import Button from "@/components/base/Button/Button";
import { EnvHelper } from "@/utils/EnvHelper";
import styles from "./FeedbackModal.module.scss";
import { useEffect, useState } from "react";
import { useForm } from "@formspree/react";
import { useTranslations } from "next-intl";

type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
}

type FeedbackFormProps = Props & {
    formKey: string;
}

const FeedbackForm = ({ formKey, onOpenChange }: FeedbackFormProps) => {
    const [state, handleSubmit] = useForm(formKey);
    const [message, setMessage] = useState("");
    const isMessageEmpty = !message.trim();
    const tCommon = useTranslations('FeedbackModal');

    useEffect(() => {
        if (state.succeeded) {
            onOpenChange(false);
        }
    }, [onOpenChange, state.succeeded]);

    return (
        <div className={styles.modal_container}>
            <h3 className={styles.heading}>{tCommon("title")}</h3>
            <p className={styles.message}>{tCommon("message")}</p>
            <form onSubmit={handleSubmit} className={styles.form}>
                <textarea
                    id="message"
                    name="message"
                    placeholder={tCommon("placeholder")}
                    className={styles.textarea}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                />
                <div className={styles.actions}>
                    <Button type="submit" disabled={state.submitting || isMessageEmpty} isLoading={state.submitting} label={tCommon("send_label")} variant="primary" fullWidth />
                    <Button type="button" disabled={state.submitting} label={tCommon("cancel_label")} variant="secondary" fullWidth onClick={() => onOpenChange(false)} />
                </div>
            </form>
        </div>
    )
}

const FeedbackModal = (props: Props) => {
    const formKey = EnvHelper.public.formspreeProjectId;

    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange}>
            {formKey ? <FeedbackForm key={String(props.openModal)} {...props} formKey={formKey} /> : null}
        </Modal>
    )
}

export default FeedbackModal;
