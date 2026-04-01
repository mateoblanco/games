'use client';

import { createContext, useContext } from "react";

export type ActiveWordHighlightWaveContextValue = {
    wave: number;
    bumpWave: () => void;
};

const ActiveWordHighlightWaveContext = createContext<ActiveWordHighlightWaveContextValue | null>(null);

export const ActiveWordHighlightWaveProvider = ActiveWordHighlightWaveContext.Provider;

export function useActiveWordHighlightWave(): ActiveWordHighlightWaveContextValue {
    const ctx = useContext(ActiveWordHighlightWaveContext);
    if (!ctx) {
        throw new Error("useActiveWordHighlightWave must be used within ActiveWordHighlightWaveProvider");
    }
    return ctx;
}
