"use client";

import type { CSSProperties, ReactNode } from "react";
import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import styles from "./Games.module.scss";
import CrosswordCard from "./CrosswordCard/CrosswordCard";
import MiniCrosswordCard from "./MiniCrosswordCard/MiniCrosswordCard";
import TriviaCard from "./TriviaCard/TriviaCard";
import { useTranslations } from "next-intl";

type RevealCardProps = {
    children: ReactNode;
    className: string;
    delay?: number;
    minHeight: CSSProperties["minHeight"];
}

const RevealCard = ({ children, className, delay = 0, minHeight }: RevealCardProps) => {
    const ref = useRef<HTMLDivElement>(null);
    const shouldReduceMotion = useReducedMotion();
    const isInView = useInView(ref, {
        amount: 0.35,
        once: true,
    });

    return (
        <motion.div
            ref={ref}
            className={className}
            initial={false}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: shouldReduceMotion ? 0 : 16 }}
            transition={{ duration: 0.45, delay, ease: [0.2, 0, 0, 1] }}
            style={isInView ? undefined : { minHeight }}
        >
            {isInView ? children : null}
        </motion.div>
    )
}

const Games = () => {
    const t = useTranslations("LandingPage.Games");

    return (
        <section className={styles.games_grid}>
            <RevealCard className={styles.crossword_card_reveal} minHeight="360px">
                <CrosswordCard />
            </RevealCard>
            <RevealCard className={styles.trivia_card_reveal} minHeight="280px" delay={0.08}>
                <TriviaCard />
            </RevealCard>
            <RevealCard className={styles.mini_crossword_card_reveal} minHeight="280px" delay={0.12}>
                <MiniCrosswordCard />
            </RevealCard>
            <RevealCard className={styles.more_games_reveal} minHeight="180px" delay={0.08}>
                <div className={styles.more_games_coming_soon}>
                    <p className={styles.more_games_card_title}>{t("more_games_title")}</p>
                    <p className={styles.card_description}>{t("more_games_description")}</p>
                </div>
            </RevealCard>
        </section>
    )
}

export default Games;