import { crosswordAtom } from "@/store/atoms/crosswordAtom";
import { useAtom, useAtomValue } from "jotai";
import { CSSProperties, useEffect, useRef } from "react";
import Cell from "./Cell/Cell";
import styles from "./CrosswordGrid.module.scss";


const CrosswordGrid = () => {
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const grid = crosswordData.grid!;
    const inputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            const isClickInsideInput = Object.values(inputRefs.current).some(
                (inputRef) => inputRef && inputRef.contains(target)
            );
            
            if (!isClickInsideInput) {
                setCrosswordData(prev => ({
                    ...prev,
                    activeCell: null,
                    activeWord: null,
                }));
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    

    return (
        <div
            className={styles.grid}
            style={{ '--grid-columns': grid[0].length } as CSSProperties}
        >
            {grid.map((row, r) =>
                row.split('').map((cell, c) => {
                    return (
                        <Cell
                            key={`${r}-${c}`}
                            row={r} col={c}
                            inputRefs={inputRefs}
                            isBlockedCell={cell === '#'}
                        />
                    );
                }),
            )}
        </div>
    );
}

export default CrosswordGrid;