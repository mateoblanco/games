import { CluesViewMode } from "@/store/atoms/commonCrossword";
import { useAtom } from "jotai";
import { CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { ActiveWordHighlightWaveProvider } from "./ActiveWordHighlightWaveContext";
import Cell from "./Cell/Cell";
import { CorrectWordWaveProvider, type CorrectWordWavePayload } from "./CorrectWordWaveContext";
import styles from "./CrosswordGrid.module.scss";
import { useScopedCrosswordAtom } from "../CrosswordModeProvider";
import { GameType } from "@/store/atoms/common";
import { getWordCellKeys, getWordKey } from "./Cell/helpers";

const CORRECT_WORD_WAVE_CLEAR_MS = 550;


type Props ={
    setCrosswordHeight: (height: number) => void;
    setCrosswordWidth: (width: number) => void;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
}

const CrosswordGrid = (props:Props) => {
    const { setCrosswordHeight, setCrosswordWidth } = props;
    const crosswordAtom = useScopedCrosswordAtom();
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const grid = crosswordData.game.grid;
    const inputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
    const gridRef = useRef<HTMLDivElement>(null);
    const [activeWordHighlightWave, setActiveWordHighlightWave] = useState(0);
    const prevActiveWordKeyRef = useRef<string | null>(null);
    const [correctWordWave, setCorrectWordWave] = useState<CorrectWordWavePayload | null>(null);
    const correctWaveIdRef = useRef(0);
    const clearCorrectWaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const prevSolvedWordKeysSigRef = useRef<string | null>(null);

    const bumpActiveWordHighlightWave = useCallback(() => {
        setActiveWordHighlightWave((w) => w + 1);
    }, []);

    useEffect(() => {
        const current = crosswordData.game.activeWord
            ? getWordKey(crosswordData.game.activeWord)
            : null;
        if (current === prevActiveWordKeyRef.current) {
            return;
        }
        prevActiveWordKeyRef.current = current;
        if (current !== null) {
            queueMicrotask(() => {
                setActiveWordHighlightWave((w) => w + 1);
            });
        }
    }, [crosswordData.game.activeWord]);

    const solvedWordKeysSig = [...(crosswordData.game.solvedWordKeys || [])].sort().join("|");

    useEffect(() => {
        if (prevSolvedWordKeysSigRef.current === null) {
            prevSolvedWordKeysSigRef.current = solvedWordKeysSig;
            return;
        }
        if (prevSolvedWordKeysSigRef.current === solvedWordKeysSig) {
            return;
        }

        const prevSet = new Set(
            prevSolvedWordKeysSigRef.current === ""
                ? []
                : prevSolvedWordKeysSigRef.current.split("|"),
        );
        const currentKeys = solvedWordKeysSig === "" ? [] : solvedWordKeysSig.split("|");
        const added = currentKeys.filter((key) => !prevSet.has(key));
        prevSolvedWordKeysSigRef.current = solvedWordKeysSig;

        if (added.length === 0) {
            return;
        }

        if (clearCorrectWaveTimerRef.current) {
            clearTimeout(clearCorrectWaveTimerRef.current);
        }

        const annotations = crosswordData.game.annotations;
        const activeCell = crosswordData.game.activeCell ?? null;
        let origin: { row: number; col: number } | null = activeCell;

        if (origin) {
            const originKey = `${origin.row}-${origin.col}`;
            const originInSolvedWord = added.some((key) => {
                const ann = annotations.find((a) => getWordKey(a) === key);
                return ann ? getWordCellKeys(ann).includes(originKey) : false;
            });
            if (!originInSolvedWord) {
                origin = null;
            }
        }

        if (!origin) {
            const firstKey = added[0];
            const ann = annotations.find((a) => getWordKey(a) === firstKey);
            if (ann) {
                origin = { row: ann.start.y, col: ann.start.x };
            }
        }

        correctWaveIdRef.current += 1;
        const nextWaveId = correctWaveIdRef.current;

        queueMicrotask(() => {
            setCorrectWordWave({
                waveId: nextWaveId,
                wordKeys: new Set(added),
                origin,
            });
            clearCorrectWaveTimerRef.current = setTimeout(() => {
                setCorrectWordWave(null);
                clearCorrectWaveTimerRef.current = null;
            }, CORRECT_WORD_WAVE_CLEAR_MS);
        });
        // activeCell is read only when solvedWordKeysSig changes (same render as the check response).
        // eslint-disable-next-line react-hooks/exhaustive-deps -- avoid re-firing on every focus move
    }, [solvedWordKeysSig, crosswordData.game.annotations]);

    useEffect(() => {
        return () => {
            if (clearCorrectWaveTimerRef.current) {
                clearTimeout(clearCorrectWaveTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        const gridElement = gridRef.current;
        if (!gridElement) {
            return;
        }

        const updateSize = () => {
            setCrosswordHeight(gridElement.clientHeight);
            setCrosswordWidth(gridElement.clientWidth);
        };

        updateSize();
        const resizeObserver = new ResizeObserver(updateSize);
        resizeObserver.observe(gridElement);

        return () => {
            resizeObserver.disconnect();
        };
    }, [setCrosswordHeight, setCrosswordWidth]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            const isClickInsideInput = Object.values(inputRefs.current).some(
                (inputRef) => inputRef && inputRef.contains(target)
            );

            const clickedPowerUp = target instanceof Element
                ? Boolean(target.closest('[data-power-up]'))
                : false;
            
            if (!isClickInsideInput && !clickedPowerUp && crosswordData.game.cluesViewMode === CluesViewMode.LIST) {
                setCrosswordData(prev => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        activeCell: null,
                        activeWord: null,
                    },
                }));
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [crosswordData.game.cluesViewMode, setCrosswordData]);

    if (!grid) {
        return null;
    }

    return (
        <ActiveWordHighlightWaveProvider
            value={{
                wave: activeWordHighlightWave,
                bumpWave: bumpActiveWordHighlightWave,
            }}
        >
            <CorrectWordWaveProvider value={{ payload: correctWordWave }}>
                <div
                    className={styles.grid}
                    style={{
                        '--grid-columns': grid[0].length,

                    } as CSSProperties}
                    ref={gridRef}
                >
                    {grid.map((row, r) =>
                        row.split('').map((cell, c) => {
                            return (
                                <Cell
                                    key={`${r}-${c}`}
                                    row={r} col={c}
                                    inputRefs={inputRefs}
                                    isBlockedCell={cell === '#'}
                                    gameType={props.gameType}
                                />
                            );
                        }),
                    )}
                </div>
            </CorrectWordWaveProvider>
        </ActiveWordHighlightWaveProvider>
    );
}

export default CrosswordGrid;
