"use client";

import classNames from "classnames";
import styles from "./Features.module.scss";
import type { CSSProperties, ReactNode } from "react";
import { useMemo, useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { LOGIN_INFO_MODAL_TOPICS } from "../../Topics";
import { useLocale, useTranslations } from "next-intl";
import useAnimatedPlaceholder from "@/components/common/Prompt/useAnimatedPlaceholder";
import Button from "@/components/base/Button/Button";
import { GameType } from "@/store/atoms/common";
import ArrowRightIcon from '@/assets/icons/arrow_right.svg';
import ResultIcon from "@/assets/icons/result_insight.svg";
import PointsIcon from "@/assets/icons/points_insight.svg";
import Position_1_Icon from "@/assets/icons/leaderboard_1.svg";
import Position_2_Icon from "@/assets/icons/leaderboard_2.svg";
import Position_3_Icon from "@/assets/icons/leaderboard_3.svg";
import FaceIcon from "@/assets/icons/face.svg";



const renderPosition = (position: number) => {
    if (position === 1) {
        return <Position_1_Icon width={18} height={18} />;
    } else if (position === 2) {
        return <Position_2_Icon width={18} height={18} />;
    } else if (position === 3) {
        return <Position_3_Icon width={18} height={18} />;
    }
    return position
}

type RevealFeatureBlockProps = {
    children: ReactNode;
    delay?: number;
    minHeight: CSSProperties["minHeight"];
}

const RevealFeatureBlock = ({ children, delay = 0, minHeight }: RevealFeatureBlockProps) => {
    const ref = useRef<HTMLDivElement>(null);
    const shouldReduceMotion = useReducedMotion();
    const isInView = useInView(ref, {
        amount: 0.35,
        once: true,
    });

    return (
        <motion.div
            ref={ref}
            initial={false}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: shouldReduceMotion ? 0 : 16 }}
            transition={{ duration: 0.45, delay, ease: [0.2, 0, 0, 1] }}
            style={isInView ? undefined : { minHeight }}
        >
            {isInView ? children : null}
        </motion.div>
    )
}

const Features = () => {
    const locale = useLocale();
    const t = useTranslations("LandingPage.Features");


    const topics = useMemo(() => {

        return LOGIN_INFO_MODAL_TOPICS.map((topic) => locale === "es" ? topic.es : topic.en);
    }, [locale]);

    const leaderboard = useMemo(() => ([
        {
            id: "1",
            playerDisplayName: t("leaderboard_player_1"),
            resultLabel: t("leaderboard_result_1"),
            powerUpsUsedCount: 0,
        },
        {
            id: "2",
            playerDisplayName: t("leaderboard_player_2"),
            resultLabel: t("leaderboard_result_2"),
            powerUpsUsedCount: 1,
        },
        {
            id: "3",
            playerDisplayName: t("leaderboard_player_3"),
            resultLabel: t("leaderboard_result_3"),
            powerUpsUsedCount: 3,
        },
    ]), [t]);

    const placeholder = useAnimatedPlaceholder({ topics, showPlaceholder: false });

    const inputClassName = classNames(styles.fake_input, {
        // [styles.crossword]: props.gameType === GameType.CROSSWORD,
        // [styles.trivia]: props.gameType === GameType.TRIVIA,
    });

    return (
        <section className={styles.container}>
            <RevealFeatureBlock minHeight="40px" >
                <h4 className={styles.title}>{t("title")}</h4>
            </RevealFeatureBlock>
            <section className={styles.features_grid}>
                <RevealFeatureBlock minHeight="360px" delay={0.06}>
                    <div className={styles.feature_card}>
                        <div className={styles.feature_card_text}>
                            <h4 className={styles.feature_card_title}>{t("topic_title")}</h4>
                            <p className={styles.feature_card_description}>{t("topic_description")}</p>
                        </div>


                        <div className={classNames(styles.feature_card_interactive, styles.topic_card)}>
                            <div className={styles.fake_input_container}>
                                <div className={inputClassName} aria-hidden="true">
                                    <div className={styles.fake_input_content}>

                                        <span className={styles.fake_input_text}>{placeholder}</span>
                                        <span className={styles.fake_input_caret} />
                                    </div>

                                    <Button
                                        type='button'
                                        icon={<ArrowRightIcon width={14} height={14} />}
                                        variant={GameType.CROSSWORD}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </RevealFeatureBlock>

                <RevealFeatureBlock minHeight="360px" delay={0.08}>
                    <div className={styles.feature_card}>
                        <div className={classNames(styles.feature_card_interactive, styles.share_card)}>

                    


                            <div className={styles.table}>
                                <div className={styles.table_header} key={"table_header"}>
                                    <p className={styles.position} />
                                    <p className={styles.user_name_header}>{t("player_header")}</p>
                                    <ResultIcon width={18} height={18} />
                                    <PointsIcon width={18} height={18} />
                                </div>
                                {leaderboard.map((entry, index) => {
                                    const position = index + 1;
                                    const colorIndex = ((position - 1) % 10) + 1;                                

                                    return (
                                        <div className={styles.table_row} key={entry.id}>
                                            <p className={styles.position}>{renderPosition(position)}</p>
                                            <div className={styles.user_name_container}>
                                                <span className={classNames(styles.avatar, styles[`color_${colorIndex}`])}>
                                                    <FaceIcon width={14} height={14} />
                                                </span>
                                                <p className={styles.user_name}>{entry.playerDisplayName}</p>
                                            </div>
                                            <p className={styles.value}> {entry.resultLabel ?? t("empty_value")}</p>
                                            <p className={styles.value}>{entry.powerUpsUsedCount > 0 ? entry.powerUpsUsedCount : t("empty_value")}</p>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                        <div className={styles.feature_card_text}>
                            <h4 className={styles.feature_card_title}>{t("share_title")}</h4>
                            <p className={styles.feature_card_description}>{t("share_description")}</p>
                        </div>
                    </div>
                </RevealFeatureBlock>
            </section>
        </section>
    )
}

export default Features;