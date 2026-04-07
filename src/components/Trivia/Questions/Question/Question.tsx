import { TriviaQuestion } from "@/store/atoms/triviaAtom";
import Answer from "./Answer/Answer";
import styles from "./Question.module.scss";
import { AnimatePresence, motion } from "motion/react";
import DesignArtsIcon from "@/assets/icons/design_arts.svg";
import FoodIcon from "@/assets/icons/food.svg";
import GeographyIcon from "@/assets/icons/geography.svg";
import MusicIcon from "@/assets/icons/music.svg";
import MoviesIcon from "@/assets/icons/movies.svg";
import NatureIcon from "@/assets/icons/nature.svg";
import PhilosophyIcon from "@/assets/icons/philosophy.svg";
import PsychologyIcon from "@/assets/icons/psychology.svg";
import HistoryIcon from "@/assets/icons/history.svg";
import ScienceIcon from "@/assets/icons/science.svg";
import PopCultureIcon from "@/assets/icons/pop_culture.svg";
import SportsIcon from "@/assets/icons/sports.svg";
import TechnologyIcon from "@/assets/icons/technology.svg";
import SpaceIcon from "@/assets/icons/space.svg";
import { TopicCategory } from "@/server/logic/types";
import classNames from "classnames";
import useTopicCategoryLabel from "@/components/common/helpers/useTopicCategoryLabel";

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
  const getTopicCategoryLabel = useTopicCategoryLabel();

  const currentAnswerIsLockedByRepeat =
    question.powerUp === "repeat" && question.userAnswerId !== null && question.userRepeatAnswerId === null;

  const categoryBadge = () => {
    let Icon;
    switch (question.category) {
      case TopicCategory.MOVIES_TV:
        Icon = MoviesIcon;
        break;
      case TopicCategory.POP_CULTURE:
        Icon = PopCultureIcon;
        break;
      case TopicCategory.MUSIC:
        Icon = MusicIcon;
        break;
      case TopicCategory.ARTS_AND_DESIGN:
        Icon = DesignArtsIcon;
        break;
      case TopicCategory.HISTORY:
        Icon = HistoryIcon;
        break;
      case TopicCategory.PHILOSOPHY:
        Icon = PhilosophyIcon;
        break;
      case TopicCategory.PSYCHOLOGY_AND_SOCIETY:
        Icon = PsychologyIcon;
        break;
      case TopicCategory.SCIENCE:
        Icon = ScienceIcon;
        break;
      case TopicCategory.SPACE:
        Icon = SpaceIcon;
        break;
      case TopicCategory.TECHNOLOGY_AND_ENGINEERING:
        Icon = TechnologyIcon;
        break;
      case TopicCategory.NATURE_AND_ANIMALS:
        Icon = NatureIcon;
        break;
      case TopicCategory.GEOGRAPHY:
        Icon = GeographyIcon;
        break;
      case TopicCategory.SPORTS:
        Icon = SportsIcon;
        break;
      case TopicCategory.FOOD_AND_DRINK:
        Icon = FoodIcon;
        break;
      default:
        Icon = null;
        break;
    }

    const categoryLabel = getTopicCategoryLabel(question.category);

    if (!Icon || !categoryLabel) {
      return null;
    }

    const badgeClassnames = classNames(styles.category_badge, {
      [styles.movies]: question.category === TopicCategory.MOVIES_TV,
      [styles.pop_culture]: question.category === TopicCategory.POP_CULTURE,
      [styles.music]: question.category === TopicCategory.MUSIC,
      [styles.arts_and_design]: question.category === TopicCategory.ARTS_AND_DESIGN,
      [styles.history]: question.category === TopicCategory.HISTORY,
      [styles.philosophy]: question.category === TopicCategory.PHILOSOPHY,
      [styles.psychology]: question.category === TopicCategory.PSYCHOLOGY_AND_SOCIETY,
      [styles.science]: question.category === TopicCategory.SCIENCE,
      [styles.space]: question.category === TopicCategory.SPACE,
      [styles.technology]: question.category === TopicCategory.TECHNOLOGY_AND_ENGINEERING,
      [styles.nature]: question.category === TopicCategory.NATURE_AND_ANIMALS,
      [styles.geography]: question.category === TopicCategory.GEOGRAPHY,
      [styles.sports]: question.category === TopicCategory.SPORTS,
      [styles.food]: question.category === TopicCategory.FOOD_AND_DRINK,
    });

    return (
      <span className={badgeClassnames}>
        <Icon width={16} height={16} />
        {categoryLabel}
      </span>
    );
  };

  return (
    <div className={styles.container}>
      <div className={styles.question_container}>
        <div className={styles.badge_container}>
          {question.category && props.dailyGame && categoryBadge()}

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
