import { GameType } from "@/store/atoms/common"
import CardBase from "../CardBase/CardBase"
import { useLocale, useTranslations } from "next-intl";
import TriviaIcon from "./TriviaIcon/TriviaIcon";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useAtomValue } from "jotai";


type Props = {
    cardIndex: number;
}
const TriviaCard = (props: Props) => {
    const locale = useLocale();
    const t = useTranslations('Games');
    const { gameActive } = useAtomValue(uiAtom);
    const isHovered = gameActive === GameType.TRIVIA;

    return (
        <CardBase
            gameType={GameType.TRIVIA}
            href={`/${locale}/trivia`}
            label={t('Common.game_name_trivia')}
            description={t('Common.game_name_trivia_description')}
            cardIndex={props.cardIndex}
            averageTime={5}
        >
            <TriviaIcon isHovered={isHovered} />
        </CardBase>
    )
}

export default TriviaCard