import { useCallback, useEffect, useRef, useState } from "react";
import { TriviaFinishedGame, TriviaQuestion } from "@/store/atoms/triviaAtom";
import { useAtom } from "jotai";
import Questions from "./Questions/Questions";
import GameHeader from "../common/GameHeader/GameHeader";
import { useTranslations } from "next-intl";
import { GameType, PowerUp, TimerMode } from "@/store/atoms/common";
import TriviaEndGameModal from "./TriviaEndGameModal";
import { TriviaPowerUp } from "@/store/atoms/common";
import PowerUpButton from "../common/PowerUpButton/PowerUpButton";
import { useScopedTriviaAtom, useScopedTriviaMode } from "./TriviaModeProvider";

type Props = {
    setStartGame: (start: boolean) => void;
}

const FEEDBACK_DELAY_MS = 800;

const getQuestionId = (question: TriviaQuestion | undefined, questionIndex: number) =>
    question?.id ?? `question-${questionIndex}`;

const Trivia = (props: Props) => {
    const { setStartGame } = props;
    const triviaAtom = useScopedTriviaAtom();
    const mode = useScopedTriviaMode();
    const [triviaData, setTriviaData] = useAtom(triviaAtom);
    const [openFinishedGameModal, setOpenFinishedGameModal] = useState(false);
    const [prevFinishedGame, setPrevFinishedGame] = useState(triviaData.finishedGame);
    const [timerResetKey, setTimerResetKey] = useState(0);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const currentQuestion = triviaData.questions[currentQuestionIndex];
    const currentQuestionIndexRef = useRef(currentQuestionIndex);
    const currentQuestionIdRef = useRef(getQuestionId(currentQuestion, currentQuestionIndex));
    const triviaDataRef = useRef(triviaData);
    const advanceLockRef = useRef<string | null>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

    useEffect(() => {
        currentQuestionIdRef.current = getQuestionId(currentQuestion, currentQuestionIndex);
    }, [currentQuestion, currentQuestionIndex]);

    useEffect(() => {
        triviaDataRef.current = triviaData;
    }, [triviaData]);

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    if (triviaData.finishedGame !== prevFinishedGame) {
        setPrevFinishedGame(triviaData.finishedGame);
        if (triviaData.finishedGame) {
            setOpenFinishedGameModal(true);
        }
    }

    // Check if the game is won
    useEffect(() => {
        if (triviaData.finishedGame) return;
        const finished = triviaData.questions.length > 0 && triviaData.questions.every(question => {
            if (question.status === "timed_out" || question.powerUp === "skip") {
                return true;
            }

            const questionAnswered = question.userAnswerId !== null && question.userAnswerId !== undefined;
            if (!questionAnswered) {
                return false;
            }

            if (question.powerUp === "repeat") {
                const firstAnswer = question.answers.find(answer => answer.id === question.userAnswerId);
                if (firstAnswer?.isCorrect) {
                    return true;
                }
                const questionRepeated = question.userRepeatAnswerId !== null && question.userRepeatAnswerId !== undefined;
                return questionRepeated;
            }
            return true;
        });
        if (finished) {
            setTriviaData(prev => ({
                ...prev,
                finishedGame: TriviaFinishedGame.FINISHED,
            }));

        }
    }, [triviaData.finishedGame, currentQuestionIndex, triviaData.questions, setTriviaData]);


    const handleGiveUp = () => {
        setTriviaData(prev => ({
            ...prev,
            finishedGame: TriviaFinishedGame.GIVE_UP,
        }));
    }

    const clearPendingAdvance = useCallback(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
    }, []);

    const advanceQuestion = useCallback((expectedQuestionId: string) => {
        const data = triviaDataRef.current;
        const index = currentQuestionIndexRef.current;
        if (index < 0 || index >= data.questions.length) {
            advanceLockRef.current = null;
            clearPendingAdvance();
            return;
        }

        const current = data.questions[index];
        const currentId = getQuestionId(current, index);
        if (currentId !== expectedQuestionId) {
            return;
        }
        if (advanceLockRef.current !== null && advanceLockRef.current !== expectedQuestionId) {
            return;
        }

        advanceLockRef.current = null;
        clearPendingAdvance();

        setTriviaData(prev => {
            if (index < 0 || index >= prev.questions.length) {
                return prev;
            }
            const question = prev.questions[index];
            if (getQuestionId(question, index) !== expectedQuestionId) {
                return prev;
            }
            const questions = [...prev.questions];
            questions[index] = {
                ...question,
                status: "advancing",
            };
            return { ...prev, questions };
        });

        const hasNext = index < data.questions.length - 1;
        if (hasNext) {
            setTimerResetKey(prev => prev + 1);
            setCurrentQuestionIndex(prev => (prev < data.questions.length - 1 ? prev + 1 : prev));
        }
    }, [clearPendingAdvance, setTriviaData]);

    const scheduleAdvance = useCallback((questionId: string, delayMs = FEEDBACK_DELAY_MS) => {
        clearPendingAdvance();
        advanceLockRef.current = questionId;
        timeoutRef.current = setTimeout(() => {
            timeoutRef.current = null;
            advanceQuestion(questionId);
        }, delayMs);
    }, [advanceQuestion, clearPendingAdvance]);

    const handleTimerReset = () => {
        const index = currentQuestionIndexRef.current;
        const questionId = currentQuestionIdRef.current;
        const question = triviaDataRef.current.questions[index];

        if (!question) {
            return;
        }

        if (question.status === "answered" || question.status === "timed_out" || question.status === "advancing") {
            return;
        }

        const lockedAt = Date.now();
        setTriviaData(prev => {
            if (index < 0 || index >= prev.questions.length) {
                return prev;
            }
            const questions = [...prev.questions];
            const current = questions[index];
            if (getQuestionId(current, index) !== questionId) {
                return prev;
            }
            if (current.status === "answered" || current.status === "timed_out" || current.status === "advancing") {
                return prev;
            }
            questions[index] = {
                ...current,
                timeUp: true,
                status: "timed_out",
                lockedAt,
            };
            return { ...prev, questions };
        });
        scheduleAdvance(questionId);
    };

    const handleNextQuestion = (questionId: string) => {
        const index = currentQuestionIndexRef.current;
        const lockedAt = Date.now();
        setTriviaData(prev => {
            if (index < 0 || index >= prev.questions.length) {
                return prev;
            }
            const questions = [...prev.questions];
            const question = questions[index];
            if (!question || getQuestionId(question, index) !== questionId) {
                return prev;
            }
            if (question.status === "timed_out" || question.status === "advancing") {
                return prev;
            }
            questions[index] = {
                ...question,
                status: "answered",
                lockedAt: question.lockedAt ?? lockedAt,
            };
            return { ...prev, questions };
        });
        scheduleAdvance(questionId);
    };

    const handleSkipPowerUp = () => {
        const index = currentQuestionIndexRef.current;
        const questionId = currentQuestionIdRef.current;
        setTriviaData(prev => {
            if (index < 0 || index >= prev.questions.length) {
                return prev;
            }
            const questions = [...prev.questions];
            const question = questions[index];
            if (getQuestionId(question, index) !== questionId) {
                return prev;
            }
            questions[index] = {
                ...question,
                status: "answered",
                lockedAt: Date.now(),
            };
            return { ...prev, questions };
        });
        scheduleAdvance(questionId, 0);
    };


    const handleSetPowerUp = (powerUp: TriviaPowerUp) => {
        const questionId = currentQuestionIdRef.current;
        setTriviaData(prev => {
            const questions = [...prev.questions];
            const question = questions[currentQuestionIndex];
            if (!question || getQuestionId(question, currentQuestionIndex) !== questionId) {
                return prev;
            }
            questions[currentQuestionIndex] = {
                ...question,
                powerUp: powerUp,
            };
            const powerUps = prev.gameConfig.powerUps.map(p =>
                p.type === powerUp ? { ...p, uses: p.uses - 1 } : p
            );
            return {
                ...prev,
                questions,
                gameConfig: {
                    ...prev.gameConfig,
                    powerUps,
                },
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

    return (
        <>
            <GameHeader
                topic={triviaData.topic}
                gameMode={mode}
                gameType={GameType.TRIVIA}
                isGameFinished={Boolean(triviaData.finishedGame)}
                mode={TimerMode.COUNTDOWN}
                setStartGame={setStartGame}
                // Timer mode always is COUNTDOWN in trivia
                timeLimit={{ minutes: 0, seconds: triviaData.gameConfig.timer.mode === TimerMode.COUNTDOWN ? triviaData.gameConfig.timer.seconds : 0 }}
                onResetTimer={handleTimerReset}
                resetKey={timerResetKey}
                menu={{
                    itemsSections: [{
                        items: [
                            {
                                label: t('Header.Menu.give_up_label'),
                                onClick: handleGiveUp,
                                disabled: Boolean(triviaData.finishedGame),
                                danger: true,
                                type: "menu-item",
                            }
                        ]
                    },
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

            {currentQuestion && (
                <Questions
                    onNextQuestion={handleNextQuestion}
                    currentQuestion={currentQuestion}
                    currentQuestionIndex={currentQuestionIndex}
                />
            )}

            <TriviaEndGameModal
                openFinishedGameModal={openFinishedGameModal}
                setStartGame={setStartGame}
                setOpenFinishedGameModal={setOpenFinishedGameModal}
                gameMode={mode}

            />

        </>
    )
}

export default Trivia;
