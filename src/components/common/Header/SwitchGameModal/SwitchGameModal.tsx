import Modal from "../../../base/Modal/Modal";
import Button from "../../../base/Button/Button";
import styles from "./SwitchGameModal.module.scss";
import { useTranslations } from "next-intl";

type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
    onSwitchGame: () => void;
    onKeepPlaying   : () => void;
}

const SwitchGameModal = (props: Props) => {
    const t = useTranslations('Games.Common.SwitchGameModal');

    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange} disableCloseOutsideClicks={true}>
            <div className={styles.modal_container}>
                <h3 className={styles.heading}>{t('title')}</h3>
                <p className={styles.message}>{t('message')}</p>
                <div className={styles.actions}>
                    <Button label={t('switch_game_label')} type="button" variant="primary" onClick={props.onSwitchGame} />
                    <Button label={t('continue_label')} type="button" variant="secondary" onClick={props.onKeepPlaying} />
                </div>
            </div>
        </Modal>
    )
}

export default SwitchGameModal;