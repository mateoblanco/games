import Modal from "../../../base/Modal/Modal";
import Button from "../../../base/Button/Button";
import styles from "./QuitModal.module.scss";
import { useTranslations } from "next-intl";

type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
    onQuit: () => Promise<void> | void;
    onKeepPlaying: () => void;
    isQuitting?: boolean;
}

const QuitModal = (props: Props) => {
    const t = useTranslations('Games.Common.QuitModal');

    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange} disableCloseOutsideClicks={true}>
            <div className={styles.modal_container}>
                <h3 className={styles.heading}>{t('title')}</h3>
                <p className={styles.message}>{t('message')}</p>
                {/* {props.isQuitting && <p className={styles.loading_message}>{t('quitting_message')}</p>} */}
                <div className={styles.actions}>
                    <Button label={t('quit_label')} type="button" variant="primary" onClick={props.onQuit} disabled={props.isQuitting} />
                    <Button label={t('continue_label')} type="button" variant="secondary" onClick={props.onKeepPlaying} disabled={props.isQuitting} />
                </div>
            </div>
        </Modal>
    )
}

export default QuitModal;