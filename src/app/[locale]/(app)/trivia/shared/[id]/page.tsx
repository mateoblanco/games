import type { Metadata } from "next";

import PublicTriviaPage from "@/components/public-games/PublicTriviaPage";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

type Props = {
  params: Promise<{
    locale: string;
    id: string;
  }>;
};

export default async function Page({ params }: Props) {
  const { locale, id } = await params;

  return <PublicTriviaPage key={id} locale={locale} publicGameId={id} />;
}
