import { GameType } from "@/store/atoms/common"
import CardBase from "../CardBase/CardBase"
import { useLocale, useTranslations } from "next-intl";
import MiniCrosswordIcon from "./MiniCrosswordIcon/MiniCrosswordIcon";

type Props = {
    cardIndex: number;
}
const MiniCrosswordCard = (props: Props) => {
    const locale = useLocale();
    const t = useTranslations('Games');

    return (
        <CardBase
            gameType={GameType.MINI_CROSSWORD}
            href={`/${locale}/mini-crossword`}
            label={t('Common.game_name_mini_crossword')}
            description={t('Common.game_name_mini_crossword_description')}
            cardIndex={props.cardIndex}
            averageTime={3}
        >
            <MiniCrosswordIcon />
        </CardBase>
    )
}

export default MiniCrosswordCard