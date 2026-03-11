import { GameType } from "@/store/atoms/common";
import { useFormatter, useTranslations } from "next-intl";

const useDailyGameLabel = (params: { gameType: GameType }) => {
    const tPrompt = useTranslations('Prompt');
    const format = useFormatter();
    const dateTime = new Date();

    const getLabel = () => {
        switch (params.gameType) {
            case GameType.CROSSWORD:
                return tPrompt("daily_crossword");
                break;
            case GameType.TRIVIA:
                return tPrompt("daily_trivia");
                break;
            case GameType.MINI_CROSSWORD:
                return tPrompt("daily_mini_crossword");
                break;
            default:
                return "Daily Game";
        }
    }


    return {
        label:
            `${getLabel()} - ${format.dateTime(dateTime, { year: 'numeric', month: 'short', day: 'numeric' })}`,
    }
}

export default useDailyGameLabel;