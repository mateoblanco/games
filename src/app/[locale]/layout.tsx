import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Bricolage_Grotesque } from "next/font/google";
import { Noto_Sans } from "next/font/google";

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
import Layout from "@/components/pages/common/Layout/Layout";
import AccessGateOverlay from "@/components/common/AccessGateOverlay/AccessGateOverlay";
import { isAccessGateEnabled } from "@/server/auth/accessGate";

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage-grotesque",
  subsets: ["latin"],
});

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Pausa Games",
  description: "Pick a game. Take a pausa",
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
  const { loaded, exploreCrosswordTopics, exploreTriviaTopics } = await getInitialTopics(locale);
  const accessGateEnabled = isAccessGateEnabled();

  return (
    <html lang={locale}>
      <body className={`${bricolageGrotesque.variable} ${notoSans.variable} ${styles.theme_light} root`}>
        <ClerkProvider>
          <Providers locale={locale} messages={messages}>
            <GameAtomHydrator
              initialLoaded={loaded}
              initialExploreCrosswordTopics={exploreCrosswordTopics}
              initialExploreTriviaTopics={exploreTriviaTopics}
            >
              <AccessGateOverlay enabled={accessGateEnabled} />
              <Layout>
                {children}
              </Layout>
              <Analytics />
            </GameAtomHydrator>
          </Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
