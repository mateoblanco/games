import * as Sentry from "@sentry/nextjs";
import { unstable_cache } from "next/cache";
import { TopicsLogic } from "@/server/logic/topics/topicLogic";

type InitialTopics = {
  loaded: boolean;
  exploreCrosswordTopics: string[] | null;
  exploreTriviaTopics: string[] | null;
};

const TOPICS_REVALIDATE_SECONDS = 28800;

export const getInitialTopics = async (locale: string): Promise<InitialTopics> => {
  const getCachedTopics = unstable_cache(
    async (loc: string) => TopicsLogic.getTopics(loc),
    ["topics"],
    { revalidate: TOPICS_REVALIDATE_SECONDS }
  );

  try {
    const data = await getCachedTopics(locale);
    const exploreCrosswordTopicsRaw =
      data.exploreCrosswordTopics
        ?.map((t) => t.topic)
        .filter((topic): topic is string => typeof topic === "string" && topic.length > 0) ?? [];

    const exploreTriviaTopicsRaw =
      data.exploreTriviaTopics
          ?.map((t) => t.topic)
          .filter((topic): topic is string => typeof topic === "string" && topic.length > 0) ?? [];
  

    const loadedCrosswordTopics = Boolean(exploreCrosswordTopicsRaw) && exploreCrosswordTopicsRaw.length > 0;
    const loadedTriviaTopics = Boolean(exploreTriviaTopicsRaw) && exploreTriviaTopicsRaw.length > 0;

    if (!loadedCrosswordTopics || !loadedTriviaTopics) {
      return { loaded: false, exploreCrosswordTopics: null, exploreTriviaTopics: null };
    }

    return { loaded: true, exploreCrosswordTopics: exploreCrosswordTopicsRaw, exploreTriviaTopics: exploreTriviaTopicsRaw };
  } catch (error) {
    Sentry.captureException(error);
    console.error("Failed to get topics:", error);
    return { loaded: false, exploreCrosswordTopics: null, exploreTriviaTopics: null };
  }
};
