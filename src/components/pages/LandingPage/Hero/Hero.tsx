"use client";

import Button from "@/components/base/Button/Button";
import CrosswordIcon from "../../AppHome/Card/CrosswordCard/CrosswordIcon/CrosswordIcon";
import MiniCrosswordIcon from "../../AppHome/Card/MiniCrosswordCard/MiniCrosswordIcon/MiniCrosswordIcon";
import TriviaIcon from "../../AppHome/Card/TriviaCard/TriviaIcon/TriviaIcon";
import AIIcon from "@/assets/icons/ai.svg";
import Heading from "../../common/Heading/Heading";
import styles from "./Hero.module.scss";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AuthSignUpButton } from "@/components/common/AuthRedirectButtons/AuthRedirectButtons";
import { useRouter } from "@/i18n/navigation";
import { trackEvent } from "@/utils/mixpanel/mixpanel";


type AnimatedIconContainerProps = {
    children: ReactNode;
    style: CSSProperties;
    delay?: number;
    onMouseEnter?: () => void;
    onMouseLeave?: () => void;
};

const iconDragConstraints = {
    top: -80,
    right: 80,
    bottom: 80,
    left: -80,
};

const AnimatedIconContainer = ({ children, style, delay = 1, onMouseEnter, onMouseLeave }: AnimatedIconContainerProps) => {
    const prefersReducedMotion = useReducedMotion();

    return (
        <motion.div
            className={styles.icon_container}
            style={style}
            initial={prefersReducedMotion ? false : {
                opacity: 0,
                scale: 0,
            }}
            animate={prefersReducedMotion ? false : {
                opacity: 1,
                scale: 1,
            }}
            transition={{ type: "spring", duration: 0.6, bounce: 0, delay }}
            drag
            draggable={false}
            dragConstraints={iconDragConstraints}
            dragElastic={0.22}
            dragMomentum={!prefersReducedMotion}
            dragTransition={{ power: 0.28, timeConstant: 450, bounceStiffness: 220, bounceDamping: 24 }}
            whileDrag={prefersReducedMotion ? undefined : { scale: 1.05 }}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
        >
            <div className={styles.icon_content}>
                {children}
            </div>
        </motion.div>
    );
};

const CrosswordIconComponent = ({ delay }: { delay: number }) => {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <AnimatedIconContainer
            style={{ top: "-15%", left: "-15%" }}
            delay={delay}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <CrosswordIcon isHovered={isHovered} />
        </AnimatedIconContainer>
    )
}

const TriviaIconComponent = ({ delay }: { delay: number }) => {
    const [isHovered, setIsHovered] = useState(false);
    return (
        <AnimatedIconContainer style={{ top: '-5%', right: '-15%' }}
            delay={delay}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <TriviaIcon isHovered={isHovered} />
        </AnimatedIconContainer>
    )
}

const MiniCrosswordIconComponent = ({ delay }: { delay: number }) => {
    const [isHovered, setIsHovered] = useState(false);
    return (
        <AnimatedIconContainer style={{ bottom: '-70%', left: '0' }}
            delay={delay}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <MiniCrosswordIcon isHovered={isHovered} />
        </AnimatedIconContainer>
    )
}


const Hero = () => {
    const t = useTranslations("LandingPage.Hero");
    const router = useRouter();

    const handleStartPlaying = () => {
        trackEvent({
            eventName: "ClickLandingHeroStartPlaying",
        });
        router.push(`/play`);
    }

    return (
        <section className={styles.hero}>

            <div className={styles.heading_container}>
                <Heading heading={t("heading")} subtitle={t("subtitle")} size="large" animationType="letter" />

                <CrosswordIconComponent delay={1} />
                <TriviaIconComponent delay={1.08} />
                <MiniCrosswordIconComponent delay={1.16} />

                <AnimatedIconContainer style={{ top: "60%", left: "-25%" }} delay={1.24}>
                    <AIIcon width={40} height={40} className={styles.ai_icon_trivia} />
                </AnimatedIconContainer>
                <AnimatedIconContainer style={{ top: "60%", right: "-25%" }} delay={1.32}>
                    <AIIcon width={35} height={35} className={styles.ai_icon_mini_crossword} />
                </AnimatedIconContainer>
                <AnimatedIconContainer style={{ bottom: '-70%', right: '0' }} delay={1.4}>
                    <AIIcon width={75} height={75} className={styles.ai_icon_crossword} />
                </AnimatedIconContainer>

            </div>

            <motion.div
                className={styles.actions_container}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 1.16 }}
            >
                    <Button variant="primary" label={t("start_playing_label")} type="button" onClick={handleStartPlaying} big />
                <p className={styles.no_account_needed}>{t("no_account_needed")}</p>
            </motion.div>
        </section>
    );
};

export default Hero;