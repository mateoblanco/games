import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "@/styles/reset.scss";
import "@/styles/global.scss";
import { Providers } from "@/providers/Providers";
import styles from "@/styles/theme/theme_light.module.scss";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { setRequestLocale } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";
import GameAtomHydrator from "@/components/pages/GameAtomHydrator";
import { getInitialTopics } from "./topicsData";

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage-grotesque",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Pausa Games",
  // description: "Take a pause and play some puzzles",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  // Ensure that the incoming `locale` is valid
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Enable static rendering
  setRequestLocale(locale);

  const messages = (await import(`../../../messages/${locale}.json`)).default;
  const { loaded, dailyTopic, exploreTopics } = await getInitialTopics(locale);

  return (
    <html lang={locale}>
      <body className={`${bricolageGrotesque.variable} ${styles.theme_light} root`}>
        <Providers locale={locale} messages={messages}>
          <GameAtomHydrator
            initialLoaded={loaded}
            initialDailyTopic={dailyTopic}
            initialExploreTopics={exploreTopics}
          >
            {children}
            <Analytics />
          </GameAtomHydrator>
        </Providers>
      </body>
    </html>
  );
}
