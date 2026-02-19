import { CluesViewMode, crosswordAtom, Direction, FinishedGame } from "@/store/atoms/crosswordAtom";
import { Annotation } from "@/store/types";
import classNames from "classnames";
import { useAtom } from "jotai";
import { useCallback,useEffect,useMemo, } from "react";
import styles from "./Clues.module.scss";
import useCellHandlers from "../CrosswordGrid/Cell/useCellHandlers";
import ClueList from "./ClueList/ClueList";
import ClueMini from "./ClueMini/ClueMini";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "../constants";

type Props = {
    crosswordHeight: number;
}

const Clues = (props: Props) => {
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const annotations = crosswordData.annotations;
    const activeWord = crosswordData.activeWord || null
    const { isWordCompleteAndCorrect } = useCellHandlers()
    const isFinishedGame = crosswordData.finishedGame === FinishedGame.REVEALED || crosswordData.finishedGame === FinishedGame.WON || crosswordData.finishedGame === FinishedGame.LOST;

    // Handle clue click - select the word in the grid
    const handleClueClick = useCallback((annotation: Annotation) => {
        if (isFinishedGame) return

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

    }, [setCrosswordData, isFinishedGame]);

    const sortedAnnotations = useMemo(() => {
        return [...annotations].sort((a, b) => {
            if (a.index !== b.index) {
                return a.index - b.index;
            }
            if (a.vertical === b.vertical) {
                return 0;
            }
            return a.vertical ? 1 : -1;
        });
    }, [annotations]);

    const availableAnnotations = useMemo(() => {
        const incomplete = sortedAnnotations.filter(annotation => !isWordCompleteAndCorrect(annotation));
        return incomplete.length > 0 ? incomplete : sortedAnnotations;
    }, [sortedAnnotations, isWordCompleteAndCorrect]);

    

    

    const moveToAdjacentAvailableWord = (direction: "prev" | "next") => {
        if (availableAnnotations.length === 0) return;

        const step = direction === "next" ? 1 : -1;
        const currentIndex = activeWord
            ? availableAnnotations.findIndex(annotation => (
                annotation.index === activeWord.index && annotation.vertical === activeWord.vertical
            ))
            : -1;

        let nextIndex = currentIndex;
        if (currentIndex === -1) {
            nextIndex = direction === "next" ? 0 : availableAnnotations.length - 1;
        } else {
            nextIndex = (currentIndex + step + availableAnnotations.length) % availableAnnotations.length;
        }

        const nextWord = availableAnnotations[nextIndex];
        handleClueClick(nextWord);
    };

    useEffect(() => {

        const updateCluesViewMode = () => {
            if (window.innerWidth < MEDIA_QUERY_CLUES_BREAKPOINT) {
                setCrosswordData(prev => ({
                    ...prev,
                    cluesViewMode: CluesViewMode.MINI,
                }));

                if (!activeWord && !isFinishedGame) {
                    moveToAdjacentAvailableWord("next")
                }

            } else {
                setCrosswordData(prev => ({
                    ...prev,
                    cluesViewMode: CluesViewMode.LIST,
                }));
            }
        };

        updateCluesViewMode();
        const resizeObserver = new ResizeObserver(updateCluesViewMode);
        resizeObserver.observe(document.body);

        return () => {
            resizeObserver.disconnect();
        };
    }, [crosswordData.finishedGame]);


    const acrossClues = useMemo(() => {
        return annotations.filter(annotation => annotation.vertical === false);
    }, [annotations]);

    const downClues = useMemo(() => {
        return annotations.filter(annotation => annotation.vertical === true);
    }, [annotations]);






    const renderRevealedClue = (clue: Annotation) => {
        const letters = clue.word.split("");
        const clueItemClassName = classNames(styles.revealed_letter, {
            [styles.completed]: isWordCompleteAndCorrect(clue),
        });
        return (
            <div className={styles.revealed_letters}>
                {letters.map((letter, index) => (
                    <span key={`${clue.index}-${index}-${letter}`} className={clueItemClassName}>{letter}</span>
                ))}
            </div>
        )
    }


    const renderClues = (clues: Annotation[]) => {
        return (
            <ul className={styles.clue_list}>
                {clues.map((entry, index) => {
                    const clueItemClassName = classNames(styles.clue_item, {
                        [styles.active]: activeWord?.index === entry.index && !isFinishedGame,
                        [styles.completed]: isWordCompleteAndCorrect(entry) && !isFinishedGame,
                        [styles.disabled]: isFinishedGame
                    });

                    return (
                        <li key={`${entry.vertical ? 'down' : 'across'}-${index}`} onClick={() => handleClueClick(entry)} className={clueItemClassName}>
                            <span className={styles.clue_index}>{entry.index}</span>
                            <div className={styles.clue_info}>
                                <p>{entry.clue}</p>
                                {isFinishedGame && renderRevealedClue(entry)}
                            </div>
                        </li>
                    );
                })}
            </ul>
        )
    }

    return (
        <>
            {crosswordData.cluesViewMode === CluesViewMode.LIST
                && props.crosswordHeight
                && <ClueList
                    acrossClues={renderClues(acrossClues)}
                    downClues={renderClues(downClues)}
                    crosswordHeight={props.crosswordHeight}
                />}

            {crosswordData.cluesViewMode === CluesViewMode.MINI
                && <ClueMini
                    acrossClues={renderClues(acrossClues)}
                    downClues={renderClues(downClues)}
                    onClickClue={handleClueClick}
                    isFinishedGame={isFinishedGame}
                    onMoveToAdjacentAvailableWord={moveToAdjacentAvailableWord}
                />}
        </>
    );
};

export default Clues;