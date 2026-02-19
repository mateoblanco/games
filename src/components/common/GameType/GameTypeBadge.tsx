import styles from './GameTypeBadge.module.scss';
import { useAtomValue } from 'jotai';
import { gameAtom, GameType } from "@/store/atoms/gameAtom";
import classNames from 'classnames';
import { Difficulty } from '@/app/api/_server/logic/types';
import { useTranslations } from 'next-intl';

const difficultyKeyMap = {
    [Difficulty.EASY]: 'difficulty_easy',
    [Difficulty.MEDIUM]: 'difficulty_medium',
    [Difficulty.HARD]: 'difficulty_hard',
} as const satisfies Record<Difficulty, string>;

const GameTypeBadge = () => {
    const gameData = useAtomValue(gameAtom);
    const t = useTranslations('Games.Common');

    const gameNameClasses = classNames(styles.game_name, {
        [styles.crossword]: gameData.activeGame === GameType.CROSSWORD,
        [styles.trivia]: gameData.activeGame === GameType.TRIVIA,
    });

    const difficultyClasses = classNames(styles.difficulty, {
        [styles.easy]: gameData.difficulty === Difficulty.EASY,
        [styles.medium]: gameData.difficulty === Difficulty.MEDIUM,
        [styles.hard]: gameData.difficulty === Difficulty.HARD,
    });

    const gameName = gameData.activeGame === GameType.CROSSWORD
        ? t('game_name_crossword')
        : t('game_name_trivia');

    return (
        <div className={styles.game_type_container}>
            <p className={gameNameClasses}>{gameName}</p>
            <p className={difficultyClasses}>{t(difficultyKeyMap[gameData.difficulty])}</p>
        </div>
    )
}

export default GameTypeBadge;