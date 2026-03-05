import styles from "./Results.module.scss";
import { useAtomValue } from "jotai";
import classNames from "classnames";
import PowerUpButton from "@/components/common/PowerUpButton/PowerUpButton";
import TimerIcon from "@/assets/icons/timer.svg";
import { useScopedTriviaAtom } from "../../TriviaModeProvider";

const Results = () => {
    const triviaAtom = useScopedTriviaAtom();
    const triviaData = useAtomValue(triviaAtom);

    return (
        <div className={styles.finished_game_container}>

            {triviaData.questions.map((question, questionIndex) => {
                const userAnswerId = question.userAnswerId;
                const userRepeatAnswerId = question.userRepeatAnswerId;
                const answerCorrectId = question.revealedCorrectAnswerId ?? question.answers.find((answer) => answer.isCorrect)?.id;
                const userAnswered = userAnswerId !== null && userAnswerId !== undefined;
                const hasRepeatAnswer = userRepeatAnswerId !== null && userRepeatAnswerId !== undefined;
                const powerUp = question.powerUp;

                const effectiveAnswerId = hasRepeatAnswer ? userRepeatAnswerId : userAnswerId;
                const userGotItRight = userAnswered && answerCorrectId === effectiveAnswerId;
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
                            {question.answers.map((answer) => {

                                const isAnswerCorrect = answer.id === answerCorrectId;
                                const isFirstAttempt = answer.id === userAnswerId && !isAnswerCorrect;
                                const isRepeatAttempt = hasRepeatAnswer && answer.id === userRepeatAnswerId && !isAnswerCorrect;

                                const answerClassnames = classNames(styles.finished_game_question_answer, {
                                    [styles.correct]: userGotItRight && isAnswerCorrect,
                                    [styles.incorrect]: isFirstAttempt || isRepeatAttempt,
                                });

                                return (
                                    <p key={answer.id} className={answerClassnames}>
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
