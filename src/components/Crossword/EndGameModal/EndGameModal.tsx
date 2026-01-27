import Modal from "../../base/Modal/Modal";
import Button from "../../base/Button/Button";
import { useAtomValue } from "jotai";
import { crosswordAtom, FinishedGame } from "@/store/atoms/crosswordAtom";
import styles from "./EndGameModal.module.scss";
import { useTranslations } from "next-intl";

type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
    onTryAnotherTopic: () => void;
}

const EndGameModal = (props: Props) => {
    const crosswordData = useAtomValue(crosswordAtom);
    const t = useTranslations('Games.Crossword.FinishedGameModal');


    const handleReviewClues = () => {
        props.onOpenChange(false)
    }

    let title = ""
    let message = ""
    const timeMessage = `${String(crosswordData.gameTime?.minutes).padStart(2, "0")}:${String(crosswordData.gameTime?.seconds).padStart(2, "0")}`

    if (crosswordData.finishedGame === FinishedGame.WON) {
        title = t('well_done_title');
        message = t('well_done_message');
    } else if (crosswordData.finishedGame === FinishedGame.LOST) {
        title = t('almost_there_title');
        message = t('almost_there_message');
    } else if (crosswordData.finishedGame === FinishedGame.REVEALED) {
        title = t('puzzle_revealed_title');
        message = t('puzzle_revealed_message');
    }

    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange}>
            <div className={styles.modal_container}>
                <p className={styles.time}>{timeMessage}</p>
                <h3 className={styles.heading}>{title}</h3>
                <p className={styles.message}>{message}</p>
                <div className={styles.actions}>
                    <Button label={t('review_clues_label')} type="button" variant="secondary" onClick={handleReviewClues} />
                    <Button label={t('try_another_topic_label')} type="button" variant="crossword" onClick={props.onTryAnotherTopic} />
                </div>
            </div>
        </Modal>
    )
}

export default EndGameModal;