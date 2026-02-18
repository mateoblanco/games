import { useEffect, useRef, useState } from "react";
import { GameType } from "@/store/atoms/gameAtom";
import { triviaAtom } from "@/store/atoms/triviaAtom";
import { useAtom } from "jotai";
import StartGame from "../common/StartGame/StartGame";
import Questions from "./Questions/Questions";
import Header from "../common/Header/Header";
import { useSetEmptyData } from "@/store/atoms/setters";
import { useTranslations } from "next-intl";
import { GameConfig, PowerUp, TimerMode } from "@/store/atoms/common";
import TriviaEndGameModal from "./TriviaEndGameModal";
import { useGameQueries } from "@/providers/GameQueriesProvider";
import { TriviaPowerUp } from "@/store/atoms/common";
import PowerUpButton from "../common/PowerUpButton/PowerUpButton";


const Trivia = () => {
    const [startGame, setStartGame] = useState(false);
    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
    const [timerResetKey, setTimerResetKey] = useState(0);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const currentQuestion = triviaData.questions[currentQuestionIndex];
    const currentQuestionIndexRef = useRef(currentQuestionIndex);

    const setEmptyData = useSetEmptyData();
    const t = useTranslations('Games.Trivia');

    const previousQuestionsLengthRef = useRef(triviaData.questions.length);

    /* eslint-disable react-hooks/set-state-in-effect */
    useEffect(() => {
        const previousLength = previousQuestionsLengthRef.current;
        const nextLength = triviaData.questions.length;

        if (previousLength === 0 && nextLength > 0) {
            setCurrentQuestionIndex(0);
        }

        if (nextLength === 0 && previousLength > 0) {
            setCurrentQuestionIndex(0);
        }

        previousQuestionsLengthRef.current = nextLength;
    }, [triviaData.questions.length]);
    /* eslint-enable react-hooks/set-state-in-effect */

    useEffect(() => {
        currentQuestionIndexRef.current = currentQuestionIndex;
    }, [currentQuestionIndex]);

    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const {
        isLoading,
    } = useGameQueries();

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    useEffect(() => {
        if (triviaData.finishedGame) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setOpenFinishedGameModal(true);
        }
    }, [triviaData.finishedGame]);

    // Check if the game is won
    useEffect(() => {
        if (triviaData.finishedGame) return;
        const finished = triviaData.questions.length > 0 && triviaData.questions.every(question => {
            const questionAnswered = question.userAnswerIndex !== null && question.userAnswerIndex !== undefined;
            
            if(question.powerUp==="repeat"){
                const questionRepeated = question.userRepeatAnswerIndex !== null && question.userRepeatAnswerIndex !== undefined;
                return questionAnswered && questionRepeated;
            }
            return questionAnswered
        });
        if (finished) {
            setTriviaData(prev => ({
                ...prev,
                finishedGame: true,
            }));

        }
    }, [triviaData.finishedGame, currentQuestionIndex, triviaData.questions, setTriviaData]);

    const handleStart = () => {
        setStartGame(true);
    }
    const handleCancel = () => {
        setEmptyData();
    }



    const handleGiveUp = () => {
        setTriviaData(prev => ({
            ...prev,
            finishedGame: true,
        }));
    }

    const clearPendingAdvance = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
    };

    const advanceQuestion = ({ resetUserAnswer = false }: { resetUserAnswer?: boolean } = {}) => {
        const index = currentQuestionIndexRef.current;
        const hasNext = index < triviaData.questions.length - 1;

        clearPendingAdvance();
        if (hasNext) {
            setTimerResetKey(prev => prev + 1);
            setCurrentQuestionIndex(prev => (prev < triviaData.questions.length - 1 ? prev + 1 : prev));
        }

        if (!resetUserAnswer) {
            return;
        }

        setTriviaData(prev => {
            if (index < 0 || index >= prev.questions.length) {
                return prev;
            }
            const questions = [...prev.questions];
            questions[index] = {
                ...questions[index],
                userAnswerIndex: -1,
            };
            return { ...prev, questions };
        });
    };

    const scheduleAdvance = () => {
        clearPendingAdvance();
        timeoutRef.current = setTimeout(() => {
            timeoutRef.current = null;
            advanceQuestion();
        }, 800);
    };

    const handleTimerReset = () => {
        setTriviaData(prev => {
            const questions = [...prev.questions];
            questions[currentQuestionIndex] = {
                ...questions[currentQuestionIndex],
                timeUp: true,
            };
            return { ...prev, questions };
        });
        advanceQuestion({ resetUserAnswer: true });
    };

    const handleNextQuestion = () => {
        scheduleAdvance();
    }

    const handleSkipPowerUp = () => {
        advanceQuestion({ resetUserAnswer: true });
    }


    const handleSetPowerUp = (powerUp: TriviaPowerUp) => {
        setTriviaData(prev => {
            const questions = [...prev.questions];
            questions[currentQuestionIndex] = {
                ...questions[currentQuestionIndex],
                powerUp: powerUp,
            };
            return {
                ...prev,
                questions,
            }
        })
    }

    const renderPowerUp = (powerUp: PowerUp) => {
        switch (powerUp.type) {
            case "bomb": {
                return (
                    <PowerUpButton
                        key="bomb-power-up"
                        usesLeft={powerUp.uses}
                        type="bomb"
                        disabled={powerUp.uses <= 0 || Boolean(currentQuestion?.powerUp)}
                        onClick={() => handleSetPowerUp('bomb')}
                    />
                )
            }
            case "repeat": {
                return (
                    <PowerUpButton
                        usesLeft={powerUp.uses}
                        type="repeat"
                        key="repeat-power-up"
                        disabled={powerUp.uses <= 0 || Boolean(currentQuestion?.powerUp)}
                        onClick={() => handleSetPowerUp('repeat')}
                    />
                )
            }
            case "skip": {
                return (
                    <PowerUpButton
                        usesLeft={powerUp.uses}
                        key="skip-power-up"
                        type="skip"
                        disabled={powerUp.uses <= 0 || Boolean(currentQuestion?.powerUp)}
                        onClick={() => {
                            handleSetPowerUp('skip');
                            handleSkipPowerUp();
                        }}
                    />
                )
            }
            default:
                return null;
        }
    }

    const handleConfigChange = (config: GameConfig) => {
        setTriviaData(prev => ({
            ...prev,
            gameConfig: config,
        }));
    }

    const renderGame = () => {
        const gameAlreadyStarted = triviaData.questions.some(question => question.userAnswerIndex !== null && question.userAnswerIndex !== undefined) || triviaData.finishedGame;

        if (startGame || gameAlreadyStarted) {
            return <>
                <Header
                    isGameFinished={Boolean(triviaData.finishedGame)}
                    mode={TimerMode.COUNTDOWN}
                    // Timer mode always is COUNTDOWN in trivia
                    timeLimit={{ minutes: 0, seconds: triviaData.gameConfig.timer.mode === TimerMode.COUNTDOWN ? triviaData.gameConfig.timer.seconds : 0 }}
                    onResetTimer={handleTimerReset}
                    resetKey={timerResetKey}
                    menu={{
                        options: [
                            {
                                label: t('Header.Menu.give_up_label'),
                                onClick: handleGiveUp,
                                disabled: Boolean(triviaData.finishedGame),
                            }
                        ],
                    }}
                    timerActive={triviaData.gameConfig.timer.active}
                    powerUps={[
                        ...triviaData.gameConfig.powerUps
                            .filter(powerUp => powerUp.active)
                            .map(powerUp => ({
                                render: renderPowerUp(powerUp),
                            })),
                    ]}

                />

                <Questions
                    onNextQuestion={handleNextQuestion}
                    currentQuestion={currentQuestion}
                    currentQuestionIndex={currentQuestionIndex}
                />

                <TriviaEndGameModal
                    openFinishedGameModal={openFinishedGameModal}
                    setStartGame={setStartGame}
                    setOpenFinishedGameModal={setOpenFinishedGameModal}
                />

            </>
        } else {
            return <StartGame
                isLoading={isLoading || !triviaData.questions.length}
                onStart={handleStart}
                onCancel={handleCancel}
                gameType={GameType.TRIVIA}
                gameConfig={triviaData.gameConfig}
                onConfigChange={handleConfigChange}
            />
        }
    }

    return renderGame()
}

export default Trivia;
