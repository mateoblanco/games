import { triviaAtom, TriviaQuestion } from "@/store/atoms/triviaAtom";
import Answer from "./Answer/Answer";
import styles from "./Question.module.scss";
import { useAtom, } from "jotai";
import { useState } from "react";

type Props = {
    onNextQuestion: () => void;
    question: TriviaQuestion,
    currentQuestionIndex: number,
}

const Question = (props: Props) => {

    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const [showResult, setShowResult] = useState<boolean>(true);
    const [repeatAttempts, setRepeatAttempts] = useState(0);
    const userAnswerIndex = props.question?.userAnswerIndex;
    const userRepeatAnswerIndex = props.question?.userRepeatAnswerIndex;
    const powerUp = props.question?.powerUp;



    const handleClick = (answerIndex: number) => {
        const isRepeat = powerUp === "repeat";
        const canAnswerAgain = isRepeat && repeatAttempts === 1 && !showResult;

        if (userAnswerIndex === null || userAnswerIndex === undefined || canAnswerAgain) {

            const userAnswer = props.question.answers[answerIndex];

            if (canAnswerAgain) {
                setTriviaData(prev => {
                    const questions = [...prev.questions];
                    questions[props.currentQuestionIndex] = {
                        ...questions[props.currentQuestionIndex],
                        userRepeatAnswerIndex: answerIndex,
                    };
                    return { ...prev, questions };
                });
            } else {
                setTriviaData(prev => {
                    const questions = [...prev.questions];
                    questions[props.currentQuestionIndex] = {
                        ...questions[props.currentQuestionIndex],
                        userAnswerIndex: answerIndex,
                    };
                    return { ...prev, questions };
                });
            }

            const isUserAnswerCorrect = userAnswer.isCorrect;

            if (isRepeat) {
                if (isUserAnswerCorrect) {
                    setShowResult(true);
                    props.onNextQuestion();
                    return;
                }

                if (repeatAttempts === 0) {
                    setShowResult(false);
                    setRepeatAttempts(1);
                    return;
                }

                setShowResult(true);
                props.onNextQuestion();
                return;
            }

            setShowResult(true);
            props.onNextQuestion();
        }
    }

    const getQuestionAnswers = () => {
        if (props.question.powerUp === "bomb") {
            const correctAnswer = props.question.answers.find(answer => answer.isCorrect)!
            const incorrectAnswers = props.question.answers.filter(answer => !answer.isCorrect).splice(0, 2)!

            const sortedQuestions = [correctAnswer, ...incorrectAnswers].sort((questionA, questionB) =>
                questionA.answer.localeCompare(questionB.answer)
            );
            return sortedQuestions
        }
        return props.question.answers;
    }

    return (
        <div className={styles.container}>
            <div className={styles.question_container}>
                <span className={styles.question_number}>{props.currentQuestionIndex + 1} / {triviaData.questions.length}</span>
                <h1 className={styles.question}>{props.question.question}</h1>
            </div>

            <div className={styles.answers_container}>
                {getQuestionAnswers().map((answer, index) => {
                    return (
                        <Answer
                            key={answer.answer}
                            answer={answer}
                            onClick={() => handleClick(index)}
                            userAnswerIndex={userAnswerIndex}
                            userRepeatAnswerIndex={userRepeatAnswerIndex}
                            answerIndex={index}
                            questionIndex={props.currentQuestionIndex}
                            showResult={showResult}
                        />
                    )
                })}
            </div>
        </div>
    )
}

export default Question;