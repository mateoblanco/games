import {
    CluesViewMode,
    Direction,
    CrosswordFinishedGame,
    type CrosswordData,
} from "@/store/atoms/commonCrossword";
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
import { isWordCompleteAndCorrect as isWordCompleteAndCorrectHelper } from "../CrosswordGrid/Cell/helpers";

const sortAnnotations = (annotations: Annotation[]) => {
    return [...annotations].sort((a, b) => {
        if (a.index !== b.index) {
            return a.index - b.index;
        }
        if (a.vertical === b.vertical) {
            return 0;
        }
        return a.vertical ? 1 : -1;
    });
};

const getAvailableAnnotations = (crosswordData: CrosswordData) => {
    const sortedAnnotations = sortAnnotations(crosswordData.game.annotations);
    const solvedWordKeys = crosswordData.game.solvedWordKeys || [];
    const incompleteAnnotations = sortedAnnotations.filter(
        (annotation) => !isWordCompleteAndCorrectHelper(solvedWordKeys, annotation),
    );

    return incompleteAnnotations.length > 0 ? incompleteAnnotations : sortedAnnotations;
};

type Props = {
    crosswordHeight: number;
    crosswordWidth: number;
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

    const moveToAdjacentAvailableWord = useCallback((direction: "prev" | "next") => {
        trackEvent({
            eventName: "ClickClue",
            gameType: GameType.CROSSWORD,
            isGuest: !isAuthenticated,
            mode: crosswordData.gameMode,
        });

        setCrosswordData((prev) => {
            const nextAvailableAnnotations = getAvailableAnnotations(prev);
            if (nextAvailableAnnotations.length === 0) {
                return prev;
            }

            const step = direction === "next" ? 1 : -1;
            const currentActiveWord = prev.game.activeWord || null;
            const currentIndex = currentActiveWord
                ? nextAvailableAnnotations.findIndex((annotation) => (
                    annotation.index === currentActiveWord.index
                    && annotation.vertical === currentActiveWord.vertical
                ))
                : -1;

            const nextIndex = currentIndex === -1
                ? (direction === "next" ? 0 : nextAvailableAnnotations.length - 1)
                : (currentIndex + step + nextAvailableAnnotations.length) % nextAvailableAnnotations.length;
            const nextWord = nextAvailableAnnotations[nextIndex];

            if (!nextWord) {
                return prev;
            }

            return {
                ...prev,
                game: {
                    ...prev.game,
                    currentDirection: nextWord.vertical ? Direction.DOWN : Direction.ACROSS,
                    activeCell: { row: nextWord.start.y, col: nextWord.start.x },
                    activeWord: nextWord,
                    clickFromClues: true,
                },
            };
        });
    }, [crosswordData.gameMode, isAuthenticated, setCrosswordData]);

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
            const nextCluesViewMode = window.innerWidth < MEDIA_QUERY_CLUES_BREAKPOINT
                ? CluesViewMode.MINI
                : CluesViewMode.LIST;

            setCrosswordData((prev) => {
                if (prev.game.cluesViewMode === nextCluesViewMode) {
                    return prev;
                }

                return {
                    ...prev,
                    game: {
                        ...prev.game,
                        cluesViewMode: nextCluesViewMode,
                    },
                };
            });

            if (nextCluesViewMode === CluesViewMode.MINI && !activeWord && !isFinishedGame) {
                moveToAdjacentAvailableWord("next");
            }
        };

        updateCluesViewMode();
        window.addEventListener("resize", updateCluesViewMode);

        return () => {
            window.removeEventListener("resize", updateCluesViewMode);
        };
    }, [activeWord, isFinishedGame, moveToAdjacentAvailableWord, setCrosswordData]);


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
                    isFinishedGame={isFinishedGame}
                    onMoveToAdjacentAvailableWord={moveToAdjacentAvailableWord}
                    gameType={props.gameType}
                    crosswordWidth={props.crosswordWidth}
                />}
        </>
    );
};

export default Clues;
