import { TOPICS } from "@/components/pages/Topics";
import { getTopicPagePath } from "@/lib/topicPagePath";
import { TopicCategory } from "@/server/logic/types";
import { GameType } from "@/store/atoms/common";

export type TopicLandingCopyVariant =
  | "play"
  | "free"
  | "test"
  | "themed"
  | "default";

type RelatedTopicLink = {
  href: string;
  label: string;
};

const PLAY_CATEGORIES = new Set<TopicCategory>([
  TopicCategory.MOVIES_TV,
  TopicCategory.POP_CULTURE,
]);

const FREE_CATEGORIES = new Set<TopicCategory>([
  TopicCategory.MUSIC,
  TopicCategory.SPORTS,
]);

const TEST_CATEGORIES = new Set<TopicCategory>([
  TopicCategory.HISTORY,
  TopicCategory.PHILOSOPHY,
  TopicCategory.PSYCHOLOGY_AND_SOCIETY,
  TopicCategory.SCIENCE,
  TopicCategory.SPACE,
  TopicCategory.TECHNOLOGY_AND_ENGINEERING,
]);

const THEMED_CATEGORIES = new Set<TopicCategory>([
  TopicCategory.ARTS_AND_DESIGN,
  TopicCategory.GEOGRAPHY,
  TopicCategory.NATURE_AND_ANIMALS,
  TopicCategory.FOOD_AND_DRINK,
]);

export const getTopicLandingCategory = (topic: string): TopicCategory | null =>
  TOPICS.find((item) => item.en === topic || item.es === topic)?.category ?? null;

const TOPICS_TO_SHOW = 6;

const normalizeTopicLabel = (value: string): string =>
  value.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");

const getTopicLabelForLocale = (locale: string, topic: (typeof TOPICS)[number]): string =>
  locale === "es" ? topic.es : topic.en;

const getTopicEntry = (topic: string) =>
  TOPICS.find((item) => item.en === topic || item.es === topic);

export const getRelatedTopicLinks = ({
  gameType,
  locale,
  topic,
}: {
  gameType: GameType.CROSSWORD | GameType.TRIVIA;
  locale: string;
  topic: string;
}): {
  hasCategory: boolean;
  topics: RelatedTopicLink[];
} => {
  const currentTopic = getTopicEntry(topic);
  const currentCategory = currentTopic?.category ?? null;
  const currentTopicLabel = normalizeTopicLabel(topic);
  const relatedTopics: RelatedTopicLink[] = [];
  const seenLabels = new Set<string>();

  const maybeAddTopic = (candidate: (typeof TOPICS)[number]) => {
    const candidateLabel = getTopicLabelForLocale(locale, candidate);
    const normalizedCandidateLabel = normalizeTopicLabel(candidateLabel);

    if (
      candidate.en === topic
      || candidate.es === topic
      || normalizedCandidateLabel === currentTopicLabel
      || seenLabels.has(normalizedCandidateLabel)
    ) {
      return;
    }

    seenLabels.add(normalizedCandidateLabel);
    relatedTopics.push({
      label: candidateLabel,
      href: getTopicPagePath(gameType, candidateLabel),
    });
  };

  const primaryPool = currentCategory
    ? TOPICS.filter((candidate) => candidate.category === currentCategory)
    : TOPICS;

  for (const candidate of primaryPool) {
    maybeAddTopic(candidate);

    if (relatedTopics.length >= TOPICS_TO_SHOW) {
      break;
    }
  }

  if (relatedTopics.length < TOPICS_TO_SHOW) {
    for (const candidate of TOPICS) {
      maybeAddTopic(candidate);

      if (relatedTopics.length >= TOPICS_TO_SHOW) {
        break;
      }
    }
  }

  return {
    hasCategory: currentCategory !== null,
    topics: relatedTopics,
  };
};

export const getTopicLandingCopyVariant = (
  category: TopicCategory | null,
): TopicLandingCopyVariant => {
  if (!category) {
    return "default";
  }

  if (PLAY_CATEGORIES.has(category)) {
    return "play";
  }

  if (FREE_CATEGORIES.has(category)) {
    return "free";
  }

  if (TEST_CATEGORIES.has(category)) {
    return "test";
  }

  if (THEMED_CATEGORIES.has(category)) {
    return "themed";
  }

  return "default";
};
