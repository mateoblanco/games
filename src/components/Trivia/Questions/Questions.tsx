import { triviaAtom, TriviaQuestion } from "@/store/atoms/triviaAtom";
import { useAtomValue } from "jotai";
import Question from "./Question/Question";
import Results from "./Results/Results";


type Props = {
    onNextQuestion: () => void;
    currentQuestion: TriviaQuestion,
    currentQuestionIndex: number,
};

const Questions = (props: Props) => {
    const triviaData = useAtomValue(triviaAtom);


    return (
        <>
            {!triviaData.finishedGame &&
                <Question
                    key={`question-${props.currentQuestionIndex}-${props.currentQuestion?.powerUp ?? "none"}`}
                    onNextQuestion={props.onNextQuestion}
                    question={props.currentQuestion}
                    currentQuestionIndex={props.currentQuestionIndex}
                />
            }
            
            {triviaData.finishedGame && (
                <Results />
            )}
        </>
    )
}

export default Questions;