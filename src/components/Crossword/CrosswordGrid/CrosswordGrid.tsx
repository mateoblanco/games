import { CluesViewMode } from "@/store/atoms/commonCrossword";
import { useAtom } from "jotai";
import { CSSProperties, useEffect, useRef } from "react";
import Cell from "./Cell/Cell";
import styles from "./CrosswordGrid.module.scss";
import { useScopedCrosswordAtom } from "../CrosswordModeProvider";
import { GameType } from "@/store/atoms/common";


type Props ={
    setCrosswordHeight: (height: number) => void;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
}

const CrosswordGrid = (props:Props) => {
    const { setCrosswordHeight } = props;
    const crosswordAtom = useScopedCrosswordAtom();
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const grid = crosswordData.game.grid;
    const inputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
    const gridRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const gridElement = gridRef.current;
        if (!gridElement) {
            return;
        }

        const updateHeight = () => {
            setCrosswordHeight(gridElement.clientHeight);
        };

        updateHeight();
        const resizeObserver = new ResizeObserver(updateHeight);
        resizeObserver.observe(gridElement);

        return () => {
            resizeObserver.disconnect();
        };
    }, [setCrosswordHeight]);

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
    );
}

export default CrosswordGrid;
