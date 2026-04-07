import { useAtomValue } from "jotai";
import { GameType } from "@/store/atoms/common";
import { crosswordDailyAtom } from "@/store/atoms/crosswordAtom";
import { miniCrosswordDailyAtom } from "@/store/atoms/miniCrosswordAtom";
import { triviaDailyAtom } from "@/store/atoms/triviaAtom";
import { toUtcDateKey } from "@/store/atoms/commonCrosswordTypes";
import { useLocale, useTranslations } from "next-intl";

const useDailyGameLabel = (params: { gameType: GameType; dateKey?: string | null }) => {
    const tPrompt = useTranslations('Prompt');
    const locale = useLocale();
    const dailyAtom =
        params.gameType === GameType.TRIVIA
            ? triviaDailyAtom
            : params.gameType === GameType.CROSSWORD
                ? crosswordDailyAtom
                : miniCrosswordDailyAtom;
    const dailyData = useAtomValue(dailyAtom);
    const resolvedDateKey = params.dateKey ?? dailyData.selectedDailyDate ?? toUtcDateKey(new Date());
    const [year, month, day] = resolvedDateKey.split('-').map(Number);
    const dateTime = new Date(year, (month ?? 1) - 1, day ?? 1, 12);
    
    const localDateLabels = {
        weekday: new Intl.DateTimeFormat(locale, {
            weekday: 'long',
        }).format(dateTime),
        day: new Intl.DateTimeFormat(locale, {
            day: 'numeric',
        }).format(dateTime),
        month: new Intl.DateTimeFormat(locale, {
            month: 'long',
        }).format(dateTime),
        year: new Intl.DateTimeFormat(locale, {
            year: 'numeric',
        }).format(dateTime),
    }

    const getLabel = () => {
        switch (params.gameType) {
            case GameType.CROSSWORD:
                return tPrompt("daily_crossword");
            case GameType.TRIVIA:
                return tPrompt("daily_trivia");
            case GameType.MINI_CROSSWORD:
                return tPrompt("daily_mini_crossword");
            default:
                return "Daily Game";
        }
    }


    return {
        label: getLabel(),
        date: `${localDateLabels.weekday} ${localDateLabels.day} ${localDateLabels.month} ${localDateLabels.year}`,
        miniDate: `${localDateLabels.month} ${localDateLabels.day}`,
    }
}

export default useDailyGameLabel;
