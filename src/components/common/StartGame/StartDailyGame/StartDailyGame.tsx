import { GameConfig, GameType } from "@/store/atoms/common";
import { Difficulty } from "@/server/logic/types";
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
    difficulty: Difficulty;
    alreadyPlayedToday: boolean;
    dailyStatusLoaded: boolean;
};

const StartDailyGame = (props: Props) => {
    const { label: title } = useDailyGameLabel({ gameType: props.gameType });
    console.log("props", props);
    return (
        <div className={styles.container}>
            <StartGameLayout
                onStart={props.onStart}
                onCancel={props.onCancel}
                gameType={props.gameType}
                isLoading={props.isLoading}
                gameConfig={props.gameConfig}
                title={title}
                onConfigChange={props.onConfigChange}
                alreadyPlayedToday={props.alreadyPlayedToday}
                dailyStatusLoaded={props.dailyStatusLoaded}
                dailyGame={true}
            />
        </div>
    )

}

export default StartDailyGame
