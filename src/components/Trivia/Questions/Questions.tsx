import { triviaAtom } from "@/store/atoms/triviaAtom";
import { useAtomValue } from "jotai";
import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./Questions.module.scss";
import Answer from "./Answer/Answer";


const Questions = () => {

    const triviaData = useAtomValue(triviaAtom);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(triviaData.questions.findIndex(question=>{
        console.log("question",question)
        return question.userAnswerIndex===null;
    }));
    console.log("currentQuestionIndex",currentQuestionIndex)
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
        <div className={styles.container}>
            <h1 className={styles.question}>{currentQuestion.question}</h1>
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
    )
}

export default Questions;