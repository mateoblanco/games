import classNames from "classnames";
import styles from "./Answer.module.scss";
import { TriviaAnswer, triviaAtom } from "@/store/atoms/triviaAtom";
import { useAtom } from "jotai";
import { Button as BaseButton } from '@base-ui/react/button';

type Props = {
    answer: TriviaAnswer;
    onNextQuestion: () => void;
    answerIndex: number;
    questionIndex: number;
}

const Answer = (props: Props) => {
    const [triviaData, setTriviaData] = useAtom(triviaAtom);

    const isAnswerCorrect = props.answer.isCorrect;
    const userAnswerIndex = triviaData.questions[props.questionIndex].userAnswerIndex;

    const handleClick = () => {
        if(userAnswerIndex === null || userAnswerIndex === undefined) {
        setTriviaData(prev => {
            const questions = [...prev.questions];
            questions[props.questionIndex] = {
                ...questions[props.questionIndex],
                userAnswerIndex: props.answerIndex,
            };
            return { ...prev, questions };
        });
        props.onNextQuestion();
    }
    }

   


    const answerClassnames = classNames(styles.answer, {
        [styles.correct]: userAnswerIndex!== null && userAnswerIndex!== undefined && isAnswerCorrect,
        [styles.incorrect]: props.answerIndex === userAnswerIndex && !isAnswerCorrect,
    });



    return (
        <BaseButton
            type="button"
            className={answerClassnames}
            onClick={handleClick}
            disabled={userAnswerIndex !== null && userAnswerIndex !== undefined}
        >
            {props.answer.answer}
        </BaseButton>

    );
};

export default Answer;