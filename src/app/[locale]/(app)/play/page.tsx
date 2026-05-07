import type { Metadata } from "next";

import AppHome from '@/components/pages/AppHome/AppHome';

type PlayPageProps = {
  params: Promise<{ locale: string }>;
};

const metadataByLocale = {
  en: {
    title: "Pausa Games - Play",
    description: "Choose a game and start playing.",
  },
  es: {
    title: "Pausa Games - Jugar",
    description: "Elige un juego y empieza a jugar.",
  },
} as const;

export async function generateMetadata({
  params,
}: PlayPageProps): Promise<Metadata> {
  const { locale } = await params;
  const copy = locale === "es" ? metadataByLocale.es : metadataByLocale.en;

  return {
    title: copy.title,
    description: copy.description,
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default function Page() {
  return <AppHome />;
}
