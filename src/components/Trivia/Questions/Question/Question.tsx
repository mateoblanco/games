import { TriviaQuestion } from "@/store/atoms/triviaAtom";
import Answer from "./Answer/Answer";
import styles from "./Question.module.scss";
import { useAtom, } from "jotai";
import { useMemo, useState } from "react";
import { useScopedTriviaAtom } from "../../TriviaModeProvider";

type Props = {
    onNextQuestion: (questionId: string) => void;
    question: TriviaQuestion,
    currentQuestionIndex: number,
}

const getQuestionId = (question: TriviaQuestion, questionIndex: number) =>
    question.id ?? `legacy-question-${questionIndex}`;

const Question = (props: Props) => {

    const triviaAtom = useScopedTriviaAtom();
    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const [showResult, setShowResult] = useState<boolean>(true);
    const [repeatAttempts, setRepeatAttempts] = useState(0);
    const questionId = getQuestionId(props.question, props.currentQuestionIndex);
    const userAnswerId = props.question?.userAnswerId;
    const userRepeatAnswerId = props.question?.userRepeatAnswerId;
    const powerUp = props.question?.powerUp;
    const questionLocked = props.question.status === "timed_out" || props.question.status === "advancing";

    const displayAnswers = useMemo(() => {
        if (props.question.powerUp !== "bomb") {
            return props.question.answers;
        }
        const correctAnswer = props.question.answers.find(answer => answer.isCorrect);
        if (!correctAnswer) {
            return props.question.answers;
        }
        const incorrectAnswers = props.question.answers.filter(answer => !answer.isCorrect);
        const selectedIncorrectAnswers = incorrectAnswers.slice(0, 2);
        return [correctAnswer, ...selectedIncorrectAnswers];
    }, [props.question.answers, props.question.powerUp]);

    const handleClick = (answerId: string) => {
        if (questionLocked) {
            return;
        }
        const isRepeat = powerUp === "repeat";
        const canAnswerAgain = isRepeat && repeatAttempts === 1 && !showResult;
        const isFirstAnswer = userAnswerId === null || userAnswerId === undefined;
        const selectedAnswer = props.question.answers.find(answer => answer.id === answerId);

        if (!selectedAnswer) {
            return;
        }

        if (isFirstAnswer || canAnswerAgain) {
            if (canAnswerAgain) {
                setTriviaData(prev => {
                    const questions = [...prev.questions];
                    const question = questions[props.currentQuestionIndex];
                    if (!question || getQuestionId(question, props.currentQuestionIndex) !== questionId) {
                        return prev;
                    }
                    if (question.status === "timed_out" || question.status === "advancing") {
                        return prev;
                    }
                    questions[props.currentQuestionIndex] = {
                        ...question,
                        userRepeatAnswerId: answerId,
                        status: "answered",
                    };
                    return { ...prev, questions };
                });
            } else {
                setTriviaData(prev => {
                    const questions = [...prev.questions];
                    const question = questions[props.currentQuestionIndex];
                    if (!question || getQuestionId(question, props.currentQuestionIndex) !== questionId) {
                        return prev;
                    }
                    if (question.status === "timed_out" || question.status === "advancing") {
                        return prev;
                    }
                    questions[props.currentQuestionIndex] = {
                        ...question,
                        userAnswerId: answerId,
                        status: "answered",
                    };
                    return { ...prev, questions };
                });
            }

            const isUserAnswerCorrect = selectedAnswer.isCorrect;

            if (isRepeat) {
                if (isUserAnswerCorrect) {
                    setShowResult(true);
                    props.onNextQuestion(questionId);
                    return;
                }

                if (repeatAttempts === 0) {
                    setShowResult(false);
                    setRepeatAttempts(1);
                    return;
                }

                setShowResult(true);
                props.onNextQuestion(questionId);
                return;
            }

            setShowResult(true);
            props.onNextQuestion(questionId);
        }
    }

    return (
        <div className={styles.container}>
            <div className={styles.question_container}>
                <span className={styles.question_number}>{props.currentQuestionIndex + 1} / {triviaData.questions.length}</span>
                <h1 className={styles.question}>{props.question.question}</h1>
            </div>

            <div className={styles.answers_container}>
                {displayAnswers.map((answer) => {
                    return (
                        <Answer
                            key={answer.id}
                            answerId={answer.id}
                            answer={answer}
                            onClick={() => handleClick(answer.id)}
                            userAnswerId={userAnswerId}
                            userRepeatAnswerId={userRepeatAnswerId}
                            showResult={showResult}
                            disabled={questionLocked}
                        />
                    )
                })}
            </div>
        </div>
    )
}

export default Question;
