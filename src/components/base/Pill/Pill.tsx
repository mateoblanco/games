import { Button as BaseButton } from '@base-ui/react/button';
import { Link } from '@/i18n/navigation';
import styles from './Pill.module.scss';
import classNames from 'classnames';
import { GameType } from '@/store/atoms/common';

type BaseProps = {
    label: string,
    variant?: GameType,
    highlight?: boolean,
    icon?: React.ReactNode,
    small?: boolean,
}

type ButtonProps = BaseProps & {
    onClick: () => void,
    href?: never,
}

type LinkProps = BaseProps & {
    href: string,
    onClick?: () => void,
}

type Props = ButtonProps | LinkProps;

const isLinkPill = (props: Props): props is LinkProps => typeof props.href === 'string';

const Pill = (props: Props) => {

    const pillStyles = classNames(styles.pill, {
        [styles.crossword]: props.variant === GameType.CROSSWORD,
        [styles.trivia]: props.variant === GameType.TRIVIA,
        [styles.highlight]: props.highlight,
        [styles.small]: props.small,
    });

    if (isLinkPill(props)) {
        return (
            <Link
                href={props.href}
                className={pillStyles}
                onClick={props.onClick}
            >
                {props.icon && props.icon}
                {props.label}
            </Link>
        )
    }

    return (
        <BaseButton
            type="button"
            className={pillStyles}
            onClick={props.onClick}
        >
            {props.icon && props.icon}
            {props.label}
        </BaseButton>
    )
}

export default Pill;
