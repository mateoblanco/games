import { GameConfig, GameType } from "@/store/atoms/common";
import StartGameLayout from "../StartGameLayout/StartGameLayout";
import useDailyGameLabel from "../../helpers/useDailyGameLabel";
import styles from "./StartDailyGame.module.scss";

type Props = {
    onStart: () => void;
    onCancel: () => void;
    gameType: GameType;
    isLoading: boolean;
    gameConfig: GameConfig;
    onConfigChange: (config: GameConfig) => void;
    language: string;
    dailyStatusLoaded: boolean;
};

const StartDailyGame = (props: Props) => {
    const { label: title, date: dateLabel } = useDailyGameLabel({ gameType: props.gameType });
    return (
        <div className={styles.container}>
            <StartGameLayout
                onStart={props.onStart}
                onCancel={props.onCancel}
                gameType={props.gameType}
                isLoading={props.isLoading}
                gameConfig={props.gameConfig}
                language={props.language}
                title={title}
                subtitle={dateLabel}
                onConfigChange={props.onConfigChange}
                dailyStatusLoaded={props.dailyStatusLoaded}
                dailyGame={true}
            />
        </div>
    )

}

export default StartDailyGame
