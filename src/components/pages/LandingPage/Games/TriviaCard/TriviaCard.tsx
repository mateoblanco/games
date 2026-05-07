import Button from "@/components/base/Button/Button";
import TopicCategoryBadge from "@/components/common/TopicCategoryBadge/TopicCategoryBadge";
import { TopicCategory } from "@/server/logic/types";
import { GameType } from "@/store/atoms/common";
import styles from "./TriviaCard.module.scss";
import {  useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { trackEvent } from "@/utils/mixpanel/mixpanel";

const triviaCategories = Object.values(TopicCategory);
const triviaCategoryRows = [
    triviaCategories.filter((_, index) => index % 2 === 0),
    triviaCategories.filter((_, index) => index % 2 !== 0),
];

const TriviaCard = () => {
    const t = useTranslations("LandingPage.Games.Trivia");

    const router = useRouter();

    const handlePlay = () => {
        trackEvent({
            eventName: "ClickLandingTriviaPlay",
        });
        router.push(`/trivia`);
    }

    return (
        <div className={styles.trivia_card}>
            <h2 className={styles.card_title}>{t("title")}</h2>
            <p className={styles.card_description}>{t("description")}</p>
            <div className={styles.category_marquee} aria-hidden="true">
                {triviaCategoryRows.map((categories, rowIndex) => (
                    <div
                        key={rowIndex}
                        className={rowIndex === 0 ? styles.category_marquee_row_left : styles.category_marquee_row_right}
                    >
                        {[...categories, ...categories].map((category, categoryIndex) => (
                            <TopicCategoryBadge key={`${category}-${categoryIndex}`} category={category} size="medium" />
                        ))}
                    </div>
                ))}
            </div>
            <div className={styles.card_actions}>
                <Button variant={GameType.TRIVIA} label={t("play_label")} type="button" onClick={handlePlay} big />
            </div>
        </div>
    )
}

export default TriviaCard;
