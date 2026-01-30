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

    const correctAnswersAmount = triviaData.finishedGame && triviaData.questions.filter(question => {
        const isAnswerCorrect = question.answers[question.userAnswerIndex!].isCorrect;
        return isAnswerCorrect;
    }).length!

    if (correctAnswersAmount !== undefined && correctAnswersAmount !== null && typeof correctAnswersAmount === 'number') {
        if (correctAnswersAmount === 0) {
            title = t('score_0_title');
            message = t('score_0_message');
        } else if (correctAnswersAmount <= 3) {
            title = t('score_3_title');
            message = t('score_3_message');
        } else if (correctAnswersAmount <= 5) {
            title = t('score_5_title');
            message = t('score_5_message');
        } else if (correctAnswersAmount <= 7) {
            title = t('score_7_title');
            message = t('score_7_message');
        } else if (correctAnswersAmount <= 9) {
            title = t('score_9_title');
            message = t('score_9_message');
        } else if (correctAnswersAmount === 10) {
            title = t('score_10_title');
            message = t('score_10_message');
        }
    }

    return (

        <Modal open={props.openModal} onOpenChange={props.onOpenChange}>
            <div className={styles.modal_container}>
                <p className={styles.time}>{timeMessage}</p>
                <p className={styles.correct_answers_amount}>{correctAnswersAmount}/{triviaData.questions.length}</p>
                <h3 className={styles.heading}>{title}</h3>
                <p className={styles.message}>{message}</p>
                <div className={styles.actions}>
                    <Button label={t('try_another_topic_label')} type="button" variant="trivia" onClick={props.onTryAnotherTopic} />
                    <Button label={t('review_answers_label')} type="button" variant="trivia" onClick={()=>props.onOpenChange(false)} />
                </div>
            </div>
        </Modal>
    )
}

export default EndGameModal;