import { crosswordAtom, Direction } from "@/store/atoms/crosswordAtom";
import { Annotation } from "@/store/types";
import classNames from "classnames";
import { useAtom } from "jotai";
import { useCallback, useMemo } from "react";
import styles from "./Clues.module.scss";
import useCellHandlers from "../CrosswordGrid/Cell/useCellHandlers";


const Clues = () => {
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const annotations = crosswordData.annotations;
    const activeWord = crosswordData.activeWord || null

    const { isWordCompleteAndCorrect } = useCellHandlers()

    // Handle clue click - select the word in the grid
    const handleClueClick = useCallback((annotation: Annotation) => {
        const { start, vertical } = annotation;
        const startRow = start.y;
        const startCol = start.x;
        const newDirection = vertical ? Direction.DOWN : Direction.ACROSS;

        setCrosswordData(prev => ({
            ...prev,
            currentDirection: newDirection,
            activeCell: { row: startRow, col: startCol },
            activeWord: annotation,
            clickFromClues: true,
        }));

    }, [setCrosswordData,]);

    const acrossClues = useMemo(() => {
        return annotations.filter(annotation => annotation.vertical === false);
    }, [annotations]);

    const downClues = useMemo(() => {
        return annotations.filter(annotation => annotation.vertical === true);
    }, [annotations]);


    const renderClues = (clues: Annotation[]) => {
        return (
            <ul className={styles.clue_list}>
                {clues.map((entry, index) => {
                    const clueItemClassName = classNames(styles.clue_item, {
                        [styles.active]: activeWord?.index === entry.index,
                        [styles.completed]: isWordCompleteAndCorrect(entry),
                    });

                    return (
                        <li key={`${entry.vertical ? 'down' : 'across'}-${index}`} onClick={() => handleClueClick(entry)} className={clueItemClassName}>
                            <span className={styles.clue_index}>{entry.index}</span>
                            <p>{entry.clue}</p>
                            {/* <p>{entry.word}</p> */}
                        </li>
                    );
                })}
            </ul>
        )
    }


    return (
        <div className={styles.clues_container_list}>
            <div className={styles.clues_container}>
                <h3 className={styles.heading}>ACROSS</h3>
                {renderClues(acrossClues)}
            </div>
            <div className={styles.clues_container}>
                <h3 className={styles.heading}>DOWN</h3>
                {renderClues(downClues)}
            </div>

        </div>
    );
};

export default Clues;