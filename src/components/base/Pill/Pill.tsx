import { Button as BaseButton } from '@base-ui/react/button';
import styles from './Pill.module.scss';
import classNames from 'classnames';

type Props = {
    label: string,
    onClick: () => void,
    variant?: 'crossword' | 'trivia',
    icon?: React.ReactNode,
}

const Pill = (props: Props) => {

    const pillStyles = classNames(styles.pill, {
        [styles.crossword]: props.variant === 'crossword',
        [styles.trivia]: props.variant === 'trivia',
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