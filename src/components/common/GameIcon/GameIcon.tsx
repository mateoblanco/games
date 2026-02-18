import CrosswordIcon from '@/assets/icons/crossword.svg';
import TriviaIcon from '@/assets/icons/trivia.svg';
import { GameType } from '@/store/atoms/gameAtom';
import styles from './GameIcon.module.scss';
import classNames from 'classnames';

type Props = {
    gameType: GameType;
    size: number,
    withBackground?: boolean,
}

const GameIcon = (props: Props) => {

    const iconClassName = classNames(styles.icon, {
        [styles.with_background]: props.withBackground,
    });

    const renderIcon = () => {
        switch (props.gameType) {
            case GameType.CROSSWORD:
                return <div className={iconClassName}><CrosswordIcon width={props.size} height={props.size} /></div>;
            case GameType.TRIVIA:
                return <div className={iconClassName}><TriviaIcon width={props.size} height={props.size} /></div>;
        }
    }
    return renderIcon()
}

export default GameIcon;