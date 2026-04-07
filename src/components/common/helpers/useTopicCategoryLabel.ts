import { TopicCategory } from "@/server/logic/types";
import { useTranslations } from "next-intl";

const useTopicCategoryLabel = () => {
  const t = useTranslations("Games.Common.TopicCategories");

  return (category: TopicCategory | null): string | null => {
    switch (category) {
      case TopicCategory.MOVIES_TV:
        return t("movies_tv");
      case TopicCategory.POP_CULTURE:
        return t("pop_culture");
      case TopicCategory.MUSIC:
        return t("music");
      case TopicCategory.ARTS_AND_DESIGN:
        return t("arts_and_design");
      case TopicCategory.HISTORY:
        return t("history");
      case TopicCategory.PHILOSOPHY:
        return t("philosophy");
      case TopicCategory.PSYCHOLOGY_AND_SOCIETY:
        return t("psychology_and_society");
      case TopicCategory.SCIENCE:
        return t("science");
      case TopicCategory.SPACE:
        return t("space");
      case TopicCategory.TECHNOLOGY_AND_ENGINEERING:
        return t("technology_and_engineering");
      case TopicCategory.NATURE_AND_ANIMALS:
        return t("nature_and_animals");
      case TopicCategory.GEOGRAPHY:
        return t("geography");
      case TopicCategory.SPORTS:
        return t("sports");
      case TopicCategory.FOOD_AND_DRINK:
        return t("food_and_drink");
      default:
        return null;
    }
  };
};

export default useTopicCategoryLabel;
