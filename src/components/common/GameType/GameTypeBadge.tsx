import styles from './GameTypeBadge.module.scss';
import { GameType } from "@/store/atoms/common";
import classNames from 'classnames';
import { Difficulty } from '@/server/logic/types';
import { useTranslations } from 'next-intl';

const difficultyKeyMap = {
    [Difficulty.EASY]: 'difficulty_easy',
    [Difficulty.MEDIUM]: 'difficulty_medium',
    [Difficulty.HARD]: 'difficulty_hard',
} as const satisfies Record<Difficulty, string>;

type Props= {
    gameType: GameType;
    difficulty?: Difficulty;
}

const GameTypeBadge = (props: Props) => {
    const t = useTranslations('Games.Common');

    const gameNameClasses = classNames(styles.game_name, {
        [styles.crossword]: props.gameType === GameType.CROSSWORD,
        [styles.trivia]: props.gameType === GameType.TRIVIA,
        [styles.mini_crossword]: props.gameType === GameType.MINI_CROSSWORD,
        [styles.without_difficulty]: !props.difficulty,
    });

    const difficultyClasses = classNames(styles.difficulty, {
        [styles.easy]: props.difficulty === Difficulty.EASY,
        [styles.medium]: props.difficulty === Difficulty.MEDIUM,
        [styles.hard]: props.difficulty === Difficulty.HARD,
    });

    const gameName = props.gameType === GameType.CROSSWORD
        ? t('game_name_crossword')
        : props.gameType === GameType.TRIVIA
            ? t('game_name_trivia')
            : t('game_name_mini_crossword');

    return (
        <div className={styles.game_type_container}>
            <p className={gameNameClasses}>{gameName}</p>
            {props.difficulty && <p className={difficultyClasses}>{t(difficultyKeyMap[props.difficulty as keyof typeof difficultyKeyMap])}</p>}
        </div>
    )
}

export default GameTypeBadge;