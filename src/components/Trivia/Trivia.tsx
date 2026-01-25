import { useEffect, useState } from "react";
import styles from "./Trivia.module.scss";
import { emptyGameData, gameAtom, GameType } from "@/store/atoms/gameAtom";
import { emptyTriviaData, triviaAtom } from "@/store/atoms/triviaAtom";
import { useAtom, useSetAtom } from "jotai";
import StartGame from "../common/StartGame/StartGame";
import Header from "./Header/Header";
import Questions from "./Questions/Questions";
import EndGameModal from "./EndGameModal/EndGameModal";

const Trivia = () => {
    const [startGame, setStartGame] = useState(false);
    const setGameData = useSetAtom(gameAtom);
    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);

    // Check if the game is won
    useEffect(() => {
        if (triviaData.finishedGame) return;

        const allComplete = triviaData.questions.every((question) =>
            question.userAnswerIndex !== undefined && question.userAnswerIndex !== null
        );

        if (allComplete) {
            setTriviaData(prev => ({
                ...prev,
                finishedGame: true,
            }));
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setOpenFinishedGameModal(true);
        }
    }, [
        triviaData.questions,
        triviaData.finishedGame,
        setTriviaData,
    ]);

    const handleStart = () => {
        setStartGame(true);
    }
    const handleCancel = () => {
        setGameData(emptyGameData);
        setTriviaData(emptyTriviaData);
    }


    const handleTryAnotherTopic = () => {
        setGameData(emptyGameData);
        setTriviaData(emptyTriviaData);
        setStartGame(false);
        setOpenFinishedGameModal(false);
    }

    const renderGame = () => {
        if (startGame) {
            return <>
                <Header />
                <div className={styles.container}>
                    <Questions />
                </div>
                <EndGameModal
                    openModal={openFinishedGameModal}
                    onOpenChange={setOpenFinishedGameModal}
                    onTryAnotherTopic={handleTryAnotherTopic}
                />
            </>
        } else {
            return <StartGame
                onStart={handleStart}
                onCancel={handleCancel}
                gameType={GameType.TRIVIA}
            />
        }
    }

    return renderGame()
}

export default Trivia;