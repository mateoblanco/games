import { GameType } from "@/store/atoms/common"
import CardBase from "../CardBase/CardBase"
import { useLocale, useTranslations } from "next-intl";
import TriviaIcon from "./TriviaIcon/TriviaIcon";


type Props = {
    cardIndex: number;
}
const TriviaCard = (props: Props) => {
    const locale = useLocale();
    const t = useTranslations('Games');

    return (
        <CardBase
            gameType={GameType.TRIVIA}
            href={`/${locale}/trivia`}
            label={t('Common.game_name_trivia')}
            description={t('Common.game_name_trivia_description')}
            cardIndex={props.cardIndex}
            averageTime={5}
        >
            <TriviaIcon />
        </CardBase>
    )
}

export default TriviaCard