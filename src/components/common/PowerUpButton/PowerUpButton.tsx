import { Button as BaseButton } from '@base-ui/react/button';
import styles from './PowerUpButton.module.scss';
import classNames from 'classnames';
import { PowerUpType } from '@/store/atoms/common';
import LetterIcon from '@/assets/icons/letter_powerup.svg';
import WordIcon from '@/assets/icons/word_powerup.svg';
import BombIcon from '@/assets/icons/bomb_powerup.svg';
import RepeatIcon from '@/assets/icons/repeat_powerup.svg';
import SkipIcon from '@/assets/icons/skip_powerup.svg';


type Props = {
    disabled?: boolean,
    onClick?: () => void,
    type: PowerUpType
    usesLeft?: number,
    viewMode?: boolean,
}

const PowerUpButton = (props: Props) => {

    const buttonClassName = classNames(styles.button, {
        [styles.letter]: props.type === "letter",
        [styles.word]: props.type === "word",
        [styles.bomb]: props.type === "bomb",
        [styles.repeat]: props.type === "repeat",
        [styles.skip]: props.type === "skip",
        [styles.view_mode]: props.viewMode,
    });

    const getButtonIcon = () => {
        switch (props.type) {
            case "letter":
                return <LetterIcon width={12} height={12} />;
            case "word":
                return <WordIcon width={14} height={14} />;
            case "bomb":
                return <BombIcon width={16} height={15} style={{transform:"translate(10%,10%)"}}/>;
            case "repeat":
                return <RepeatIcon width={12} height={12} />;
            case "skip":
                return <SkipIcon width={12} height={12} />;
            default:
                return null;
        }
    }

    return (
        <BaseButton
            type="button"
            data-power-up
            className={buttonClassName}
            onClick={props.viewMode ? undefined : props.onClick}
            disabled={props.disabled || props.viewMode}
        >
            {getButtonIcon()}
            {props.usesLeft !== undefined && <span className={styles.uses_left}>{props.usesLeft}</span>}
        </BaseButton>
    )
}

export default PowerUpButton;