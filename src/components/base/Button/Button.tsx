import { Button as BaseButton } from '@base-ui/react/button';
import styles from './Button.module.scss';
import classNames from 'classnames';
import { GameType } from '@/store/atoms/common';
import Spinner from '../Spinner/Spinner';

type Props = {
    label?: string,
    disabled?: boolean,
    icon?: React.ReactNode,
    variant: "primary" | "secondary" | "ghost" | GameType.CROSSWORD | GameType.TRIVIA | GameType.MINI_CROSSWORD,
    iconPosition?: "left" | "right",
    fullWidth?: boolean,
    isLoading?: boolean,
    ariaLabel?: string,
    big?: boolean,
} & (
        {
            type: 'button'
            onClick?: () => void,
        } | {
            type: 'submit'
            onClick?: never
        }
    )

const Button = (props: Props) => {

    const buttonClassName = classNames(styles.button, {
        [styles.primary]: props.variant === "primary",
        [styles.secondary]: props.variant === "secondary",
        [styles.ghost]: props.variant === "ghost",
        [styles.crossword]: props.variant === GameType.CROSSWORD,
        [styles.trivia]: props.variant === GameType.TRIVIA,
        [styles.mini_crossword]: props.variant === GameType.MINI_CROSSWORD,
        [styles.only_icon]: props.icon && !props.label,
        [styles.full_width]: props.fullWidth,
        [styles.big]: props.big,
    });

    const iconPosition = props.iconPosition || "right";

    const renderContent = ()=>{
        if(props.isLoading){
            return <Spinner variant={props.variant} size="small"/>
        }else{
            return <>
                {props.icon && iconPosition === "left" && props.icon}
                {props.label}
                {props.icon && iconPosition === "right" && props.icon}
            </>
        }
    }

    return (
        <BaseButton
            type={props.type}
            className={buttonClassName}
            onClick={props.onClick}
            disabled={props.disabled || props.isLoading}
            {...props.label ? { 'aria-label': props.label } : props.ariaLabel ? { 'aria-label': props.ariaLabel } : {}}
        >
            {renderContent()}
        </BaseButton>
    )
}

export default Button;
