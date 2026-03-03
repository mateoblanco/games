import { GameConfig, GameType } from "@/store/atoms/common";
import { Difficulty } from "@/app/api/_server/logic/types";
import StartGameLayout from "../StartGameLayout/StartGameLayout";
import useDailyGameLabel from "../../helpers/useDailyGameLabel";

type Props = {
    onStart: () => void;
    onCancel: () => void;
    gameType: GameType;
    isLoading: boolean;
    gameConfig: GameConfig;
    onConfigChange: (config: GameConfig) => void;
    difficulty: Difficulty;
};

const StartDailyGame = (props: Props) => {
    const { label: title } = useDailyGameLabel({ gameType: props.gameType });

    return (
        <StartGameLayout
            onStart={props.onStart}
            onCancel={props.onCancel}
            gameType={props.gameType}
            isLoading={props.isLoading}
            gameConfig={props.gameConfig}
            difficulty={props.difficulty}
            title={title}
            onConfigChange={props.onConfigChange}
        />
    )

}

export default StartDailyGame

