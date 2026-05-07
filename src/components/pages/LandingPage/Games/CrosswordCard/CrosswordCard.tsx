"use client";

import Button from "@/components/base/Button/Button";
import { GameType } from "@/store/atoms/common";
import styles from "./CrosswordCard.module.scss";
import classNames from "classnames";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

const TYPE_INTERVAL_MS = 520;

const CrosswordCard = () => {
    const t = useTranslations("LandingPage.Games.Crossword");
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
            eventName: "ClickLandingCrosswordPlay",
        });
        router.push(`/crossword`);
    }

    return (
        <div className={styles.crossword_card}>
            <div className={styles.crossword_card_content}>
                <h2 className={styles.card_title}>{t("title")}</h2>
                <p className={styles.card_description}>{t("description")}</p>
                <div className={styles.card_actions}>
                    <Button variant={GameType.CROSSWORD} label={t("play_label")} type="button" onClick={handlePlay} big />
                </div>


                <div className={styles.crossword_grid}>
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`0-0`} />
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`0-1`} />
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`0-2`}></div>
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`0-3`} />
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`0-4`} />
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked,)} key={`1-0`}></div>
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`1-1`}></div>
                    <div className={classNames(styles.crossword_grid_cell)} key={`1-2`}><p className={styles.index}>2</p> </div>
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`1-3`}></div>
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`1-4`}></div>
                    {wordCells.map((letter, index) => {
                        const isActiveCell = index === activeCellIndex;
                        const isTyped = index <= visibleTypedLetterIndex;

                        return (
                            <motion.div
                                className={classNames(
                                    styles.crossword_grid_cell,
                                    styles.active_word,
                                    isActiveCell && styles.active_cell,
                                )}
                                key={`2-${index}`}
                                layout
                                animate={prefersReducedMotion ? false : { scale: isActiveCell ? 1.15 : 1 }}
                                transition={{ type: "spring", duration: 0.3, bounce: 0 }}
                            >
                                {index === 0 ? <p className={styles.index}>1</p> : null}
                                {isTyped ? (
                                    <motion.span
                                        className={styles.letter}
                                        initial={prefersReducedMotion ? false : { opacity: 0, y: 6, scale: 0.88 }}
                                        animate={prefersReducedMotion ? false : { opacity: 1, y: 0, scale: 1 }}
                                        transition={{ type: "spring", duration: 0.28, bounce: 0 }}
                                    >
                                        {letter}
                                    </motion.span>
                                ) : null}
                            </motion.div>
                        );
                    })}
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`3-0`} />
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`3-1`} />
                    <div className={classNames(styles.crossword_grid_cell)} key={`3-2`}></div>
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`3-3`} />
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`3-4`} />
                    <div className={classNames(styles.crossword_grid_cell, styles.blocked)} key={`4-0`} />
                    <div className={classNames(styles.crossword_grid_cell)} key={`4-1`}><p className={styles.index}>3</p></div>
                    <div className={classNames(styles.crossword_grid_cell)} key={`4-2`}></div>
                    <div className={classNames(styles.crossword_grid_cell)} key={`4-3`} />
                    <div className={classNames(styles.crossword_grid_cell)} key={`4-4`} />
                </div>
            </div>
        </div>
    )
}

export default CrosswordCard;
