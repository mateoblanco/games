import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { TOPICS } from "@/components/pages/Topics";
import { getTopicPagePath } from "@/lib/topicPagePath";
import { TopicCategory } from "@/server/logic/types";
import { GameType } from "@/store/atoms/common";

import styles from "./TopicIndexPage.module.scss";

type Props = {
  locale: string;
  gameType: GameType.CROSSWORD | GameType.TRIVIA;
};

const categoryOrder: TopicCategory[] = [
  TopicCategory.MOVIES_TV,
  TopicCategory.POP_CULTURE,
  TopicCategory.MUSIC,
  TopicCategory.ARTS_AND_DESIGN,
  TopicCategory.HISTORY,
  TopicCategory.PHILOSOPHY,
  TopicCategory.PSYCHOLOGY_AND_SOCIETY,
  TopicCategory.SCIENCE,
  TopicCategory.SPACE,
  TopicCategory.TECHNOLOGY_AND_ENGINEERING,
  TopicCategory.NATURE_AND_ANIMALS,
  TopicCategory.GEOGRAPHY,
  TopicCategory.SPORTS,
  TopicCategory.FOOD_AND_DRINK,
];

const getTopicLabel = (locale: string, topic: (typeof TOPICS)[number]) =>
  locale === "es" ? topic.es : topic.en;

export default async function TopicIndexPage({ locale, gameType }: Props) {
  const t = await getTranslations("Seo");
  const isCrossword = gameType === GameType.CROSSWORD;
  const title = isCrossword ? t("crossword_topics_title") : t("trivia_topics_title");
  const intro = isCrossword ? t("crossword_topics_intro") : t("trivia_topics_intro");

  const topicsByCategory = categoryOrder
    .map((category) => ({
      category,
      topics: TOPICS.filter((topic) => topic.category === category),
    }))
    .filter((group) => group.topics.length > 0);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.intro}>{intro}</p>

      {topicsByCategory.map(({ category, topics }) => (
        <section key={category} className={styles.section}>
          <h2 className={styles.section_title}>{category}</h2>
          <ul className={styles.topic_list}>
            {topics.map((topic) => {
              const label = getTopicLabel(locale, topic);

              return (
                <li key={`${category}-${label}`}>
                  <Link
                    href={`/${locale}${getTopicPagePath(gameType, label)}`}
                    className={styles.topic_link}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
