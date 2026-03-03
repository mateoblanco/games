import { GameType } from "@/store/atoms/common";
import { useFormatter, useTranslations } from "next-intl";

const useDailyGameLabel = (params: { gameType: GameType }) => {
    const tPrompt = useTranslations('Prompt');
    const format = useFormatter();
    const dateTime = new Date();

    const dailyGameLabel = params.gameType === GameType.CROSSWORD
    ? tPrompt("daily_crossword")
    : tPrompt("daily_trivia");

    return {
        label:
            `${dailyGameLabel} - ${format.dateTime(dateTime, { year: 'numeric', month: 'short', day: 'numeric' })}`,
    }
}

export default useDailyGameLabel;