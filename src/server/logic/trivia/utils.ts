import { TriviaSessionRepository } from "@/server/dataRepository";
import { buildTriviaScoreSnapshot } from "@/server/game-sessions/trivia-session/scoring";

export const toTriviaFinishedGame = (
    status: TriviaSessionRepository.TriviaSession['status']
): 'finished' | 'gave_up' | null => {
    if (status === 'finished') return 'finished';
    if (status === 'gave_up') return 'gave_up';
    return null;
};

export const toTriviaSnapshot = (
    sessionId: string,
    session: TriviaSessionRepository.TriviaSession
) => ({
    sessionId,
    questions: TriviaSessionRepository.toPublicQuestions(session.questions),
    currentQuestionIndex: session.currentQuestionIndex,
    finishedGame: toTriviaFinishedGame(session.status),
    timer: session.timer,
    powerUpsState: TriviaSessionRepository.toPublicPowerUpsState(session.powerUps),
    scoreSnapshot: buildTriviaScoreSnapshot(session),
});

export const toTriviaProgressPayload = (
    sessionId: string,
    session: TriviaSessionRepository.TriviaSession,
    params: {
        questionState: TriviaSessionRepository.TriviaSession['questions'][number] | null;
        nextQuestionIndex: number | null;
        shouldAdvance: boolean;
    }
) => ({
    ...toTriviaSnapshot(sessionId, session),
    questionState: params.questionState ? TriviaSessionRepository.toPublicQuestion(params.questionState) : null,
    nextQuestionIndex: params.nextQuestionIndex,
    shouldAdvance: params.shouldAdvance,
});
