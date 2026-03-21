import { GameType } from "@/store/atoms/common";
import styles from "./Spinner.module.scss";
import classNames from "classnames";

type Props= {
    variant?: "primary" | "secondary" | "ghost" | GameType.CROSSWORD | GameType.TRIVIA | GameType.MINI_CROSSWORD,
    size?: "small" | "medium" | "large",

}
const Spinner = (props: Props) => {
    const spinnerStyles = classNames(styles.spinner, {
        [styles.primary]: props.variant === "primary",
        [styles.crossword]: props.variant === GameType.CROSSWORD,
        [styles.trivia]: props.variant === GameType.TRIVIA,
        [styles.mini_crossword]: props.variant === GameType.MINI_CROSSWORD,
        [styles.small]: props.size === "small",
        [styles.medium]: props.size === "medium",
        [styles.large]: props.size === "large",
    });
    return (
        <div className={spinnerStyles} />
    )
}

export default Spinner;