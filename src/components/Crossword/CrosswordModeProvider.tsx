'use client';

import { GameMode } from "@/store/atoms/common";
import { CrosswordData, getCrosswordAtomByMode } from "@/store/atoms/crosswordAtom";
import { PrimitiveAtom } from "jotai";
import { createContext, useContext, useMemo } from "react";

type CrosswordModeContextValue = {
    mode: GameMode;
    atom: PrimitiveAtom<CrosswordData>;
};

const CrosswordModeContext = createContext<CrosswordModeContextValue | null>(null);

type CrosswordModeProviderProps = {
    mode: GameMode;
    children: React.ReactNode;
};

export const CrosswordModeProvider = ({ mode, children }: CrosswordModeProviderProps) => {
    const atom = useMemo(() => getCrosswordAtomByMode(mode), [mode]);

    return (
        <CrosswordModeContext.Provider value={{ mode, atom }}>
            {children}
        </CrosswordModeContext.Provider>
    );
};

const useCrosswordModeContext = () => {
    const context = useContext(CrosswordModeContext);
    if (!context) {
        throw new Error("CrosswordModeProvider is required for Crossword scoped state");
    }
    return context;
};

export const useScopedCrosswordAtom = () => {
    const { atom } = useCrosswordModeContext();
    return atom;
};

export const useScopedCrosswordMode = () => {
    const { mode } = useCrosswordModeContext();
    return mode;
};
