import { TriviaQuestion } from "@/store/atoms/triviaAtom";
import Answer from "./Answer/Answer";
import styles from "./Question.module.scss";
import { AnimatePresence, motion } from "motion/react";
import TopicCategoryBadge from "@/components/common/TopicCategoryBadge/TopicCategoryBadge";

type Props = {
  onSelectAnswer: (answerId: string) => void;
  question: TriviaQuestion;
  currentQuestionIndex: number;
  totalQuestions: number;
  disabled?: boolean;
  pendingAnswerId?: string | null;
  dailyGame?: boolean;
};

const Question = (props: Props) => {
  const { question } = props;

  const displayAnswers = question.answers.filter(
    (answer) => !question.hiddenAnswerIds.includes(answer.id)
  );

  const currentAnswerIsLockedByRepeat =
    question.powerUp === "repeat" && question.userAnswerId !== null && question.userRepeatAnswerId === null;

  return (
    <div className={styles.container}>
      <div className={styles.question_container}>
        <div className={styles.badge_container}>
          {question.category && props.dailyGame && (
            <TopicCategoryBadge category={question.category} size="small" />
          )}

          <span className={styles.question_number}>
            {props.currentQuestionIndex + 1} / {props.totalQuestions}
          </span>
        </div>

        <motion.h1 className={styles.question}
          initial={{ opacity: 0, y: 2 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 2 }}
          transition={{ duration: 0.1, ease: "easeInOut" }}
        >
          {question.question}
        </motion.h1>
      </div>

      <div className={styles.answers_container}>
        <AnimatePresence>

          {displayAnswers.map((answer, index) => {
            const isRevealedCorrectAnswer = question.revealedCorrectAnswerId === answer.id;
            const isSelectedByUser =
              question.userAnswerId === answer.id || question.userRepeatAnswerId === answer.id;
            const isCorrect = isRevealedCorrectAnswer && isSelectedByUser;
            const showCorrectAnswer = isRevealedCorrectAnswer && !isSelectedByUser;
            const isFirstAttemptWrong =
              question.userAnswerId === answer.id &&
              question.userAnswerId !== null &&
              question.userAnswerId !== question.revealedCorrectAnswerId;
            const isRepeatAttemptWrong =
              question.userRepeatAnswerId === answer.id &&
              question.userRepeatAnswerId !== null &&
              question.userRepeatAnswerId !== question.revealedCorrectAnswerId;
            const isDisabledByRepeatFirstAttempt =
              currentAnswerIsLockedByRepeat &&
              question.userAnswerId === answer.id &&
              question.userRepeatAnswerId === null;

            return (
              <Answer
                key={answer.id}
                answerIndex={index}
                answer={answer.answer}
                onClick={() => props.onSelectAnswer(answer.id)}
                isCorrect={isCorrect}
                showCorrectAnswer={showCorrectAnswer}
                isIncorrect={isFirstAttemptWrong || isRepeatAttemptWrong}
                isPendingValidation={props.pendingAnswerId === answer.id}
                disabled={
                  Boolean(props.disabled) ||
                  question.status === "timed_out" ||
                  question.status === "advancing" ||
                  question.isResolved ||
                  isDisabledByRepeatFirstAttempt
                }
              />
            );
          })}
        </AnimatePresence>
      </div>

    </div>
  );
};

export default Question;
