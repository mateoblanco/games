import classNames from "classnames";
import styles from "./Answer.module.scss";
import { TriviaAnswer } from "@/store/atoms/triviaAtom";
import { Button as BaseButton } from '@base-ui/react/button';

type Props = {
    answer: TriviaAnswer;
    onClick: () => void;
    answerIndex: number;
    questionIndex: number;
    userAnswerIndex?: number | null;
    userRepeatAnswerIndex?: number | null;
    showResult:boolean
}

const Answer = (props: Props) => {
    const isFirstAttempt = props.answerIndex === props.userAnswerIndex && !props.answer.isCorrect;
    const isRepeatAttempt = props.answerIndex === props.userRepeatAnswerIndex && !props.answer.isCorrect;
    const hasAnswered = props.userAnswerIndex !== null && props.userAnswerIndex !== undefined;

    const answerClassnames = classNames(styles.answer, {
        [styles.correct]: props.showResult && hasAnswered && props.answer.isCorrect,
        [styles.incorrect]: isFirstAttempt || (props.showResult && isRepeatAttempt),
    });

    const isDisabledByFirstAttempt = isFirstAttempt && props.userRepeatAnswerIndex === undefined;

    return (
        <BaseButton
            type="button"
            className={answerClassnames}
            onClick={props.onClick}
            disabled={(props.showResult && hasAnswered) || isDisabledByFirstAttempt}
        >
            {props.answer.answer}
        </BaseButton>

    );
};

export default Answer;