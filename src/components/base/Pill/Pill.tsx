import { Button as BaseButton } from '@base-ui/react/button';
import styles from './Pill.module.scss';
import classNames from 'classnames';
import { GameType } from '@/store/atoms/common';

type Props = {
    label: string,
    onClick: () => void,
    variant?: GameType,
    highlight?: boolean,
    icon?: React.ReactNode,
}

const Pill = (props: Props) => {

    const pillStyles = classNames(styles.pill, {
        [styles.crossword]: props.variant === GameType.CROSSWORD,
        [styles.trivia]: props.variant === GameType.TRIVIA,
        [styles.highlight]: props.highlight,
    });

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