import { unstable_cache } from "next/cache";
import { TopicsLogic } from "../api/_server/logic/topics/topicLogic";

type InitialTopics = {
  loaded: boolean;
  dailyTopic: string | null;
  exploreTopics: string[] | null;
};

const TOPICS_REVALIDATE_SECONDS = 43200;

export const getInitialTopics = async (locale: string): Promise<InitialTopics> => {
  const getCachedTopics = unstable_cache(
    async (loc: string) => TopicsLogic.getTopics(loc),
    ["topics"],
    { revalidate: TOPICS_REVALIDATE_SECONDS }
  );

  try {
    const data = await getCachedTopics(locale);
    const dailyTopic = data.dailyTopic?.topic ?? null;
    const exploreTopicsRaw =
      data.exploreTopics
        ?.map((t) => t.topic)
        .filter((topic): topic is string => typeof topic === "string" && topic.length > 0) ?? [];

    const loaded = Boolean(dailyTopic) && exploreTopicsRaw.length > 0;

    if (!loaded) {
      return { loaded: false, dailyTopic: null, exploreTopics: null };
    }

    return { loaded: true, dailyTopic, exploreTopics: exploreTopicsRaw };
  } catch (error) {
    console.error("Failed to get topics:", error);
    return { loaded: false, dailyTopic: null, exploreTopics: null };
  }
};
