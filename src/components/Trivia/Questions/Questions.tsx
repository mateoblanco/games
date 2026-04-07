import { TriviaQuestion } from "@/store/atoms/triviaAtom";
import Question from "./Question/Question";
import Results from "./Results/Results";

type Props = {
  finishedGame: boolean;
  currentQuestion: TriviaQuestion | null;
  currentQuestionIndex: number;
  totalQuestions: number;
  onSelectAnswer: (answerId: string) => void;
  disabled?: boolean;
  pendingAnswerId?: string | null;
  dailyGame?: boolean;
};

const Questions = (props: Props) => {
  if (props.finishedGame) {
    return <Results />;
  }

  if (!props.currentQuestion) {
    return null;
  }

  return (
    <Question
      key={`question-${props.currentQuestion.id}`}
      onSelectAnswer={props.onSelectAnswer}
      question={props.currentQuestion}
      currentQuestionIndex={props.currentQuestionIndex}
      totalQuestions={props.totalQuestions}
      disabled={props.disabled}
      pendingAnswerId={props.pendingAnswerId}
      dailyGame={props.dailyGame}
    />
  );
};

export default Questions;
