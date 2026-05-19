import { useDeviceType } from "@/hooks/useDeviceType";
import {
    getORPCErrorCode,
    getORPCErrorPayload,
    getORPCErrorStatus,
    resolveErrorPresentation,
} from "@/lib/api-errors";
import {
    clearPreparedCrosswordState,
    writePreparedCrosswordState,
} from "@/lib/prepared-themed-game";
import { useOrpc } from "@/providers/OrpcProvider";
import { useUser } from "@/providers/UserProvider";
import { GameMode, GameType, PowerUp, TimerMode } from "@/store/atoms/common";
import {
    crosswordDailyAtom,
    crosswordPublicAtom,
    crosswordThemedAtom,
} from "@/store/atoms/crosswordAtom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAtom } from "jotai";
import { useCallback, useEffect, useRef } from "react";
import { useAddErrorToast } from "./useAddErrorToast";
import {
    createDailyPlayKey,
    CrosswordBufferedEvent,
    CrosswordFinishedGame,
    toUtcDateKey,
} from "@/store/atoms/commonCrosswordTypes";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

const MAX_BUFFERED_GAME_EVENTS = 500;
const DAILY_DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const isAbortError = (error: unknown): boolean => {
    if (error instanceof DOMException) {
        return error.name === "AbortError";
    }

    if (error instanceof Error) {
        return error.name === "AbortError" || error.message === "This operation was aborted";
    }

    return false;
};

const syncCrosswordPowerUps = (
    powerUps: PowerUp[],
    powerUpsState: {
        letter: { enabled: boolean; remaining: number };
        word: { enabled: boolean; remaining: number };
    }
) => {
    return powerUps.map((powerUp) => {
        if (powerUp.type === "letter") {
            return {
                ...powerUp,
                active: powerUpsState.letter.enabled,
                uses: powerUpsState.letter.remaining,
            };
        }

        if (powerUp.type === "word") {
            return {
                ...powerUp,
                active: powerUpsState.word.enabled,
                uses: powerUpsState.word.remaining,
            };
        }

        return powerUp;
    });
};

const toCrosswordPowerUpsRequest = (powerUps: PowerUp[]) => ({
    letter: {
        enabled: powerUps.some((powerUp) => powerUp.type === "letter" && powerUp.active),
        remaining: powerUps.find((powerUp) => powerUp.type === "letter")?.uses ?? 0,
    },
    word: {
        enabled: powerUps.some((powerUp) => powerUp.type === "word" && powerUp.active),
        remaining: powerUps.find((powerUp) => powerUp.type === "word")?.uses ?? 0,
    },
});

const getWordKey = ({ index, vertical }: { index: number; vertical: boolean }): string => {
    return `${vertical ? "D" : "A"}-${index}`;
};

const getWordCellKeys = (annotation: { start: { x: number; y: number }; length: number; vertical: boolean }): string[] => {
    const keys: string[] = [];

    for (let i = 0; i < annotation.length; i++) {
        const row = annotation.vertical ? annotation.start.y + i : annotation.start.y;
        const col = annotation.vertical ? annotation.start.x : annotation.start.x + i;
        keys.push(`${row}-${col}`);
    }

    return keys;
};

