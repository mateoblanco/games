import { CluesViewMode, Direction, CrosswordFinishedGame } from "@/store/atoms/commonCrossword";
import { Annotation } from "@/store/types";
import classNames from "classnames";
import { useAtom } from "jotai";
import { useCallback, useEffect, useMemo, useRef } from "react";
import styles from "./Clues.module.scss";
import useCellHandlers from "../CrosswordGrid/Cell/useCellHandlers";
import ClueList from "./ClueList/ClueList";
import ClueMini from "./ClueMini/ClueMini";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "../constants";
import { useScopedCrosswordAtom } from "../CrosswordModeProvider";
import { GameType } from "@/store/atoms/common";
import { trackEvent } from "@/utils/mixpanel/mixpanel";
import { useUser } from "@/providers/UserProvider";

type Props = {
    crosswordHeight: number;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
}

const Clues = (props: Props) => {
    const crosswordAtom = useScopedCrosswordAtom();
    const [crosswordData, setCrosswordData] = useAtom(crosswordAtom);
    const annotations = crosswordData.game.annotations;
    const activeWord = crosswordData.game.activeWord || null
    const { isWordCompleteAndCorrect } = useCellHandlers()
    const isFinishedGame = crosswordData.finishedGame === CrosswordFinishedGame.GIVE_UP || crosswordData.finishedGame === CrosswordFinishedGame.WON || crosswordData.finishedGame === CrosswordFinishedGame.LOST;
    const clueItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    const getAnnotationKey = useCallback((annotation: Annotation) => {
        return `${annotation.vertical ? "down" : "across"}-${annotation.index}`;
    }, []);
    const { isAuthenticated } = useUser();

    // Handle clue click - select the word in the grid
    const handleClueClick = useCallback((annotation: Annotation) => {
        if (isFinishedGame) return

        const { start, vertical } = annotation;
        const startRow = start.y;
        const startCol = start.x;
        const newDirection = vertical ? Direction.DOWN : Direction.ACROSS;

        trackEvent({
            eventName: "ClickClue",
            gameType: GameType.CROSSWORD,
            isGuest: !isAuthenticated,
            mode: crosswordData.gameMode,
        })

        setCrosswordData(prev => ({
            ...prev,
            game: {
                ...prev.game,
                currentDirection: newDirection,
                activeCell: { row: startRow, col: startCol },
                activeWord: annotation,
                clickFromClues: true,
            },
        }));

    }, [setCrosswordData, isFinishedGame, crosswordData.gameMode, isAuthenticated]);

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
        if (!activeWord) return;
        if (crosswordData.game.cluesViewMode !== CluesViewMode.LIST) return;

        const activeClueKey = getAnnotationKey(activeWord);
        const activeClueElement = clueItemRefs.current[activeClueKey];
        if (!activeClueElement) return;

        activeClueElement.scrollIntoView({
            block: "start",
            inline: "nearest",
            behavior: "smooth",
        });
    }, [activeWord, crosswordData.game.cluesViewMode, getAnnotationKey]);

    useEffect(() => {

        const updateCluesViewMode = () => {
            if (window.innerWidth < MEDIA_QUERY_CLUES_BREAKPOINT) {
                setCrosswordData(prev => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        cluesViewMode: CluesViewMode.MINI,
                    },
                }));

                if (!activeWord && !isFinishedGame) {
                    moveToAdjacentAvailableWord("next")
                }

            } else {
                setCrosswordData(prev => ({
                    ...prev,
                    game: {
                        ...prev.game,
                        cluesViewMode: CluesViewMode.LIST,
                    },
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


    const getRevealedWordLetters = useCallback((annotation: Annotation) => {
        const letters: string[] = [];

        for (let i = 0; i < annotation.length; i++) {
            const row = annotation.vertical ? annotation.start.y + i : annotation.start.y;
            const col = annotation.vertical ? annotation.start.x : annotation.start.x + i;
            const fromSolution = crosswordData.game.solutionGrid?.[row]?.[col];
            const fromUserInput = crosswordData.game.userInput?.[row]?.[col];
            const value = (fromSolution && fromSolution !== "#") ? fromSolution : (fromUserInput || "");
            letters.push(value);
        }

        return letters;
    }, [crosswordData.game.solutionGrid, crosswordData.game.userInput]);

    const renderRevealedClue = (clue: Annotation) => {
        const letters = getRevealedWordLetters(clue);
        const clueItemClassName = classNames(styles.revealed_letter, {
            [styles.crossword]: props.gameType === GameType.CROSSWORD,
            [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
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
                        [styles.clue_item_crossword]: props.gameType === GameType.CROSSWORD,
                        [styles.clue_item_mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
                        [styles.active]: activeWord?.index === entry.index && activeWord?.vertical === entry.vertical && !isFinishedGame,
                        [styles.completed]: isWordCompleteAndCorrect(entry) && !isFinishedGame,
                        [styles.disabled]: isFinishedGame
                    });

                    return (
                        <li
                            key={`${entry.vertical ? 'down' : 'across'}-${index}`}
                        >
                            <button ref={(element) => {
                                clueItemRefs.current[getAnnotationKey(entry)] = element;
                            }} onClick={() => handleClueClick(entry)} className={clueItemClassName} aria-label={`${entry.vertical ? 'Down' : 'Across'} clue ${entry.index}`}>

                                <span className={styles.clue_index}>{entry.index}</span>
                                <div className={styles.clue_info}>
                                    <p className={classNames(styles.clue_text, {
                                        [styles.completed]: isWordCompleteAndCorrect(entry) && !isFinishedGame
                                    })}>{entry.clue}</p>
                                    {isFinishedGame && renderRevealedClue(entry)}
                                </div>
                            </button>
                        </li>
                    );
                })}
            </ul>
        )
    }

    return (
        <>
            {crosswordData.game.cluesViewMode === CluesViewMode.LIST
                && props.crosswordHeight
                && <ClueList
                    acrossClues={renderClues(acrossClues)}
                    downClues={renderClues(downClues)}
                    crosswordHeight={props.crosswordHeight}
                />}

            {crosswordData.game.cluesViewMode === CluesViewMode.MINI
                && <ClueMini
                    acrossClues={renderClues(acrossClues)}
                    downClues={renderClues(downClues)}
                    onClickClue={handleClueClick}
                    isFinishedGame={isFinishedGame}
                    onMoveToAdjacentAvailableWord={moveToAdjacentAvailableWord}
                    gameType={props.gameType}
                />}
        </>
    );
};

export default Clues;
