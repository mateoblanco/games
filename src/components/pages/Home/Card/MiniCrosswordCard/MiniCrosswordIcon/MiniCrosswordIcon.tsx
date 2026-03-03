import classNames from 'classnames';
import styles from './MiniCrosswordIcon.module.scss';

const MiniCrosswordIcon = () => {
    return (
        <div className={styles.container}>
            <span className={classNames(styles.cell, styles.active)}/>
            <span className={classNames(styles.cell, styles.active)}/>
            <span className={classNames(styles.cell, styles.blocked)}/>
            <span className={styles.cell}/>
            
        </div>
    )
}

export default MiniCrosswordIcon