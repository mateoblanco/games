import { triviaAtom } from "@/store/atoms/triviaAtom";
import styles from "./Results.module.scss";
import { useAtomValue } from "jotai";
import classNames from "classnames";

const Results = () => {
    const triviaData = useAtomValue(triviaAtom);

    return (
        <div className={styles.finished_game_container}>

            {triviaData.questions.map((question, questionIndex) => {
                const userAnswerIndex = question.userAnswerIndex;
                const answerCorrectIndex = question.answers.findIndex((answer) => answer.isCorrect);
                const userAnswered = userAnswerIndex !== null && userAnswerIndex !== undefined
                const userGotItRight = userAnswered && answerCorrectIndex === userAnswerIndex;
                const userGotItWrong = userAnswered && !userGotItRight
                const powerUp = question.powerUp;

                const containerClassnames = classNames(styles.finished_game_question, {
                    [styles.correct]: userGotItRight,
                    [styles.incorrect]: userGotItWrong,
                    [styles.notAnswered]: !userAnswered && powerUp !== "skip",
                });


                return (
                    <div key={`question-${questionIndex}`} className={containerClassnames}>
                        <p className={styles.finished_game_question_text}>{question.question}</p>
                        <div className={styles.finished_game_question_answers}>
                        {question.answers.map((answer, answerIndex) => {

                            const isAnswerCorrect = answer.isCorrect;

                            const answerClassnames = classNames(styles.finished_game_question_answer, {
                                [styles.correct]: userGotItRight && isAnswerCorrect,
                                [styles.incorrect]: answerIndex === userAnswerIndex && !isAnswerCorrect,
                            });

                            return (
                                <p key={`answer-${answerIndex}`} className={answerClassnames}>
                                    {answer.answer}
                                    </p>
                                )
                            })}
                        </div>
                    </div>
                )
            })}

        </div>
    );
};

export default Results;