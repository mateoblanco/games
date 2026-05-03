'use client';

import { GameType } from "@/store/atoms/common";
import { createContext, useContext, useMemo } from "react";
import { LeaderboardEntry, PublicGameConfig } from "../public-games/types";

export type TriviaGameContextValue = {
    gameType: GameType.TRIVIA;
    setStartGame: (start: boolean) => void;
    leaderboard?: LeaderboardEntry[];
    publicGameConfig?: PublicGameConfig;
    currentPlayerAttemptId?: string | null;
};

export type TriviaGameProviderProps = TriviaGameContextValue & {
    children: React.ReactNode;
};

const TriviaGameContext = createContext<TriviaGameContextValue | null>(null);

export const TriviaGameProvider = ({
    children,
    currentPlayerAttemptId,
    gameType,
    leaderboard,
    publicGameConfig,
    setStartGame,
}: TriviaGameProviderProps) => {
    const value = useMemo(() => ({
        currentPlayerAttemptId,
        gameType,
        leaderboard,
        publicGameConfig,
        setStartGame,
    }), [currentPlayerAttemptId, gameType, leaderboard, publicGameConfig, setStartGame]);

    return (
        <TriviaGameContext.Provider value={value}>
            {children}
        </TriviaGameContext.Provider>
    );
};

export const useTriviaGameContext = () => {
    const context = useContext(TriviaGameContext);
    if (!context) {
        throw new Error("TriviaGameProvider is required for Trivia game UI context");
    }
    return context;
};
