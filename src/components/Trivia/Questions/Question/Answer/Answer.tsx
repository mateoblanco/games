import classNames from "classnames";
import styles from "./Answer.module.scss";
import { TriviaAnswer } from "@/store/atoms/triviaAtom";
import { Button as BaseButton } from '@base-ui/react/button';

type Props = {
    answerId: string;
    answer: TriviaAnswer;
    onClick: () => void;
    userAnswerId?: string | null;
    userRepeatAnswerId?: string | null;
    showResult: boolean;
    disabled?: boolean;
}

const Answer = (props: Props) => {
    const isFirstAttempt = props.answerId === props.userAnswerId && !props.answer.isCorrect;
    const isRepeatAttempt = props.answerId === props.userRepeatAnswerId && !props.answer.isCorrect;
    const hasAnswered = props.userAnswerId !== null && props.userAnswerId !== undefined;

    const answerClassnames = classNames(styles.answer, {
        [styles.correct]: props.showResult && hasAnswered && props.answer.isCorrect,
        [styles.incorrect]: isFirstAttempt || (props.showResult && isRepeatAttempt),
    });

    const isDisabledByFirstAttempt = isFirstAttempt && props.userRepeatAnswerId === undefined;

    return (
        <BaseButton
            type="button"
            className={answerClassnames}
            onClick={props.onClick}
            disabled={Boolean(props.disabled) || (props.showResult && hasAnswered) || isDisabledByFirstAttempt}
        >
            {props.answer.answer}
        </BaseButton>

    );
};

export default Answer;
