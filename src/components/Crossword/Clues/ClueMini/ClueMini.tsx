import ChevronRightIcon from "@/assets/icons/large_chevron_right.svg";
import ChevronLeftIcon from "@/assets/icons/large_chevron_left.svg";
import Button from "@/components/base/Button/Button";
import Modal from "@/components/base/Modal/Modal";
import styles from "./ClueMini.module.scss";
import { useAtomValue } from "jotai";
import { useState } from "react";
import { MEDIA_QUERY_CLUES_BREAKPOINT } from "../../constants";
import { useTranslations } from "next-intl";
import { useScopedCrosswordAtom } from "../../CrosswordModeProvider";
import { GameType } from "@/store/atoms/common";
import classNames from "classnames";

type Props = {
    isFinishedGame: boolean;
    acrossClues: React.ReactNode;
    downClues: React.ReactNode;
    onMoveToAdjacentAvailableWord: (direction: "prev" | "next") => void;
    gameType: GameType.CROSSWORD | GameType.MINI_CROSSWORD;
    crosswordWidth: number;
}

const ClueMini = (props: Props) => {
    const [openViewCluesModal, setOpenViewCluesModal] = useState(false);
    const t = useTranslations('Games.Crossword.Clues');
    const crosswordAtom = useScopedCrosswordAtom();
    const crosswordData = useAtomValue(crosswordAtom);
    const activeWord = crosswordData.game.activeWord || null

    const handleViewClues = () => {
        setOpenViewCluesModal(true);
    }

    const cluesSmallContainerListClassName = classNames(styles.clues_small_container_list, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
    });

    return (
        <>
            {!props.isFinishedGame
                && <div className={cluesSmallContainerListClassName}
                    style={{
                        '--media-query-clues-breakpoint': `${MEDIA_QUERY_CLUES_BREAKPOINT}px`,
                        ...(props.crosswordWidth ? { '--crossword-width': `${props.crosswordWidth}px` } : {}),
                    } as React.CSSProperties}>
                    <div className={styles.clues_small_container}>
                        <h3 className={styles.clues_small_container_index}>{activeWord?.index} {activeWord?.vertical ? t('down_heading') : t('across_heading')}</h3>
                        <p className={styles.clues_small_container_clue}>{activeWord?.clue}</p>
                    </div>
                    <div className={styles.clues_small_container_actions}>
                        <button
                            type="button"
                            aria-label={"Previous clue"}
                            onClick={() => props.onMoveToAdjacentAvailableWord("prev")}
                        >
                            <ChevronLeftIcon width={16} height={16} />
                        </button>
                        <button
                            type="button"
                            aria-label={"Next clue"}
                            onClick={() => props.onMoveToAdjacentAvailableWord("next")}
                        >
                            <ChevronRightIcon width={16} height={16} />
                        </button>
                    </div>
                </div>}

            {props.isFinishedGame
                && <>
                    <Button type="button" variant="secondary" label={t('view_clues_label')} onClick={() => handleViewClues()} fullWidth={true}/>
                    <Modal open={openViewCluesModal} onOpenChange={setOpenViewCluesModal} scrollable>
                        <div className={styles.modal_container}>

                            <h3 className={styles.heading}>{t('across_heading')}</h3>
                            {props.acrossClues}

                            <h3 className={styles.heading}>{t('down_heading')}</h3>
                            {props.downClues}
                        </div>
                    </Modal>
                </>}
        </>
    )
}

export default ClueMini;
