import type { Metadata } from "next";

import CrosswordTopicLanding from "@/components/pages/Games/TopicLanding/CrosswordTopicLanding";
import StructuredDataScript from "@/components/seo/StructuredDataScript";
import {
  buildPageMetadata,
  buildTopicPageMetadata,
  resolveTopicDisplayName,
} from "@/lib/seo/metadata";
import { buildTopicPageStructuredData } from "@/lib/seo/structuredData";
import { precheckTopicRouteSlug } from "@/server/logic/common/topicBrief/topicRoutePrecheck";
import { redirect } from "next/navigation";

type Props = {
  params: Promise<{
    locale: string;
    topic: string;
  }>;
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const topic = precheckTopicRouteSlug(params.topic);

  if (!topic) {
    return buildPageMetadata("crossword", params.locale);
  }

  return buildTopicPageMetadata("crossword", params.locale, topic.displayTopic);
}

export default async function Page(props: Props) {
  const params = await props.params;
  const topic = precheckTopicRouteSlug(params.topic);

  if (!topic) {
    redirect(`/${params.locale}/crossword`);
  }

  const resolvedTopicName = resolveTopicDisplayName(
    params.locale,
    topic.displayTopic
  );

  return (
    <>
      <StructuredDataScript
        data={buildTopicPageStructuredData(
          "crossword",
          params.locale,
          resolvedTopicName
        )}
      />
      <CrosswordTopicLanding
        topic={resolvedTopicName}
        locale={params.locale}
      />
    </>
  );
}
