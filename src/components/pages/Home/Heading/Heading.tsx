import { motion, type Variants } from "motion/react"
import styles from "./Heading.module.scss"
import { useTranslations } from "next-intl";

const WORD_COLORS = ["#F8C94D", "#22B1F6", "#9959F8", "#22B1F6", "#F8C94D", "#9959F8"];
const SHADOW_COLOR = "#292929";
const CHILDREN_STAGGER = 0.12;
const WORD_ANIMATION_DURATION = 0.35;
const COLORED_LAYER_DELAY = 0.1;
const BLACK_LAYER_DELAY = 0.32;

const coloredHeadingVariants: Variants = {
    hidden: {},
    visible: {
        transition: {
            delayChildren: COLORED_LAYER_DELAY,
            staggerChildren: CHILDREN_STAGGER,
        },
    },
};

const blackHeadingVariants: Variants = {
    hidden: {},
    visible: {
        transition: {
            delayChildren: BLACK_LAYER_DELAY,
            staggerChildren: CHILDREN_STAGGER,
        },
    },
};

const wordVariants: Variants = {
    hidden: {
        opacity: 0,
        y: 0,
    },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: WORD_ANIMATION_DURATION,
            ease: "easeOut" as const,
        },
    },
};

const Heading = () => {
    const t = useTranslations('Home');
    const headingText = t('heading').trim();
    const headingWords = headingText.split(/\s+/);
    const lastWordOffset = Math.max(headingWords.length - 1, 0) * CHILDREN_STAGGER;
    const titleAnimationDuration = Math.max(
        COLORED_LAYER_DELAY + lastWordOffset + WORD_ANIMATION_DURATION,
        BLACK_LAYER_DELAY + lastWordOffset + WORD_ANIMATION_DURATION,
    );

    return (
        <div className={styles.container}>
            <h1 className={styles.heading}>
                <span className={styles.srOnly}>{headingText}</span>

                <motion.span
                    aria-hidden="true"
                    className={styles.layer}
                    variants={coloredHeadingVariants}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                >
                    {headingWords.map((word, index) => (
                        <motion.span
                            key={`color-${word}-${index}`}
                            className={styles.word}
                            variants={wordVariants}
                            style={{ color: WORD_COLORS[index % WORD_COLORS.length] }}
                        >
                            {word}
                        </motion.span>
                    ))}
                </motion.span>

                <motion.span
                    aria-hidden="true"
                    className={styles.layer}
                    variants={blackHeadingVariants}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                >
                    {headingWords.map((word, index) => (
                        <motion.span
                            key={`black-${word}-${index}`}
                            className={styles.word}
                            variants={wordVariants}
                            style={{ color: SHADOW_COLOR }}
                        >
                            {word}
                        </motion.span>
                    ))}
                </motion.span>
            </h1>
            <motion.p
                className={styles.subtitle}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    delay: titleAnimationDuration,
                    duration: 0.3,
                    ease: "easeOut",
                }}
            >
                {t('subtitle')}
            </motion.p>
        </div>
    )
}

export default Heading
