import type { Metadata } from "next";

import TriviaTopicLanding from "@/components/pages/Games/TopicLanding/TriviaTopicLanding";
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
    return buildPageMetadata("trivia", params.locale);
  }

  return buildTopicPageMetadata("trivia", params.locale, topic.displayTopic);
}

export default async function Page(props: Props) {
  const params = await props.params;
  const topic = precheckTopicRouteSlug(params.topic);

  if (!topic) {
    redirect(`/${params.locale}/trivia`);
  }

  const resolvedTopicName = resolveTopicDisplayName(
    params.locale,
    topic.displayTopic
  );

  return (
    <>
      <StructuredDataScript
        data={buildTopicPageStructuredData(
          "trivia",
          params.locale,
          resolvedTopicName
        )}
      />
      <TriviaTopicLanding
        topic={resolvedTopicName}
        locale={params.locale}
      />
    </>
  );
}
