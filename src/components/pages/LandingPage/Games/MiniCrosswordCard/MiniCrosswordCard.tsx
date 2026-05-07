"use client";

import Button from "@/components/base/Button/Button";
import { GameType } from "@/store/atoms/common";
import styles from "./MiniCrosswordCard.module.scss";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import classNames from "classnames";
import {  useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { trackEvent } from "@/utils/mixpanel/mixpanel";


const TYPE_INTERVAL_MS = 520;

const miniGridRows = [
    ["blocked", "word", "blocked", "blocked","blocked"],
    ["empty", "word", "empty", "empty","empty"],
    ["blocked", "word", "blocked", "blocked","blocked"],
    ["blocked", "word", "blocked", "blocked","blocked"],
    ["blocked", "blocked", "blocked", "blocked","blocked"],
] as const;

const MiniCrosswordCard = () => {

    const t = useTranslations("LandingPage.Games.MiniCrossword");
    const prefersReducedMotion = useReducedMotion();
    const [activeLetterIndex, setActiveLetterIndex] = useState(-1);
    const wordCells = useMemo(() => t("preview_word").split(""), [t]);
    const activeCellIndex = prefersReducedMotion ? -1 : activeLetterIndex;
    const visibleTypedLetterIndex = prefersReducedMotion ? wordCells.length - 1 : Math.min(activeLetterIndex, wordCells.length - 1);
    const router = useRouter();

    useEffect(() => {
        if (prefersReducedMotion) {
            return;
        }

        const timeouts = wordCells.map((_, index) => (
            setTimeout(() => {
                setActiveLetterIndex(index);
            }, TYPE_INTERVAL_MS * (index + 1))
        ));
        timeouts.push(setTimeout(() => {
            setActiveLetterIndex(wordCells.length);
        }, TYPE_INTERVAL_MS * (wordCells.length + 1)));

        return () => {
            timeouts.forEach(clearTimeout);
        };
    }, [prefersReducedMotion, wordCells]);


    const handlePlay = () => {
        trackEvent({
            eventName: "ClickLandingMiniPlay",
        });
        router.push(`/mini-crossword`);
    }
    
    return (
        <div className={styles.mini_crossword_card}>
            <h2 className={styles.card_title}>{t("title")}</h2>
            <p className={styles.card_description}>{t("description")}</p>
            <div className={styles.card_actions}>
                <Button variant={GameType.MINI_CROSSWORD} label={t("play_label")} type="button" onClick={handlePlay} big />
            </div>

            <div className={styles.crossword_grid}>
                {miniGridRows.map((row, rowIndex) => (
                    row.map((cell, columnIndex) => {
                        if (cell === "blocked") {
                            return (
                                <div
                                    className={classNames(styles.crossword_grid_cell, styles.blocked)}
                                    key={`${rowIndex}-${columnIndex}`}
                                />
                            );
                        }

                        if (cell === "empty") {
                            return (
                                <div
                                    className={styles.crossword_grid_cell}
                                    key={`${rowIndex}-${columnIndex}`}
                                />
                            );
                        }

                        const isActiveCell = rowIndex === activeCellIndex;
                        const isTyped = rowIndex <= visibleTypedLetterIndex;

                        return (
                            <motion.div
                                className={classNames(
                                    styles.crossword_grid_cell,
                                    styles.active_word,
                                    isActiveCell && styles.active_cell,
                                )}
                                key={`${rowIndex}-${columnIndex}`}
                                layout
                                animate={prefersReducedMotion ? false : { scale: isActiveCell ? 1.15 : 1 }}
                                transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                            >
                                {rowIndex === 0 ? <p className={styles.index}>2</p> : null}
                                {isTyped ? (
                                    <motion.span
                                        className={styles.letter}
                                        initial={prefersReducedMotion ? false : { opacity: 0, y: 6, scale: 0.88 }}
                                        animate={prefersReducedMotion ? false : { opacity: 1, y: 0, scale: 1 }}
                                        transition={{ type: "spring", duration: 0.28, bounce: 0 }}
                                    >
                                        {wordCells[rowIndex]}
                                    </motion.span>
                                ) : null}
                            </motion.div>
                        );
                    })
                ))}
            </div>
        </div>
    )
}

export default MiniCrosswordCard;
