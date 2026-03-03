import { GameType } from "@/store/atoms/common"
import CardBase from "../CardBase/CardBase"
import { useLocale, useTranslations } from "next-intl";
import TriviaIcon from "./TriviaIcon/TriviaIcon";

const TriviaCard = () => {
    const locale = useLocale();
    const t = useTranslations('Games');

    return (
        <CardBase
            gameType={GameType.TRIVIA}
            href={`/${locale}/trivia`}
            label={t('Common.game_name_trivia')}
            description={t('Common.game_name_trivia_description')}
        >
            <TriviaIcon />
        </CardBase>
    )
}

export default TriviaCard