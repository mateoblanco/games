'use client';

import { createContext, useContext } from "react";

export type CorrectWordWavePayload = {
    waveId: number;
    wordKeys: ReadonlySet<string>;
    origin: { row: number; col: number } | null;
};

export type CorrectWordWaveContextValue = {
    payload: CorrectWordWavePayload | null;
};

const CorrectWordWaveContext = createContext<CorrectWordWaveContextValue | null>(null);

export const CorrectWordWaveProvider = CorrectWordWaveContext.Provider;

export function useCorrectWordWave(): CorrectWordWaveContextValue {
    const ctx = useContext(CorrectWordWaveContext);
    if (!ctx) {
        throw new Error("useCorrectWordWave must be used within CorrectWordWaveProvider");
    }
    return ctx;
}
