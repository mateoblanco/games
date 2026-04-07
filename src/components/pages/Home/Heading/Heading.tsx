import { motion, type Variants } from "motion/react"
import styles from "./Heading.module.scss"
import { useTranslations } from "next-intl";

const WORD_COLORS = ["#F8C94D", "#22B1F6", "#9959F8","#22B1F6","#F8C94D", "#9959F8"];
const SHADOW_COLOR = "#292929";

const coloredHeadingVariants: Variants = {
    hidden: {},
    visible: {
        transition: {
            delayChildren: 0.1,
            staggerChildren: 0.12,
        },
    },
};

const blackHeadingVariants: Variants = {
    hidden: {},
    visible: {
        transition: {
            delayChildren: 0.32,
            staggerChildren: 0.12,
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
            duration: 0.35,
            ease: "easeOut" as const,
        },
    },
};

const Heading = () => {
    const t = useTranslations('Home');
    const headingText = t('heading').trim();
    const headingWords = headingText.split(/\s+/);

    return (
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
    )
}

export default Heading
