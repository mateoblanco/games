import classNames from "classnames";
import { Button as BaseButton } from "@base-ui/react/button";
import styles from "./Answer.module.scss";
import { AnimatePresence, motion } from "motion/react";
import CorrectDeco1 from "../../../../../assets/icons/correct_deco_1.svg";
import CorrectDeco2 from "../../../../../assets/icons/correct_deco_2.svg";

type Props = {
  answer: string;
  onClick: () => void;
  disabled?: boolean;
  isCorrect?: boolean;
  showCorrectAnswer?: boolean;
  isIncorrect?: boolean;
  isPendingValidation?: boolean;
  answerIndex: number;
};

const Answer = (props: Props) => {

  const hasResolvedResult = Boolean(props.isCorrect || props.isIncorrect || props.showCorrectAnswer);

  const answerClassnames = classNames(styles.answer, {
    [styles.correct]: Boolean(props.isCorrect),
    [styles.revealed_correct]: Boolean(props.showCorrectAnswer),
    [styles.incorrect]: Boolean(props.isIncorrect),
    [styles.pending_validation]: Boolean(props.isPendingValidation && !hasResolvedResult),
  });

  const buttonVariants = {
    ready: {
      scale: 1,
      y: 0,
      opacity: 1,
    },
    correct: {
      scale: 1.05,
    },
    revealed_correct: {
      scale: 1,
    },
    incorrect: {
      x: [0, -6, 6, -4, 4, -2, 2, 0],
      transition: {
        duration: 0.3,
        ease: "easeInOut" as const,
      },
    },
    pending_validation: {
      scale: 0.95,
      y: 2,
    },

  };

  return (
    <motion.div className={styles.wrapper}
      initial={{
        scale: 1,
        opacity: 0,
        y: 10
      }}
      animate={{
        scale: 1,
        opacity: 1,
        y: 0,
        transition: {
          delay: props.answerIndex * 0.1,
        }
      }}
      exit={{
        opacity: 0,
        scale: 0,
      }}


    >

      <motion.div
        variants={buttonVariants}
        initial="initial"
        animate={
          props.isCorrect
            ? "correct"
            : props.isIncorrect
              ? "incorrect"
              : props.showCorrectAnswer
                ? "revealed_correct"
                : props.isPendingValidation && !hasResolvedResult
                  ? "pending_validation"
                  : "ready"
        }

      >
        <BaseButton
          className={answerClassnames}
          disabled={Boolean(props.disabled)}
          onClick={props.onClick}
        >
          {props.answer}
        </BaseButton>
      </motion.div>
      <AnimatePresence>
        {props.isCorrect && <motion.span key="correct_test_2" className={styles.correct_test}
          initial={{ opacity: 0, transform: "scale(1.08,1.3)" }}
          animate={{ opacity: 0.2, transform: "scale(1.12,1.55)" }}
          exit={{ opacity: 0, transform: "scale(1,1)" }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          style={{ borderRadius: 18 }}
        />}
        {props.isCorrect && <motion.span key="correct_test_1" className={styles.correct_test}
          initial={{ opacity: 0, transform: "scale(1,1)" }}
          animate={{ opacity: 0.5, transform: "scale(1.08,1.3)" }}
          exit={{ opacity: 0, transform: "scale(1,1)" }}
          transition={{ duration: 0.1, ease: "easeInOut" }}
          style={{ borderRadius: 15 }}
        />}

        {props.isCorrect && <motion.span key="correct_deco_1" className={styles.correct_deco_1}
          initial={{ opacity: 0, transform: "scale(0)", bottom: 0, right: 0 }}
          animate={{ opacity: 1, transform: "scale(1.1)", bottom: "-15px", right: "-22px" }}
          exit={{ opacity: 0, transform: "scale(0)", bottom: 0, right: 0 }}
          transition={{ duration: 0.1, ease: "easeInOut" }}
        >


          <CorrectDeco1 width={16} height={20} />
        </motion.span>}
        {props.isCorrect && <motion.span key="correct_deco_2" className={styles.correct_deco_2}
          initial={{ opacity: 0, transform: "scale(0) rotate(0deg)", top: 0, left: 0 }}
          animate={{ opacity: 1, transform: "scale(1.2) rotate(0deg)", top: "-12px", left: "-23px" }}
          exit={{ opacity: 0, transform: "scale(0) rotate(0deg)", top: 0, left: 0 }}
          transition={{ duration: 0.1, ease: "easeInOut" }}
        >
          <CorrectDeco2 width={16} height={20} />
        </motion.span>}

      </AnimatePresence>
    </motion.div>
  );
};

export default Answer;