export const useCrosswordQueries = () => {
    const [themedCrosswordData, setThemedCrosswordData] = useAtom(crosswordThemedAtom);
    const [dailyCrosswordData, setDailyCrosswordData] = useAtom(crosswordDailyAtom);
    const [publicCrosswordData, setPublicCrosswordData] = useAtom(crosswordPublicAtom);
    const user = useUser();
    const { refreshStats } = user;
    const { client } = useOrpc();
    const queryClient = useQueryClient();
    const { isMobile } = useDeviceType();
    const addErrorToast = useAddErrorToast();
    const themedRequestControllerRef = useRef<AbortController | null>(null);
    const dailyRequestControllerRef = useRef<AbortController | null>(null);
    const previousPreparedTokenRef = useRef<string | null>(null);
    const cancelPreparedThemedRef = useRef<((preparedToken: string) => void) | null>(null);

    useEffect(() => {
        if (!themedCrosswordData.preparedToken) {
            clearPreparedCrosswordState();
            return;
        }

        writePreparedCrosswordState({
            preparedToken: themedCrosswordData.preparedToken,
            topic: themedCrosswordData.topic,
            language: themedCrosswordData.language,
            difficulty: themedCrosswordData.difficulty,
            gameConfig: themedCrosswordData.gameConfig,
        });
    }, [
        themedCrosswordData.preparedToken,
        themedCrosswordData.topic,
        themedCrosswordData.language,
        themedCrosswordData.difficulty,
        themedCrosswordData.gameConfig,
    ]);

    useEffect(() => {
        if (user.isAuthenticated || !user.dailyStatusLoaded) {
            return;
        }

        if (user.guestThemedTrial.available) {
            return;
        }

        clearPreparedCrosswordState();
        setThemedCrosswordData((prev) => (
            prev.preparedToken
                ? { ...prev, preparedToken: null }
                : prev
        ));
    }, [
        setThemedCrosswordData,
        user.dailyStatusLoaded,
        user.guestThemedTrial.available,
        user.isAuthenticated,
    ]);

    const resolveDailyDateKey = useCallback((dailyDate?: string): string => {
        if (dailyDate && DAILY_DATE_KEY_REGEX.test(dailyDate)) {
            return dailyDate;
        }

        return toUtcDateKey(new Date());
    }, []);

    const getSetCrosswordData = useCallback((mode: GameMode) => {
        if (mode === "daily") {
            return setDailyCrosswordData;
        }
        if (mode === "public") {
            return setPublicCrosswordData;
        }
        return setThemedCrosswordData;
    }, [setDailyCrosswordData, setPublicCrosswordData, setThemedCrosswordData]);

    const getCrosswordData = useCallback((mode: GameMode) => {
        if (mode === "daily") {
            return dailyCrosswordData;
        }
        if (mode === "public") {
            return publicCrosswordData;
        }
        return themedCrosswordData;
    }, [dailyCrosswordData, publicCrosswordData, themedCrosswordData]);

    const appendLocalEvent = useCallback((mode: GameMode, event: CrosswordBufferedEvent): CrosswordBufferedEvent[] => {
        const setCrosswordData = getSetCrosswordData(mode);
        let nextEvents: CrosswordBufferedEvent[] = [];

        setCrosswordData((prev) => {
            nextEvents = [...prev.localEvents, event].slice(-MAX_BUFFERED_GAME_EVENTS);
            return {
                ...prev,
                localEvents: nextEvents,
            };
        });

        return nextEvents;
    }, [getSetCrosswordData]);

    const clearLocalEvents = useCallback((mode: GameMode) => {
        const setCrosswordData = getSetCrosswordData(mode);
        setCrosswordData((prev) => ({
            ...prev,
            localEvents: [],
        }));
    }, [getSetCrosswordData]);

    const markDailyAsPlayed = useCallback((mode: GameMode) => {
        if (mode !== "daily") return;

        const setCrosswordData = getSetCrosswordData(mode);
        setCrosswordData((prev) => ({
            ...prev,
            dailyPlayedByDateLocale: {
                ...prev.dailyPlayedByDateLocale,
                [createDailyPlayKey(prev.language, prev.selectedDailyDate ?? toUtcDateKey(new Date()))]: true,
            },
            dailyAlreadyPlayed: true,
        }));
    }, [getSetCrosswordData]);

    const applyProgress = useCallback((mode: GameMode, payload: {
        solvedWordKeys: string[];
        lockedCellKeys: string[];
        allSolved: boolean;
        scoreSnapshot: {
            correctWords: number;
            totalWords: number;
            points: number;
            result: string;
            medal: "star" | "gold" | "silver" | "bronze" | null;
            powerUpsUsed: number;
        };
    }) => {
        const setCrosswordData = getSetCrosswordData(mode);

        setCrosswordData((prev) => ({
            ...prev,
            finishedGame: payload.allSolved ? CrosswordFinishedGame.WON : prev.finishedGame,
            game: {
                ...prev.game,
                solvedWordKeys: payload.solvedWordKeys,
                lockedCellKeys: payload.lockedCellKeys,
                scoreSnapshot: payload.scoreSnapshot,
                ...(payload.allSolved ? { activeCell: null, activeWord: null } : {}),
            },
        }));
    }, [getSetCrosswordData]);

    const handleError = useCallback((error: unknown, source: string) => {
        const status = getORPCErrorStatus(error);
        const payload = getORPCErrorPayload(error);
        const presentation = resolveErrorPresentation({
            code: payload?.code ?? getORPCErrorCode(error),
            source,
            status,
        });
        console.error(`${source} failed`, { status, code: payload?.code, message: payload?.message, error });

        if (presentation.action === "toast") {
            addErrorToast(presentation.descriptionKey);
        }

        return presentation;
    }, [addErrorToast]);

    const markPendingWords = useCallback((mode: GameMode, words: Array<{ index: number; vertical: boolean }>) => {
        if (!words.length) return;

        const setCrosswordData = getSetCrosswordData(mode);
        setCrosswordData((prev) => {
            const annotationsByKey = new Map(prev.game.annotations.map((annotation) => [getWordKey(annotation), annotation]));
            const pendingWordKeySet = new Set(prev.game.pendingWordKeys);
            const pendingCellKeySet = new Set(prev.game.pendingCellKeys);

            for (const word of words) {
                const wordKey = getWordKey(word);
                pendingWordKeySet.add(wordKey);

                const annotation = annotationsByKey.get(wordKey);
                if (!annotation) continue;

                for (const cellKey of getWordCellKeys(annotation)) {
                    pendingCellKeySet.add(cellKey);
                }
            }

            return {
                ...prev,
                game: {
                    ...prev.game,
                    pendingWordKeys: Array.from(pendingWordKeySet),
                    pendingCellKeys: Array.from(pendingCellKeySet),
                },
            };
        });
    }, [getSetCrosswordData]);

    const clearPendingWords = useCallback((mode: GameMode, words: Array<{ index: number; vertical: boolean }>) => {
        if (!words.length) return;

        const wordKeySetToClear = new Set(words.map((word) => getWordKey(word)));
        const setCrosswordData = getSetCrosswordData(mode);

        setCrosswordData((prev) => {
            const pendingWordKeys = prev.game.pendingWordKeys.filter((wordKey) => !wordKeySetToClear.has(wordKey));
            const pendingWordKeySet = new Set(pendingWordKeys);
            const annotationsByKey = new Map(prev.game.annotations.map((annotation) => [getWordKey(annotation), annotation]));
            const pendingCellKeySet = new Set<string>();

            for (const wordKey of pendingWordKeySet) {
                const annotation = annotationsByKey.get(wordKey);
                if (!annotation) continue;

                for (const cellKey of getWordCellKeys(annotation)) {
                    pendingCellKeySet.add(cellKey);
                }
            }

            return {
                ...prev,
                game: {
                    ...prev.game,
                    pendingWordKeys,
                    pendingCellKeys: Array.from(pendingCellKeySet),
                },
            };
        });
    }, [getSetCrosswordData]);

    const markPendingCells = useCallback((mode: GameMode, cellKeys: string[]) => {
        if (!cellKeys.length) return;

        const setCrosswordData = getSetCrosswordData(mode);
        setCrosswordData((prev) => {
            const pendingCellKeySet = new Set(prev.game.pendingCellKeys);

            for (const cellKey of cellKeys) {
                pendingCellKeySet.add(cellKey);
            }

            return {
                ...prev,
                game: {
                    ...prev.game,
                    pendingCellKeys: Array.from(pendingCellKeySet),
                },
            };
        });
    }, [getSetCrosswordData]);

    const clearPendingCells = useCallback((mode: GameMode, cellKeys: string[]) => {
        if (!cellKeys.length) return;

        const clearSet = new Set(cellKeys);
        const setCrosswordData = getSetCrosswordData(mode);

        setCrosswordData((prev) => ({
            ...prev,
            game: {
                ...prev.game,
                pendingCellKeys: prev.game.pendingCellKeys.filter((cellKey) => !clearSet.has(cellKey)),
            },
        }));
    }, [getSetCrosswordData]);

    const {
        mutateAsync: mutateThemedAsync,
        isPending: themedIsPending,
        error: themedError,
    } = useMutation({
        mutationFn: async (variables: {
            topic: string;
            difficulty: typeof themedCrosswordData.difficulty;
            locale: string;
            isMobile: boolean;
        }) => {
            themedRequestControllerRef.current?.abort();
            const controller = new AbortController();
            themedRequestControllerRef.current = controller;

            try {
                return await client.themedCrossword(variables, { signal: controller.signal });
            } finally {
                if (themedRequestControllerRef.current === controller) {
                    themedRequestControllerRef.current = null;
                }
            }
        },
        mutationKey: ["fetchThemedCrossword", themedCrosswordData.language, isMobile],
        onMutate: (variables) => {
            setThemedCrosswordData(prev => ({ ...prev, topic: variables.topic }));
        },
        onSuccess: (data) => {
            setThemedCrosswordData(prev => ({
                ...prev,
                preparedToken: data.preparedToken,
                localEvents: [],
                finishedGame: null,
                gameTime: { minutes: 0, seconds: 0 },
                game: {
                    ...prev.game,
                    sessionId: null,
                    grid: null,
                    solutionGrid: null,
                    annotations: [],
                    puzzleDensity: null,
                    solvedWordKeys: [],
                    lockedCellKeys: [],
                    pendingCellKeys: [],
                    pendingWordKeys: [],
                    scoreSnapshot: {
                        correctWords: 0,
                        totalWords: 0,
                        points: 0,
                        result: "0/0",
                        medal: null,
                        powerUpsUsed: 0,
                    },
                    userInput: [],
                    activeCell: null,
                    activeWord: null,
                    usedPowerUps: [],
                    powerUpLetterCells: [],
                    powerUpWordIndexes: [],
                    manualCheckActive: false,
                    clickFromClues: false,
                },
            }));
            void refreshStats();
            queryClient.invalidateQueries({ queryKey: ["fetchThemedCrossword"] });
        },
        onError: (error) => {
            if (isAbortError(error)) {
                return;
            }
            const presentation = handleError(error, "Generate themed crossword");
            if (
                presentation.code === "PLAN_LIMIT_REACHED"
                || presentation.code === "GUEST_THEMED_TRIAL_EXHAUSTED"
                || presentation.code === "GAME_PREPARING"
            ) {
                void refreshStats();
            }
        },
    });

    const {
        mutateAsync: mutateThemedStartAsync,
        isPending: themedStartIsPending,
    } = useMutation({
        mutationFn: async (variables: {
            preparedToken: string;
            timer: {
                active: boolean;
                mode: "stopwatch";
            };
            checkMode: "auto" | "manual";
            powerUps: {
                letter: { enabled: boolean; remaining: number };
                word: { enabled: boolean; remaining: number };
            };
        }) => client.themedCrosswordStart(variables),
        onSuccess: (data) => {
            clearPreparedCrosswordState();
            setThemedCrosswordData(prev => ({
                ...prev,
                preparedToken: null,
                localEvents: [],
                finishedGame: null,
                gameTime: { minutes: 0, seconds: 0 },
                gameConfig: {
                    ...prev.gameConfig,
                    timer: {
                        active: data.timer.active,
                        mode: TimerMode.STOPWATCH,
                    },
                    powerUps: syncCrosswordPowerUps(prev.gameConfig.powerUps, data.powerUpsState),
                },
                game: {
                    ...prev.game,
                    sessionId: data.sessionId,
                    grid: data.gridMask,
                    solutionGrid: null,
                    annotations: data.annotations,
                    puzzleDensity: data.puzzleDensity ?? null,
                    solvedWordKeys: [],
                    lockedCellKeys: [],
                    pendingCellKeys: [],
                    pendingWordKeys: [],
                    scoreSnapshot: {
                        correctWords: 0,
                        totalWords: data.annotations.length,
                        points: 0,
                        result: `0/${data.annotations.length}`,
                        medal: null,
                        powerUpsUsed: 0,
                    },
                    userInput: [],
                    activeCell: null,
                    activeWord: null,
                    usedPowerUps: [],
                    powerUpLetterCells: [],
                    powerUpWordIndexes: [],
                    manualCheckActive: false,
                    clickFromClues: false,
                },
            }));
            if (!user.isAuthenticated) {
                void trackEvent({
                    eventName: "GuestThemedTrialStarted",
                    gameType: GameType.CROSSWORD,
                    topic: themedCrosswordData.topic,
                    difficulty: themedCrosswordData.difficulty,
                    language: themedCrosswordData.language,
                });
            }
            void refreshStats();
        },
        onError: (error) => {
            const presentation = handleError(error, "Start themed crossword");

            if (presentation.code === "PREPARED_GAME_EXPIRED") {
                clearPreparedCrosswordState();
                setThemedCrosswordData(prev => ({
                    ...prev,
                    preparedToken: null,
                    localEvents: [],
                    finishedGame: null,
                    gameTime: { minutes: 0, seconds: 0 },
                    game: {
                        ...prev.game,
                        sessionId: null,
                        grid: null,
                        solutionGrid: null,
                        annotations: [],
                        puzzleDensity: null,
                        solvedWordKeys: [],
                        lockedCellKeys: [],
                        pendingCellKeys: [],
                        pendingWordKeys: [],
                        scoreSnapshot: {
                            correctWords: 0,
                            totalWords: 0,
                            points: 0,
                            result: "0/0",
                            medal: null,
                            powerUpsUsed: 0,
                        },
                        userInput: [],
                        activeCell: null,
                        activeWord: null,
                        usedPowerUps: [],
                        powerUpLetterCells: [],
                        powerUpWordIndexes: [],
                        manualCheckActive: false,
                        clickFromClues: false,
                    },
                }));
            }

            if (
                presentation.code === "PREPARED_GAME_EXPIRED"
                || presentation.code === "GUEST_THEMED_TRIAL_EXHAUSTED"
            ) {
                void refreshStats();
            }
        },
    });

    const { mutateAsync: mutateThemedCancelAsync } = useMutation({
        mutationFn: async (variables: { preparedToken: string }) => client.themedCrosswordCancel(variables),
        onSuccess: () => {
            void refreshStats();
        },
        onError: (error) => {
            console.error("Cancel themed crossword failed", error);
        },
    });

    cancelPreparedThemedRef.current = (preparedToken: string) => {
        void mutateThemedCancelAsync({ preparedToken });
    };

    useEffect(() => {
        const previousPreparedToken = previousPreparedTokenRef.current;
        previousPreparedTokenRef.current = themedCrosswordData.preparedToken;

        if (
            previousPreparedToken
            && !themedCrosswordData.preparedToken
            && !themedCrosswordData.game.sessionId
        ) {
            cancelPreparedThemedRef.current?.(previousPreparedToken);
        }
    }, [themedCrosswordData.game.sessionId, themedCrosswordData.preparedToken]);

    const {
        mutateAsync: mutateStarterAsync,
        isPending: starterIsPending,
    } = useMutation({
        mutationFn: async (variables: {
            slug: string;
            locale: string;
            isMobile: boolean;
            topic: string;
            difficulty: typeof themedCrosswordData.difficulty;
            powerUps: {
                letter: { enabled: boolean; remaining: number };
                word: { enabled: boolean; remaining: number };
            };
        }) => {
            return client.starterCrossword({
                slug: variables.slug,
                locale: variables.locale,
                isMobile: variables.isMobile,
                powerUps: variables.powerUps,
            });
        },
        mutationKey: ["fetchStarterCrossword", themedCrosswordData.language, isMobile],
        onSuccess: (data, variables) => {
            setThemedCrosswordData(prev => ({
                ...prev,
                topic: variables.topic,
                difficulty: variables.difficulty,
                language: variables.locale,
                localEvents: [],
                finishedGame: null,
                gameTime: { minutes: 0, seconds: 0 },
                gameConfig: {
                    ...prev.gameConfig,
                    powerUps: syncCrosswordPowerUps(prev.gameConfig.powerUps, data.powerUpsState),
                },
                game: {
                    ...prev.game,
                    sessionId: data.sessionId,
                    grid: data.gridMask,
                    solutionGrid: null,
                    annotations: data.annotations,
                    puzzleDensity: data.puzzleDensity ?? null,
                    solvedWordKeys: [],
                    lockedCellKeys: [],
                    pendingCellKeys: [],
                    pendingWordKeys: [],
                    scoreSnapshot: {
                        correctWords: 0,
                        totalWords: data.annotations.length,
                        points: 0,
                        result: `0/${data.annotations.length}`,
                        medal: null,
                        powerUpsUsed: 0,
                    },
                    userInput: [],
                    activeCell: null,
                    activeWord: null,
                    usedPowerUps: [],
                    powerUpLetterCells: [],
                    powerUpWordIndexes: [],
                    manualCheckActive: false,
                    clickFromClues: false,
                },
            }));
        },
        onError: (error) => {
            handleError(error, "Generate starter crossword");
        },
    });

    const {
        mutateAsync: mutateDailyAsync,
        isPending: dailyIsPending,
        error: dailyError,
    } = useMutation({
        mutationFn: async (variables: {
            locale: string;
            isMobile: boolean;
            dailyDate?: string;
        }) => {
            dailyRequestControllerRef.current?.abort();
            const controller = new AbortController();
            dailyRequestControllerRef.current = controller;

            try {
                return await client.dailyCrossword(variables, { signal: controller.signal });
            } finally {
                if (dailyRequestControllerRef.current === controller) {
                    dailyRequestControllerRef.current = null;
                }
            }
        },
        mutationKey: ["fetchDailyCrossword", dailyCrosswordData.language, isMobile],
        onMutate: (variables) => {
            const selectedDailyDate = resolveDailyDateKey(variables.dailyDate);
            setDailyCrosswordData((prev) => ({
                ...prev,
                selectedDailyDate,
                dailyAvailability: "unknown",
                dailyGameSelected: true,
                preparedToken: null,
            }));
        },
        onSuccess: (data, variables) => {
            const selectedDailyDate = resolveDailyDateKey(variables.dailyDate);
            const dailyPlayKey = createDailyPlayKey(dailyCrosswordData.language, selectedDailyDate);

            if (!data.available) {
                setDailyCrosswordData(prev => ({
                    ...prev,
                    preparedToken: null,
                    dailyAlreadyPlayed: false,
                    dailyAvailability: "unavailable",
                    dailyGameSelected: false,
                    selectedDailyDate,
                    localEvents: [],
                    finishedGame: null,
                    gameTime: { minutes: 0, seconds: 0 },
                    dailyPlayedByDateLocale: {
                        ...prev.dailyPlayedByDateLocale,
                        [dailyPlayKey]: false,
                    },
                    game: {
                        ...prev.game,
                        sessionId: null,
                        grid: null,
                        solutionGrid: null,
                        annotations: [],
                        puzzleDensity: null,
                        solvedWordKeys: [],
                        lockedCellKeys: [],
                        pendingCellKeys: [],
                        pendingWordKeys: [],
                        scoreSnapshot: {
                            correctWords: 0,
                            totalWords: 0,
                            points: 0,
                            result: "0/0",
                            medal: null,
                            powerUpsUsed: 0,
                        },
                        userInput: [],
                        activeCell: null,
                        activeWord: null,
                        usedPowerUps: [],
                        powerUpLetterCells: [],
                        powerUpWordIndexes: [],
                        manualCheckActive: false,
                        clickFromClues: false,
                    },
                }));
                return;
            }

            setDailyCrosswordData(prev => ({
                ...prev,
                preparedToken: null,
                dailyAlreadyPlayed: false,
                dailyAvailability: "available",
                dailyGameSelected: true,
                selectedDailyDate,
                difficulty: data.difficulty ?? prev.difficulty,
                dailyPlayedByDateLocale: {
                    ...prev.dailyPlayedByDateLocale,
                    [dailyPlayKey]: false,
                },
                localEvents: [],
                finishedGame: null,
                gameTime: { minutes: 0, seconds: 0 },
                game: {
                    ...prev.game,
                    sessionId: null,
                    grid: null,
                    solutionGrid: null,
                    annotations: [],
                    puzzleDensity: null,
                    solvedWordKeys: [],
                    lockedCellKeys: [],
                    pendingCellKeys: [],
                    pendingWordKeys: [],
                    scoreSnapshot: {
                        correctWords: 0,
                        totalWords: 0,
                        points: 0,
                        result: "0/0",
                        medal: null,
                        powerUpsUsed: 0,
                    },
                    userInput: [],
                    activeCell: null,
                    activeWord: null,
                    usedPowerUps: [],
                    powerUpLetterCells: [],
                    powerUpWordIndexes: [],
                    manualCheckActive: false,
                    clickFromClues: false,
                },
            }));
            queryClient.invalidateQueries({ queryKey: ["fetchDailyCrossword"] });
        },
        onError: (error, variables) => {
            if (isAbortError(error)) {
                return;
            }
            if (getORPCErrorCode(error) === "DAILY_ALREADY_PLAYED") {
                const selectedDailyDate = resolveDailyDateKey(variables.dailyDate);
                const dailyPlayKey = createDailyPlayKey(dailyCrosswordData.language, selectedDailyDate);
                setDailyCrosswordData(prev => ({
                    ...prev,
                    selectedDailyDate,
                    dailyAvailability: "available",
                    dailyGameSelected: false,
                    dailyPlayedByDateLocale: {
                        ...prev.dailyPlayedByDateLocale,
                        [dailyPlayKey]: true,
                    },
                    dailyAlreadyPlayed: true,
                }));
                return;
            }
            setDailyCrosswordData((prev) => ({
                ...prev,
                dailyGameSelected: false,
            }));
            handleError(error, "Generate daily crossword");
        },
    });

    const {
        mutateAsync: mutateDailyStartAsync,
        isPending: dailyStartIsPending,
    } = useMutation({
        mutationFn: async (variables: {
            locale: string;
            isMobile: boolean;
            dailyDate?: string;
            timer: {
                active: boolean;
                mode: "stopwatch";
            };
            checkMode: "auto" | "manual";
            powerUps: {
                letter: { enabled: boolean; remaining: number };
                word: { enabled: boolean; remaining: number };
            };
        }) => client.dailyCrosswordStart(variables),
        onSuccess: (data) => {
            const dailyPlayKey = createDailyPlayKey(data.locale, data.dailyDate);
            setDailyCrosswordData(prev => ({
                ...prev,
                preparedToken: null,
                dailyAlreadyPlayed: true,
                dailyAvailability: "available",
                dailyGameSelected: true,
                selectedDailyDate: data.dailyDate,
                difficulty: data.difficulty ?? prev.difficulty,
                dailyPlayedByDateLocale: {
                    ...prev.dailyPlayedByDateLocale,
                    [dailyPlayKey]: true,
                },
                localEvents: [],
                finishedGame: null,
                gameTime: { minutes: 0, seconds: 0 },
                gameConfig: {
                    ...prev.gameConfig,
                    timer: {
                        active: data.timer.active,
                        mode: TimerMode.STOPWATCH,
                    },
                    powerUps: syncCrosswordPowerUps(prev.gameConfig.powerUps, data.powerUpsState),
                },
                game: {
                    ...prev.game,
                    sessionId: data.sessionId,
                    grid: data.gridMask,
                    solutionGrid: null,
                    annotations: data.annotations,
                    puzzleDensity: data.puzzleDensity ?? null,
                    solvedWordKeys: [],
                    lockedCellKeys: [],
                    pendingCellKeys: [],
                    pendingWordKeys: [],
                    scoreSnapshot: {
                        correctWords: 0,
                        totalWords: data.annotations.length,
                        points: 0,
                        result: `0/${data.annotations.length}`,
                        medal: null,
                        powerUpsUsed: 0,
                    },
                    userInput: [],
                    activeCell: null,
                    activeWord: null,
                    usedPowerUps: [],
                    powerUpLetterCells: [],
                    powerUpWordIndexes: [],
                    manualCheckActive: false,
                    clickFromClues: false,
                },
            }));
        },
        onError: (error) => {
            if (getORPCErrorCode(error) === "DAILY_ALREADY_PLAYED") {
                setDailyCrosswordData((prev) => ({
                    ...prev,
                    dailyGameSelected: false,
                }));
                markDailyAsPlayed("daily");
                return;
            }
            handleError(error, "Start daily crossword");
        },
    });

    const { mutateAsync: mutateCheckWordAsync } = useMutation({
        mutationFn: async (variables: {
            mode: GameMode;
            sessionId: string;
            word: { index: number; vertical: boolean; value: string };
        }) => {
            return client.crosswordCheckWord({
                sessionId: variables.sessionId,
                word: variables.word,
            });
        },
        onMutate: (variables) => {
            markPendingWords(variables.mode, [variables.word]);
        },
        onSuccess: (data, variables) => {
            applyProgress(variables.mode, data);
        },
        onSettled: (_data, _error, variables) => {
            clearPendingWords(variables.mode, [variables.word]);
        },
        onError: (error) => {
            handleError(error, "Crossword auto check");
        },
    });

    const { mutateAsync: mutateCheckManualAsync, isPending: checkManualIsPending } = useMutation({
        mutationFn: async (variables: {
            mode: GameMode;
            sessionId: string;
            words: Array<{ index: number; vertical: boolean; value: string }>;
        }) => {
            return client.crosswordCheckManual({
                sessionId: variables.sessionId,
                words: variables.words,
            });
        },
        onMutate: (variables) => {
            markPendingWords(variables.mode, variables.words);
        },
        onSuccess: (data, variables) => {
            const setCrosswordData = getSetCrosswordData(variables.mode);
            applyProgress(variables.mode, data);

            setCrosswordData((prev) => ({
                ...prev,
                game: {
                    ...prev.game,
                    manualCheckActive: true,
                },
            }));
        },
        onSettled: (_data, _error, variables) => {
            clearPendingWords(variables.mode, variables.words);
        },
        onError: (error) => {
            handleError(error, "Crossword manual check");
        },
    });

    const { mutateAsync: mutatePowerUpLetterAsync } = useMutation({
        mutationFn: async (variables: {
            mode: GameMode;
            sessionId: string;
            row: number;
            col: number;
        }) => {
            return client.crosswordPowerupLetter({
                sessionId: variables.sessionId,
                row: variables.row,
                col: variables.col,
            });
        },
        onMutate: (variables) => {
            markPendingCells(variables.mode, [`${variables.row}-${variables.col}`]);
        },
        onSuccess: (data, variables) => {
            const setCrosswordData = getSetCrosswordData(variables.mode);
            applyProgress(variables.mode, data);

            setCrosswordData((prev) => {
                const nextUserInput = [...(prev.game.userInput || [])];
                if (!nextUserInput[data.row]) {
                    nextUserInput[data.row] = [];
                }
                nextUserInput[data.row] = [...nextUserInput[data.row]];
                nextUserInput[data.row][data.col] = data.letter;

                return {
                    ...prev,
                    gameConfig: {
                        ...prev.gameConfig,
                        powerUps: syncCrosswordPowerUps(prev.gameConfig.powerUps, data.powerUpsState),
                    },
                    game: {
                        ...prev.game,
                        userInput: nextUserInput,
                        powerUpLetterCells: data.powerUpLetterCells,
                        powerUpWordIndexes: data.powerUpWordIndexes,
                        usedPowerUps: [...(prev.game.usedPowerUps || []), "letter"],
                    },
                };
            });
        },
        onSettled: (_data, _error, variables) => {
            clearPendingCells(variables.mode, [`${variables.row}-${variables.col}`]);
        },
        onError: (error) => {
            handleError(error, "Crossword letter power-up");
        },
    });

    const { mutateAsync: mutatePowerUpWordAsync } = useMutation({
        mutationFn: async (variables: {
            mode: GameMode;
            sessionId: string;
            index: number;
            vertical: boolean;
        }) => {
            return client.crosswordPowerupWord({
                sessionId: variables.sessionId,
                index: variables.index,
                vertical: variables.vertical,
            });
        },
        onMutate: (variables) => {
            markPendingWords(variables.mode, [{ index: variables.index, vertical: variables.vertical }]);
        },
        onSuccess: (data, variables) => {
            const setCrosswordData = getSetCrosswordData(variables.mode);
            applyProgress(variables.mode, data);

            setCrosswordData((prev) => {
                const nextUserInput = [...(prev.game.userInput || [])];

                for (const cell of data.cells) {
                    if (!nextUserInput[cell.row]) {
                        nextUserInput[cell.row] = [];
                    }
                    nextUserInput[cell.row] = [...nextUserInput[cell.row]];
                    nextUserInput[cell.row][cell.col] = cell.letter;
                }

                return {
                    ...prev,
                    gameConfig: {
                        ...prev.gameConfig,
                        powerUps: syncCrosswordPowerUps(prev.gameConfig.powerUps, data.powerUpsState),
                    },
                    game: {
                        ...prev.game,
                        userInput: nextUserInput,
                        powerUpLetterCells: data.powerUpLetterCells,
                        powerUpWordIndexes: data.powerUpWordIndexes,
                        usedPowerUps: [...(prev.game.usedPowerUps || []), "word"],
                    },
                };
            });
        },
        onSettled: (_data, _error, variables) => {
            clearPendingWords(variables.mode, [{ index: variables.index, vertical: variables.vertical }]);
        },
        onError: (error) => {
            handleError(error, "Crossword word power-up");
        },
    });

    const { mutateAsync: mutateGiveUpAsync, isPending: giveUpIsPending } = useMutation({
        mutationFn: async (variables: {
            mode: GameMode;
            sessionId: string;
            events: CrosswordBufferedEvent[];
        }) => {
            return client.crosswordGiveUp({
                sessionId: variables.sessionId,
                events: variables.events,
            });
        },
        onSuccess: (data, variables) => {
            const setCrosswordData = getSetCrosswordData(variables.mode);

            setCrosswordData((prev) => ({
                ...prev,
                finishedGame: CrosswordFinishedGame.GIVE_UP,
                game: {
                    ...prev.game,
                    solutionGrid: data.solutionGrid,
                    solvedWordKeys: [],
                    lockedCellKeys: [],
                    pendingCellKeys: [],
                    pendingWordKeys: [],
                    scoreSnapshot: data.scoreSnapshot,
                    powerUpLetterCells: [],
                    powerUpWordIndexes: [],
                    activeCell: null,
                    activeWord: null,
                },
            }));
        },
        onError: (error) => {
            handleError(error, "Crossword give up");
        },
    });

    const { mutateAsync: mutateFinalizeAsync } = useMutation({
        mutationFn: async (variables: {
            sessionId: string;
            events: CrosswordBufferedEvent[];
        }) => {
            return client.crosswordFinalize(variables);
        },
        onError: (error) => {
            handleError(error, "Crossword finalize");
        },
    });

    const onGenerateThemedCrossword = useCallback(async () => {
        try {
            await mutateThemedAsync({
                topic: themedCrosswordData.topic,
                difficulty: themedCrosswordData.difficulty,
                locale: themedCrosswordData.language,
                isMobile,
            });
        } catch (error) {
            if (!isAbortError(error)) {
                throw error;
            }
        }
    }, [isMobile, mutateThemedAsync, themedCrosswordData.topic, themedCrosswordData.difficulty, themedCrosswordData.language]);

    const onStartThemedCrossword = useCallback(async () => {
        if (!themedCrosswordData.preparedToken) {
            return null;
        }

        return mutateThemedStartAsync({
            preparedToken: themedCrosswordData.preparedToken,
            timer: {
                active: themedCrosswordData.gameConfig.timer.active,
                mode: "stopwatch",
            },
            checkMode: themedCrosswordData.gameConfig.checkMode,
            powerUps: toCrosswordPowerUpsRequest(themedCrosswordData.gameConfig.powerUps),
        });
    }, [mutateThemedStartAsync, themedCrosswordData]);

    const onGetDailyCrossword = useCallback(async (dailyDate?: string) => {
        try {
            await mutateDailyAsync({
                locale: dailyCrosswordData.language,
                isMobile,
                dailyDate,
            });
        } catch (error) {
            if (!isAbortError(error)) {
                throw error;
            }
        }
    }, [isMobile, dailyCrosswordData.language, mutateDailyAsync]);

    const onStartDailyCrossword = useCallback(async () => {
        return mutateDailyStartAsync({
            locale: dailyCrosswordData.language,
            isMobile,
            dailyDate: dailyCrosswordData.selectedDailyDate ?? undefined,
            timer: {
                active: dailyCrosswordData.gameConfig.timer.active,
                mode: "stopwatch",
            },
            checkMode: dailyCrosswordData.gameConfig.checkMode,
            powerUps: toCrosswordPowerUpsRequest(dailyCrosswordData.gameConfig.powerUps),
        });
    }, [dailyCrosswordData.gameConfig.checkMode, dailyCrosswordData.gameConfig.powerUps, dailyCrosswordData.gameConfig.timer.active, dailyCrosswordData.language, dailyCrosswordData.selectedDailyDate, isMobile, mutateDailyStartAsync]);

    const onGetStarterCrossword = useCallback(async (params: {
        slug: string;
        locale: string;
        topic: string;
        difficulty: typeof themedCrosswordData.difficulty;
    }) => {
        setThemedCrosswordData((prev) => ({
            ...prev,
            topic: params.topic,
            difficulty: params.difficulty,
        }));

        await mutateStarterAsync({
            slug: params.slug,
            locale: params.locale,
            topic: params.topic,
            difficulty: params.difficulty,
            isMobile,
            powerUps: {
                letter: {
                    enabled: themedCrosswordData.gameConfig.powerUps.some((powerUp) => powerUp.type === "letter" && powerUp.active),
                    remaining: themedCrosswordData.gameConfig.powerUps.find((powerUp) => powerUp.type === "letter")?.uses ?? 0,
                },
                word: {
                    enabled: themedCrosswordData.gameConfig.powerUps.some((powerUp) => powerUp.type === "word" && powerUp.active),
                    remaining: themedCrosswordData.gameConfig.powerUps.find((powerUp) => powerUp.type === "word")?.uses ?? 0,
                },
            },
        });
    }, [isMobile, mutateStarterAsync, setThemedCrosswordData, themedCrosswordData]);

    const cancelThemedRequest = useCallback(() => {
        themedRequestControllerRef.current?.abort();
        themedRequestControllerRef.current = null;

        if (themedCrosswordData.preparedToken) {
            void mutateThemedCancelAsync({
                preparedToken: themedCrosswordData.preparedToken,
            });
        }
    }, [mutateThemedCancelAsync, themedCrosswordData.preparedToken]);

    const cancelDailyRequest = useCallback(() => {
        dailyRequestControllerRef.current?.abort();
        dailyRequestControllerRef.current = null;
    }, []);

    const checkWord = useCallback(async (params: {
        mode: GameMode;
        sessionId: string;
        word: { index: number; vertical: boolean; value: string };
    }) => {
        const response = await mutateCheckWordAsync(params);
        const nextEvents = appendLocalEvent(params.mode, {
            eventType: "WORD_CHECKED",
            eventAt: new Date().toISOString(),
            payload: {
                wordRef: params.word,
                isCorrect: response.isCorrect,
            },
        });

        if (response.allSolved) {
            await mutateFinalizeAsync({
                sessionId: params.sessionId,
                events: nextEvents,
            });
            markDailyAsPlayed(params.mode);
            clearLocalEvents(params.mode);
            if (params.mode !== "public") {
                await refreshStats();
            }
        } else if (params.mode === "themed") {
            void refreshStats();
        }
    }, [appendLocalEvent, clearLocalEvents, markDailyAsPlayed, mutateCheckWordAsync, mutateFinalizeAsync, refreshStats]);

    const checkManual = useCallback(async (params: {
        mode: GameMode;
        sessionId: string;
        words: Array<{ index: number; vertical: boolean; value: string }>;
    }) => {
        const response = await mutateCheckManualAsync(params);
        const nextEvents = appendLocalEvent(params.mode, {
            eventType: "WORD_CHECKED",
            eventAt: new Date().toISOString(),
            payload: {
                words: params.words,
            },
        });

        if (response.allSolved) {
            await mutateFinalizeAsync({
                sessionId: params.sessionId,
                events: nextEvents,
            });
            markDailyAsPlayed(params.mode);
            clearLocalEvents(params.mode);
            if (params.mode !== "public") {
                await refreshStats();
            }
        } else if (params.mode === "themed") {
            void refreshStats();
        }
    }, [appendLocalEvent, clearLocalEvents, markDailyAsPlayed, mutateCheckManualAsync, mutateFinalizeAsync, refreshStats]);

    const applyLetterPowerUp = useCallback(async (params: {
        mode: GameMode;
        sessionId: string;
        row: number;
        col: number;
    }) => {
        await mutatePowerUpLetterAsync(params);
        appendLocalEvent(params.mode, {
            eventType: "POWERUP_USED",
            eventAt: new Date().toISOString(),
            payload: {
                powerUp: "letter",
                row: params.row,
                col: params.col,
            },
        });
        if (params.mode === "themed") {
            void refreshStats();
        }
    }, [appendLocalEvent, mutatePowerUpLetterAsync, refreshStats]);

    const applyWordPowerUp = useCallback(async (params: {
        mode: GameMode;
        sessionId: string;
        index: number;
        vertical: boolean;
    }) => {
        const response = await mutatePowerUpWordAsync(params);
        const nextEvents = appendLocalEvent(params.mode, {
            eventType: "POWERUP_USED",
            eventAt: new Date().toISOString(),
            payload: {
                powerUp: "word",
                index: params.index,
                vertical: params.vertical,
            },
        });

        if (response.allSolved) {
            await mutateFinalizeAsync({
                sessionId: params.sessionId,
                events: nextEvents,
            });
            markDailyAsPlayed(params.mode);
            clearLocalEvents(params.mode);
            if (params.mode !== "public") {
                await refreshStats();
            }
        } else if (params.mode === "themed") {
            void refreshStats();
        }
    }, [appendLocalEvent, clearLocalEvents, markDailyAsPlayed, mutateFinalizeAsync, mutatePowerUpWordAsync, refreshStats]);

    const giveUp = useCallback(async (params: {
        mode: GameMode;
        sessionId: string;
    }) => {
        await mutateGiveUpAsync({
            ...params,
            events: getCrosswordData(params.mode).localEvents,
        });
        markDailyAsPlayed(params.mode);
        clearLocalEvents(params.mode);
        if (params.mode !== "public") {
            await refreshStats();
        }
    }, [clearLocalEvents, getCrosswordData, markDailyAsPlayed, mutateGiveUpAsync, refreshStats]);

    return {
        themed: {
            isLoading: themedIsPending || starterIsPending,
            isStarting: themedStartIsPending,
            onGenerate: onGenerateThemedCrossword,
            onStart: onStartThemedCrossword,
            onGetStarter: onGetStarterCrossword,
            cancel: cancelThemedRequest,
            error: themedError,
        },
        daily: {
            isLoading: dailyIsPending,
            isStarting: dailyStartIsPending,
            onGetDaily: onGetDailyCrossword,
            onStart: onStartDailyCrossword,
            cancel: cancelDailyRequest,
            error: dailyError,
        },
        crosswordActions: {
            getCrosswordData,
            checkWord,
            checkManual,
            applyLetterPowerUp,
            applyWordPowerUp,
            giveUp,
            isCheckingManual: checkManualIsPending,
            isGivingUp: giveUpIsPending,
            isHeaderActionPending: checkManualIsPending || giveUpIsPending,
        },
    };
};
