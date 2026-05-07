import { GameType } from "@/store/atoms/common"
import CardBase from "../CardBase/CardBase"
import { useLocale, useTranslations } from "next-intl";
import CrosswordIcon from "./CrosswordIcon/CrosswordIcon";
import { uiAtom } from "@/store/atoms/uiAtom";
import { useAtomValue } from "jotai";


type Props = {
    cardIndex: number;
}
const CrosswordCard = (props: Props) => {
    const locale = useLocale();
    const t = useTranslations('Games');
    const { gameActive } = useAtomValue(uiAtom);
    const isHovered = gameActive === GameType.CROSSWORD;    

    return (
        <CardBase
            gameType={GameType.CROSSWORD}
            href={`/${locale}/crossword`}
            label={t('Common.game_name_crossword')}
            description={t('Common.game_name_crossword_description')}
            cardIndex={props.cardIndex}
            averageTime={12}
        >
            <CrosswordIcon isHovered={isHovered} />
        </CardBase>
    )
}

export default CrosswordCard