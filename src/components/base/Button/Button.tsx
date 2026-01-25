import { Button as BaseButton } from '@base-ui/react/button';
import styles from './Button.module.scss';
import classNames from 'classnames';

type Props = {
    label?: string,
    disabled?: boolean,
    icon?: React.ReactNode,
    variant: "primary" | "secondary" | "crossword" | "trivia",
    iconPosition?: "left" | "right",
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
        [styles.crossword]: props.variant === "crossword",
        [styles.trivia]: props.variant === "trivia",
        [styles.only_icon]: props.icon && !props.label,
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