import styles from './GameTypeBadge.module.scss';
import { useAtomValue } from 'jotai';
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import classNames from 'classnames';
import { Difficulty } from '@/app/api/_server/logic/types';

const GameTypeBadge = () => {
    const gameData = useAtomValue(gameAtom);


    const gameNameClasses = classNames(styles.game_name, {
        [styles.crossword]: gameData.activeGame === GameType.CROSSWORD,
        [styles.trivia]: gameData.activeGame === GameType.TRIVIA,
    });

    const difficultyClasses = classNames(styles.difficulty, {
        [styles.easy]: gameData.difficulty === Difficulty.EASY,
        [styles.medium]: gameData.difficulty === Difficulty.MEDIUM,
        [styles.hard]: gameData.difficulty === Difficulty.HARD,
    });

    return (
        <div className={styles.game_type_container}>
            <p className={gameNameClasses}>{gameData.activeGame === GameType.CROSSWORD ? 'Crossword' : 'Trivia'}</p>
            <p className={difficultyClasses}>{gameData.difficulty}</p>
        </div>
    )
}

export default GameTypeBadge;