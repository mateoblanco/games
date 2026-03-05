import classNames from "classnames";
import { Button as BaseButton } from "@base-ui/react/button";
import styles from "./Answer.module.scss";

type Props = {
  answer: string;
  onClick: () => void;
  disabled?: boolean;
  isCorrect?: boolean;
  isIncorrect?: boolean;
  isPendingValidation?: boolean;
};

const Answer = (props: Props) => {
  const hasResolvedResult = Boolean(props.isCorrect || props.isIncorrect);
  const answerClassnames = classNames(styles.answer, {
    [styles.correct]: Boolean(props.isCorrect),
    [styles.incorrect]: Boolean(props.isIncorrect),
    [styles.pending_validation]: Boolean(props.isPendingValidation && !hasResolvedResult),
  });

  return (
    <BaseButton
      type="button"
      className={answerClassnames}
      onClick={props.onClick}
      disabled={Boolean(props.disabled)}
    >
      {props.answer}
    </BaseButton>
  );
};

export default Answer;
