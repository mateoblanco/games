import DesignArtsIcon from "@/assets/icons/design_arts.svg";
import FoodIcon from "@/assets/icons/food.svg";
import GeographyIcon from "@/assets/icons/geography.svg";
import HistoryIcon from "@/assets/icons/history.svg";
import MoviesIcon from "@/assets/icons/movies.svg";
import MusicIcon from "@/assets/icons/music.svg";
import NatureIcon from "@/assets/icons/nature.svg";
import PhilosophyIcon from "@/assets/icons/philosophy.svg";
import PopCultureIcon from "@/assets/icons/pop_culture.svg";
import PsychologyIcon from "@/assets/icons/psychology.svg";
import ScienceIcon from "@/assets/icons/science.svg";
import SpaceIcon from "@/assets/icons/space.svg";
import SportsIcon from "@/assets/icons/sports.svg";
import TechnologyIcon from "@/assets/icons/technology.svg";
import useTopicCategoryLabel from "@/components/common/helpers/useTopicCategoryLabel";
import { TopicCategory } from "@/server/logic/types";
import classNames from "classnames";
import type { ComponentType, SVGProps } from "react";
import styles from "./TopicCategoryBadge.module.scss";

const topicCategoryIconMap = {
  [TopicCategory.MOVIES_TV]: MoviesIcon,
  [TopicCategory.POP_CULTURE]: PopCultureIcon,
  [TopicCategory.MUSIC]: MusicIcon,
  [TopicCategory.ARTS_AND_DESIGN]: DesignArtsIcon,
  [TopicCategory.HISTORY]: HistoryIcon,
  [TopicCategory.PHILOSOPHY]: PhilosophyIcon,
  [TopicCategory.PSYCHOLOGY_AND_SOCIETY]: PsychologyIcon,
  [TopicCategory.SCIENCE]: ScienceIcon,
  [TopicCategory.SPACE]: SpaceIcon,
  [TopicCategory.TECHNOLOGY_AND_ENGINEERING]: TechnologyIcon,
  [TopicCategory.NATURE_AND_ANIMALS]: NatureIcon,
  [TopicCategory.GEOGRAPHY]: GeographyIcon,
  [TopicCategory.SPORTS]: SportsIcon,
  [TopicCategory.FOOD_AND_DRINK]: FoodIcon,
} as const satisfies Record<TopicCategory, ComponentType<SVGProps<SVGSVGElement>>>;

const topicCategoryClassMap = {
  [TopicCategory.MOVIES_TV]: styles.movies,
  [TopicCategory.POP_CULTURE]: styles.pop_culture,
  [TopicCategory.MUSIC]: styles.music,
  [TopicCategory.ARTS_AND_DESIGN]: styles.arts_and_design,
  [TopicCategory.HISTORY]: styles.history,
  [TopicCategory.PHILOSOPHY]: styles.philosophy,
  [TopicCategory.PSYCHOLOGY_AND_SOCIETY]: styles.psychology,
  [TopicCategory.SCIENCE]: styles.science,
  [TopicCategory.SPACE]: styles.space,
  [TopicCategory.TECHNOLOGY_AND_ENGINEERING]: styles.technology,
  [TopicCategory.NATURE_AND_ANIMALS]: styles.nature,
  [TopicCategory.GEOGRAPHY]: styles.geography,
  [TopicCategory.SPORTS]: styles.sports,
  [TopicCategory.FOOD_AND_DRINK]: styles.food,
} as const satisfies Record<TopicCategory, string>;

type Props = {
  category: TopicCategory;
  size: "small" | "medium";
};

const TopicCategoryBadge = (props: Props) => {
  const getTopicCategoryLabel = useTopicCategoryLabel();
  const Icon = topicCategoryIconMap[props.category];
  const categoryLabel = getTopicCategoryLabel(props.category);

  if (!categoryLabel) {
    return null;
  }

  const badgeClasses = classNames(styles.category_badge, topicCategoryClassMap[props.category], {
    [styles.small]: props.size === "small" ,
    [styles.medium]: props.size === "medium",
  });

  return (
    <span className={badgeClasses}>
      <Icon width={props.size === "small" ? 16   : 18} height={props.size === "small" ? 16 : 18} />
      {categoryLabel}
    </span>
  );
};

export default TopicCategoryBadge;
