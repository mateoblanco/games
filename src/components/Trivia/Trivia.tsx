import { useEffect, useState } from "react";
import styles from "./Trivia.module.scss";
import { GameType } from "@/store/atoms/gameAtom";
import { triviaAtom } from "@/store/atoms/triviaAtom";
import { useAtom } from "jotai";
import StartGame from "../common/StartGame/StartGame";
import Questions from "./Questions/Questions";
import EndGameModal from "./EndGameModal/EndGameModal";
import Header from "../common/Header/Header";
import { useSetEmptyData } from "@/store/atoms/setters";

const Trivia = () => {
    const [startGame, setStartGame] = useState(false);
    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
    const setEmptyData = useSetEmptyData();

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
        setEmptyData();
    }


    const handleTryAnotherTopic = () => {
        setEmptyData();

        setStartGame(false);
        setOpenFinishedGameModal(false);
    }

    const setTime = (time: { minutes: number, seconds: number }) => {
        setTriviaData(prev => ({
            ...prev,
            gameTime: time,
        }));
    }


    const renderGame = () => {
        const gameAlreadyStarted = triviaData.gameTime.minutes > 0 || triviaData.gameTime.seconds > 0;
        if (startGame || gameAlreadyStarted) {
            return <>
                <Header
                    isGameFinished={Boolean(triviaData.finishedGame)}
                    setTime={setTime}
                    time={triviaData.gameTime!}
                />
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
