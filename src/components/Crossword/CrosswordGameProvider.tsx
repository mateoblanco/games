'use client';

import { GameType } from "@/store/atoms/common";
import { createContext, useContext, useMemo } from "react";
import { LeaderboardEntry, PublicGameConfig } from "../public-games/types";

export type CrosswordGameContextValue = {
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
    setStartGame: (start: boolean) => void;
    leaderboard?: LeaderboardEntry[];
    publicGameConfig?: PublicGameConfig;
    currentPlayerAttemptId?: string | null;
};

export type CrosswordGameProviderProps = CrosswordGameContextValue & {
    children: React.ReactNode;
};

const CrosswordGameContext = createContext<CrosswordGameContextValue | null>(null);

export const CrosswordGameProvider = ({
    children,
    currentPlayerAttemptId,
    gameType,
    leaderboard,
    publicGameConfig,
    setStartGame,
}: CrosswordGameProviderProps) => {
    const value = useMemo(() => ({
        currentPlayerAttemptId,
        gameType,
        leaderboard,
        publicGameConfig,
        setStartGame,
    }), [currentPlayerAttemptId, gameType, leaderboard, publicGameConfig, setStartGame]);

    return (
        <CrosswordGameContext.Provider value={value}>
            {children}
        </CrosswordGameContext.Provider>
    );
};

export const useCrosswordGameContext = () => {
    const context = useContext(CrosswordGameContext);
    if (!context) {
        throw new Error("CrosswordGameProvider is required for Crossword game UI context");
    }
    return context;
};
