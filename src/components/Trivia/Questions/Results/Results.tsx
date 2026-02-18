import { triviaAtom } from "@/store/atoms/triviaAtom";
import styles from "./Results.module.scss";
import { useAtomValue } from "jotai";
import classNames from "classnames";
import PowerUpButton from "@/components/common/PowerUpButton/PowerUpButton";
import TimerIcon from "@/assets/icons/timer.svg";

const Results = () => {
    const triviaData = useAtomValue(triviaAtom);

    return (
        <div className={styles.finished_game_container}>

            {triviaData.questions.map((question, questionIndex) => {
                const userAnswerIndex = question.userAnswerIndex;
                const userRepeatAnswerIndex = question.userRepeatAnswerIndex;
                const answerCorrectIndex = question.answers.findIndex((answer) => answer.isCorrect);
                const userAnswered = userAnswerIndex !== null && userAnswerIndex !== undefined;
                const hasRepeatAnswer = userRepeatAnswerIndex !== null && userRepeatAnswerIndex !== undefined;
                const powerUp = question.powerUp;

                const effectiveAnswerIndex = hasRepeatAnswer ? userRepeatAnswerIndex : userAnswerIndex;
                const userGotItRight = userAnswered && answerCorrectIndex === effectiveAnswerIndex;
                const userGotItWrong = userAnswered && !userGotItRight && powerUp !== "skip";

                const containerClassnames = classNames(styles.finished_game_question, {
                    [styles.correct]: userGotItRight,
                    [styles.incorrect]: userGotItWrong,
                    [styles.notAnswered]: !userAnswered && powerUp !== "skip",
                    [styles.skip]: powerUp === "skip",
                    [styles.bomb]: powerUp === "bomb",
                    [styles.repeat]: powerUp === "repeat",
                });


                return (
                    <div key={`question-${questionIndex}`} className={containerClassnames}>
                        {question.powerUp && <div className={styles.power_up_container}>
                            <PowerUpButton type={question.powerUp} viewMode={true} />
                        </div>}
                        {question.timeUp && <div className={styles.time_up_container}>
                            <TimerIcon width={14} height={14} />
                        </div>}
                        <p className={styles.finished_game_question_text}>{question.question}</p>
                        <div className={styles.finished_game_question_answers}>
                            {question.answers.map((answer, answerIndex) => {

                                const isAnswerCorrect = answer.isCorrect;
                                const isFirstAttempt = answerIndex === userAnswerIndex && !isAnswerCorrect;
                                const isRepeatAttempt = hasRepeatAnswer && answerIndex === userRepeatAnswerIndex && !isAnswerCorrect;

                                const answerClassnames = classNames(styles.finished_game_question_answer, {
                                    [styles.correct]: userGotItRight && isAnswerCorrect,
                                    [styles.incorrect]: isFirstAttempt || isRepeatAttempt,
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