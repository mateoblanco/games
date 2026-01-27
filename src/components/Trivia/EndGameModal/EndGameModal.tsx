import Modal from "../../base/Modal/Modal";
import Button from "../../base/Button/Button";
import { useAtomValue } from "jotai";
import styles from "./EndGameModal.module.scss";
import { useTranslations } from "next-intl";
import { triviaAtom } from "@/store/atoms/triviaAtom";

type Props = {
    openModal: boolean;
    onOpenChange: (open: boolean) => void;
    onTryAnotherTopic: () => void;
}

const EndGameModal = (props: Props) => {
    const triviaData = useAtomValue(triviaAtom);
    const t = useTranslations('Games.Trivia.FinishedGameModal');

    let title = ""
    let message = ""
    const timeMessage = `${String(triviaData.gameTime?.minutes).padStart(2, "0")}:${String(triviaData.gameTime?.seconds).padStart(2, "0")}`

    if (triviaData.finishedGame) {
        title = t('well_done_title');
        message = t('well_done_message');
    } else {
        title = t('almost_there_title');
        message = t('almost_there_message');
    }

    const correctAnswersAmount = triviaData.finishedGame && triviaData.questions.filter(question => {
        const isAnswerCorrect = question.answers[question.userAnswerIndex!].isCorrect;
        return isAnswerCorrect;
    }).length;

    return (
        <Modal open={props.openModal} onOpenChange={props.onOpenChange}>
            <div className={styles.modal_container}>
                <p className={styles.time}>{timeMessage}</p>
                <p className={styles.correct_answers_amount}>{correctAnswersAmount}/{triviaData.questions.length}</p>
                <h3 className={styles.heading}>{title}</h3>
                <p className={styles.message}>{message}</p>
                <div className={styles.actions}>
                    <Button label={t('try_another_topic_label')} type="button" variant="trivia" onClick={props.onTryAnotherTopic} />
                </div>
            </div>
        </Modal>
    )
}

export default EndGameModal;