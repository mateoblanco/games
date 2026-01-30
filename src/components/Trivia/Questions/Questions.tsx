import { triviaAtom } from "@/store/atoms/triviaAtom";
import { useAtomValue } from "jotai";
import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./Questions.module.scss";
import Answer from "./Answer/Answer";
import classNames from "classnames";


const Questions = () => {

    const triviaData = useAtomValue(triviaAtom);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(triviaData.questions.findIndex(question => {
        return question.userAnswerIndex === null;
    }));
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const currentQuestion = triviaData.questions[currentQuestionIndex];

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    const handleNextQuestion = () => {

        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = setTimeout(() => {
            if (currentQuestionIndex < triviaData.questions.length - 1) {
                setCurrentQuestionIndex(currentQuestionIndex + 1);
            }
        }, 800);
    }

    const sortedAnswers = useMemo(() => [...currentQuestion.answers].sort((answerA, answerB) =>
        answerA.answer.localeCompare(answerB.answer)
    ), [currentQuestion.answers]);

    return (
        <>{!triviaData.finishedGame &&
        <div className={styles.container}>
                <div className={styles.question_container}>
                    <span className={styles.question_number}>{currentQuestionIndex + 1} / {triviaData.questions.length}</span>
                    <h1 className={styles.question}>{currentQuestion.question}</h1>
                </div>

                <div className={styles.answers_container}>
                    {sortedAnswers.map((answer, index) => {
                        return (
                            <Answer
                                key={index}
                                answer={answer}
                                onNextQuestion={handleNextQuestion}
                                answerIndex={index}
                                questionIndex={currentQuestionIndex}
                            />
                        )
                    })}
                </div>
            </div>
            }
        {triviaData.finishedGame && <div className={styles.finished_game_container}>
        {triviaData.questions.map((question, questionIndex) => {
            return (
                <div key={`question-${questionIndex}`} className={styles.finished_game_question}>
                    <p>{question.question}</p>

                        {question.answers.map((answer, answerIndex) => {
                              const isAnswerCorrect = answer.isCorrect;
                              const userAnswerIndex = triviaData.questions[questionIndex].userAnswerIndex;
                          
                               const answerClassnames = classNames(styles.finished_game_question_answer, {
                                [styles.correct]: userAnswerIndex!== null && userAnswerIndex!== undefined && isAnswerCorrect,
                                [styles.incorrect]: answerIndex === userAnswerIndex && !isAnswerCorrect,
                            });

                            
                            return (
                                <p key={`answer-${answerIndex}`} className={answerClassnames}>
                                    {answer.answer}
                                </p>
                            )
                        })}
                </div>
            )
        })}

    </div>}
    </>
    )
}

export default Questions;