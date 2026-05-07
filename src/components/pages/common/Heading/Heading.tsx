import { motion } from "motion/react"
import styles from "./Heading.module.scss"
import classNames from "classnames";

const WORD_COLORS = ["#F8C94D", "#22B1F6", "#9959F8", "#22B1F6", "#F8C94D", "#9959F8"];
const SHADOW_COLOR = "#292929";
const COLORED_LAYER_DELAY = 0.1;
const BLACK_LAYER_DELAY = 0.32;
const getLetterColor = (index: number) => WORD_COLORS[index % WORD_COLORS.length];

type AnimationType = "letter" | "word";

type Props = {
    heading: string;
    subtitle: string;
    size:"large" | "medium";
    animationType?: AnimationType;
}

type AnimatedWord = {
    color: string;
    letters: Array<{
        character: string;
        animationIndex: number;
    }>;
    word: string;
    wordIndex: number;
};

const Heading = (props:Props) => {
    const headingText = props.heading.trim();
    const headingWords = headingText ? headingText.split(/\s+/) : [];
    const animationType = props.animationType ?? "word";
    const itemStagger = animationType === "letter" ? 0.04 : 0.12;
    const itemAnimationDuration = animationType === "letter" ? 0.18 : 0.35;

    const getItemTransition = (baseDelay: number, index: number) => ({
        delay: baseDelay + index * itemStagger,
        duration: itemAnimationDuration,
        ease: "easeOut" as const,
    });

    const { animatedWords, letterCount } = headingWords.reduce<{
        animatedWords: AnimatedWord[];
        letterCount: number;
    }>((accumulator, word, wordIndex) => {
        const letters = Array.from(word).map((character, letterIndex) => ({
            character,
            animationIndex: accumulator.letterCount + letterIndex,
        }));

        return {
            animatedWords: [
                ...accumulator.animatedWords,
                {
                    color: WORD_COLORS[wordIndex % WORD_COLORS.length],
                    letters,
                    word,
                    wordIndex,
                },
            ],
            letterCount: accumulator.letterCount + letters.length,
        };
    }, {
        animatedWords: [],
        letterCount: 0,
    });

    const animatedItemCount = animationType === "letter" ? letterCount : animatedWords.length;
    const lastItemOffset = Math.max(animatedItemCount - 1, 0) * itemStagger;
    const titleAnimationDuration = Math.max(
        COLORED_LAYER_DELAY + lastItemOffset + itemAnimationDuration,
        BLACK_LAYER_DELAY + lastItemOffset + itemAnimationDuration,
    );

    const headingClassName = classNames(styles.heading, {
        [styles.medium]: props.size === "medium",
        [styles.large]: props.size === "large",
    });

    const subtitleClassName = classNames(styles.subtitle, {
        [styles.medium]: props.size === "medium",
        [styles.large]: props.size === "large",
    });

    const renderAnimatedLayer = (
        layerColor: (wordColor: string, letterIndex?: number) => string,
        baseDelay: number,
    ) => (
        <span aria-hidden="true" className={styles.layer}>
            {animatedWords.map(({ color, letters, word, wordIndex }) => {
                const currentColor = layerColor(color);

                if (animationType === "letter") {
                    return (
                        <span
                            key={`${currentColor}-${word}-${wordIndex}`}
                            className={styles.word}
                        >
                            {letters.map(({ character, animationIndex }) => (
                                <motion.span
                                    key={`${currentColor}-${wordIndex}-${animationIndex}`}
                                    className={styles.character}
                                    style={{ color: layerColor(color, animationIndex) }}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={getItemTransition(baseDelay, animationIndex)}
                                >
                                    {character}
                                </motion.span>
                            ))}
                        </span>
                    );
                }

                return (
                    <motion.span
                        key={`${currentColor}-${word}-${wordIndex}`}
                        className={styles.word}
                        style={{ color: currentColor }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={getItemTransition(baseDelay, wordIndex)}
                    >
                        {word}
                    </motion.span>
                );
            })}
        </span>
    );

    return (
        <div className={styles.container}>
            <h1 className={headingClassName}>
                <span className={styles.srOnly}>{headingText}</span>
                {renderAnimatedLayer((wordColor, letterIndex) => (
                    typeof letterIndex === "number" ? getLetterColor(letterIndex) : wordColor
                ), COLORED_LAYER_DELAY)}
                {renderAnimatedLayer(() => SHADOW_COLOR, BLACK_LAYER_DELAY)}
            </h1>
            <motion.p
                className={subtitleClassName}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                    delay: titleAnimationDuration,
                    duration: 0.3,
                    ease: "easeOut",
                }}
            >
                {props.subtitle}
            </motion.p>
        </div>
    )
}

export default Heading
