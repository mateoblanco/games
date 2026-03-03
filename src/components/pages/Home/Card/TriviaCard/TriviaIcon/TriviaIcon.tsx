import classNames from 'classnames';
import styles from './TriviaIcon.module.scss';
import QuestionMarkIcon from '@/assets/icons/question_mark.svg';

const CrosswordIcon = () => {
    return (
        <div className={styles.container}>
            <div className={styles.question_card}>
                <QuestionMarkIcon width={15} />
            </div>
            <div className={classNames(styles.question_card, styles.active)}>
                <QuestionMarkIcon width={15} />
            </div>
            <div className={styles.question_card}>
                <QuestionMarkIcon width={15} />
            </div>
        </div>
    )
}

export default CrosswordIcon