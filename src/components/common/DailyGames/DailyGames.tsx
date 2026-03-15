import styles from './DailyGames.module.scss';
import { useFormatter } from 'next-intl';

type Props = {
    heading: string;
    dailyGames: Array<{
        dateKey: string;
        played: boolean;
    }>;
    onSelectDate: (dateKey: string) => void;
}

const DailyGames = (props: Props) => {
    const format = useFormatter();

    return (
        <div className={styles.container}>
            <div className={styles.heading_container}>
                <h1 className={styles.heading}>{props.heading}</h1>
            </div>
            <div className={styles.cards_container}>
                {props.dailyGames.map((dailyGame) => {
                    const date = new Date(`${dailyGame.dateKey}T00:00:00.000Z`);

                    return (
                        <button
                            key={dailyGame.dateKey}
                            className={styles.daily_game_card}
                            disabled={dailyGame.played}
                            onClick={() => props.onSelectDate(dailyGame.dateKey)}
                            type="button"
                        >
                            <p>{format.dateTime(date, { weekday: "long", day: "numeric", timeZone: "UTC" })}</p>
                            <p>{format.dateTime(date, { month: "long", year: "numeric", timeZone: "UTC" })}</p>
                        </button>
                    );
                })}
            </div>
        </div>
    )
}

export default DailyGames;