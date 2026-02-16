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
    showResult:boolean
}

const Answer = (props: Props) => {
    const answerClassnames = classNames(styles.answer, {
        [styles.correct]: props.showResult &&props.userAnswerIndex !== null && props.userAnswerIndex !== undefined && props.answer.isCorrect,
        [styles.incorrect]: props.answerIndex === props.userAnswerIndex && !props.answer.isCorrect,
    });


    return (
        <BaseButton
            type="button"
            className={answerClassnames}
            onClick={props.onClick}
            disabled={ props.showResult && props.userAnswerIndex !== null && props.userAnswerIndex !== undefined}
        >
            {props.answer.answer}
        </BaseButton>

    );
};

export default Answer;