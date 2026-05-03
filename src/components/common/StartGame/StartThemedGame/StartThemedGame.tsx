import { GameConfig, GameType } from "@/store/atoms/common";
import { Difficulty } from "@/server/logic/types";
import StartGameLayout from "../StartGameLayout/StartGameLayout";

type Props = {
    onStart: () => void;
    onCancel: () => void;
    gameType: GameType;
    isLoading: boolean;
    isStarting?: boolean;
    gameConfig: GameConfig;
    onConfigChange: (config: GameConfig) => void;
    difficulty: Difficulty;
    language: string;
    topic: string;
    starterGame?:boolean,
};

const StartThemedGame = (props: Props) => {
    return (
        <StartGameLayout
            onStart={props.onStart}
            onCancel={props.onCancel}
            gameType={props.gameType}
            isLoading={props.isLoading}
            isStarting={props.isStarting}
            gameConfig={props.gameConfig}
            difficulty={props.difficulty}
            language={props.language}
            title={props.topic}
            onConfigChange={props.onConfigChange}
            dailyGame={false}
            starterGame={props.starterGame}
        />
    )

}

export default StartThemedGame
