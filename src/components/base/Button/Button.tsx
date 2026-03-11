import { Button as BaseButton } from '@base-ui/react/button';
import styles from './Button.module.scss';
import classNames from 'classnames';
import { GameType } from '@/store/atoms/common';

type Props = {
    label?: string,
    disabled?: boolean,
    icon?: React.ReactNode,
    variant: "primary" | "secondary" | GameType.CROSSWORD | GameType.TRIVIA | GameType.MINI_CROSSWORD,
    iconPosition?: "left" | "right",
    fullWidth?: boolean,
} & (
        {
            type: 'button'
            onClick: () => void,
        } | {
            type: 'submit'
            onClick?: never
        }
    )

const Button = (props: Props) => {

    const buttonClassName = classNames(styles.button, {
        [styles.primary]: props.variant === "primary",
        [styles.secondary]: props.variant === "secondary",
        [styles.crossword]: props.variant === GameType.CROSSWORD,
        [styles.trivia]: props.variant === GameType.TRIVIA,
        [styles.mini_crossword]: props.variant === GameType.MINI_CROSSWORD,
        [styles.only_icon]: props.icon && !props.label,
        [styles.full_width]: props.fullWidth,
    });

    const iconPosition = props.iconPosition || "right";

    return (
        <BaseButton
            type={props.type}
            className={buttonClassName}
            onClick={props.onClick}
            disabled={props.disabled}
        >
            {props.icon && iconPosition === "left" && props.icon}
            {props.label}
            {props.icon && iconPosition === "right" && props.icon}
        </BaseButton>
    )
}

export default Button;