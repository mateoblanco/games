import { useAddErrorToast } from "@/hooks/GameQueries/useAddErrorToast";
import {
    getORPCErrorCode,
    getORPCErrorPayload,
    getORPCErrorStatus,
    resolveErrorPresentation,
} from "@/lib/api-errors";
import { useOrpc } from "@/providers/OrpcProvider";
import { CrosswordData, CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { Annotation } from "@/store/types";
import { useCallback, useEffect, useRef } from "react";
import {
    getWordKey,
    getWordValueFromUserInput,
    getWordsAtCell,
    isWordComplete as isWordCompleteHelper,
} from "./helpers";

const AUTO_CHECK_DEBOUNCE_MS = 120;

type SetCrosswordData = (updater: (prev: CrosswordData) => CrosswordData) => void;

type UseCellAutoCheckParams = {
    getCrosswordData: () => CrosswordData;
    setCrosswordData: SetCrosswordData;
};

const useCellAutoCheck = ({
    getCrosswordData,
    setCrosswordData,
}: UseCellAutoCheckParams) => {
    const { client } = useOrpc();
    const addErrorToast = useAddErrorToast();
    const autoCheckTimeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const lastAutoCheckedValueRef = useRef<Record<string, string>>({});

    useEffect(() => {
        const timeouts = autoCheckTimeoutsRef.current;
        return () => {
            for (const timeoutId of Object.values(timeouts)) {
                clearTimeout(timeoutId);
            }
        };
    }, []);

    const scheduleAutoCheckForWord = useCallback((annotation: Annotation, nextUserInput: string[][]) => {
        const crosswordData = getCrosswordData();
        const sessionId = crosswordData.game.sessionId;
        if (crosswordData.gameConfig.checkMode !== "auto" || !sessionId) {
            return;
        }

        if (!isWordCompleteHelper(nextUserInput, annotation)) {
            return;
        }

        const wordKey = getWordKey(annotation);
        const value = getWordValueFromUserInput(nextUserInput, annotation);

        if (!value) {
            return;
        }

        if (lastAutoCheckedValueRef.current[wordKey] === value) {
            return;
        }

        if (autoCheckTimeoutsRef.current[wordKey]) {
            clearTimeout(autoCheckTimeoutsRef.current[wordKey]);
        }

        autoCheckTimeoutsRef.current[wordKey] = setTimeout(() => {
            setCrosswordData((prev) => ({
                ...prev,
                game: {
                    ...prev.game,
                    pendingWordKeys: Array.from(new Set([...(prev.game.pendingWordKeys || []), wordKey])),
                },
            }));

            void client.crosswordCheckWord({
                sessionId,
                word: {
                    index: annotation.index,
                    vertical: annotation.vertical,
                    value,
                },
            }).then((data) => {
                setCrosswordData((prev) => ({
                    ...prev,
                    finishedGame: data.allSolved ? CrosswordFinishedGame.WON : prev.finishedGame,
                    game: {
                        ...prev.game,
                        solvedWordKeys: data.solvedWordKeys,
                        lockedCellKeys: data.lockedCellKeys,
                        scoreSnapshot: data.scoreSnapshot,
                        ...(data.allSolved ? { activeCell: null, activeWord: null } : {}),
                    },
                }));
            }).catch((error) => {
                const status = getORPCErrorStatus(error);
                const payload = getORPCErrorPayload(error);
                const presentation = resolveErrorPresentation({
                    code: payload?.code ?? getORPCErrorCode(error),
                    source: "Crossword auto check",
                    status,
                });

                console.error("Crossword auto check failed", {
                    status,
                    code: payload?.code,
                    message: payload?.message,
                    error,
                });

                if (presentation.action === "toast") {
                    addErrorToast(presentation.descriptionKey);
                }
            }).finally(() => {
                setCrosswordData((prev) => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        pendingWordKeys: (prev.game.pendingWordKeys || []).filter((pendingWordKey) => pendingWordKey !== wordKey),
                    },
                }));
            });

            lastAutoCheckedValueRef.current[wordKey] = value;
        }, AUTO_CHECK_DEBOUNCE_MS);
    }, [addErrorToast, client, getCrosswordData, setCrosswordData]);

    const resetAutoCheckCacheAtCell = useCallback((row: number, col: number) => {
        const crosswordData = getCrosswordData();
        const wordsAtCell = getWordsAtCell(crosswordData.game.annotations, row, col);

        for (const word of wordsAtCell) {
            const wordKey = getWordKey(word);
            delete lastAutoCheckedValueRef.current[wordKey];

            const timeoutId = autoCheckTimeoutsRef.current[wordKey];
            if (timeoutId) {
                clearTimeout(timeoutId);
                delete autoCheckTimeoutsRef.current[wordKey];
            }
        }
    }, [getCrosswordData]);

    return {
        scheduleAutoCheckForWord,
        resetAutoCheckCacheAtCell,
    };
};

export default useCellAutoCheck;
