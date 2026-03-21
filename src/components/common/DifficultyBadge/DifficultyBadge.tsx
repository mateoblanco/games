import styles from './DifficultyBadge.module.scss';
import classNames from 'classnames';
import { Difficulty } from '@/server/logic/types';
import { useTranslations } from 'next-intl';

const difficultyKeyMap = {
    [Difficulty.EASY]: 'difficulty_easy',
    [Difficulty.MEDIUM]: 'difficulty_medium',
    [Difficulty.HARD]: 'difficulty_hard',
} as const satisfies Record<Difficulty, string>;

type Props= {
    difficulty: Difficulty;
}

const GameTypeBadge = (props: Props) => {
    const t = useTranslations('Games.Common');

    const difficultyClasses = classNames(styles.difficulty, {
        [styles.easy]: props.difficulty === Difficulty.EASY,
        [styles.medium]: props.difficulty === Difficulty.MEDIUM,
        [styles.hard]: props.difficulty === Difficulty.HARD,
    });

    return (
            <p className={difficultyClasses}>{t(difficultyKeyMap[props.difficulty as keyof typeof difficultyKeyMap])}</p>
    )
}

export default GameTypeBadge;