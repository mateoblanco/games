'use client';

import { GameMode } from "@/store/atoms/common";
import { getTriviaAtomByMode, TriviaData } from "@/store/atoms/triviaAtom";
import { PrimitiveAtom } from "jotai";
import { createContext, useContext, useMemo } from "react";

type TriviaModeContextValue = {
    mode: GameMode;
    atom: PrimitiveAtom<TriviaData>;
};

const TriviaModeContext = createContext<TriviaModeContextValue | null>(null);

type TriviaModeProviderProps = {
    mode: GameMode;
    children: React.ReactNode;
};

export const TriviaModeProvider = ({ mode, children }: TriviaModeProviderProps) => {
    const atom = useMemo(() => getTriviaAtomByMode(mode), [mode]);

    return (
        <TriviaModeContext.Provider value={{ mode, atom }}>
            {children}
        </TriviaModeContext.Provider>
    );
};

const useTriviaModeContext = () => {
    const context = useContext(TriviaModeContext);
    if (!context) {
        throw new Error("TriviaModeProvider is required for Trivia scoped state");
    }
    return context;
};

export const useScopedTriviaAtom = () => {
    const { atom } = useTriviaModeContext();
    return atom;
};

export const useScopedTriviaMode = () => {
    const { mode } = useTriviaModeContext();
    return mode;
};
