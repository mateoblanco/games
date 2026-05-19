import TopicIndexPage from "@/components/seo/TopicIndexPage";
import { GameType } from "@/store/atoms/common";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function CrosswordTopicsPage({ params }: Props) {
  const { locale } = await params;

  return <TopicIndexPage locale={locale} gameType={GameType.CROSSWORD} />;
}
