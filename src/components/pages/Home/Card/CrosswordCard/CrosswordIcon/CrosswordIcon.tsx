import classNames from 'classnames';
import styles from './CrosswordIcon.module.scss';

const CrosswordIcon = () => {
    return (
        <div className={styles.container}>
            <span className={styles.cell}/>
            <span className={styles.cell}/>
            <span className={classNames(styles.cell, styles.blocked)}/>
            <span className={classNames(styles.cell, styles.active)}/>
            <span className={classNames(styles.cell, styles.active)}/>
            <span className={classNames(styles.cell, styles.active)}/>
            <span className={classNames(styles.cell, styles.blocked)}/>
            <span className={styles.cell}/>
            <span className={styles.cell}/>
        </div>
    )
}

export default CrosswordIcon