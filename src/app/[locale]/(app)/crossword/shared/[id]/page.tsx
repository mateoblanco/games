import type { Metadata } from "next";

import PublicCrosswordPage from "@/components/public-games/PublicCrosswordPage";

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

  return <PublicCrosswordPage key={id} locale={locale} publicGameId={id} />;
}
