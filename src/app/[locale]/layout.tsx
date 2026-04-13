import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";

import "@/styles/reset.scss";
import "@/styles/global.scss";
import { Providers } from "@/providers/Providers";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { setRequestLocale } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";
import GameAtomHydrator from "@/components/pages/GameAtomHydrator";
import Layout from "@/components/pages/common/Layout/Layout";
import { getCurrentUserProfileSnapshot } from "@/server/user-profile";
import { getMetadataBase, siteSeo } from "@/lib/seo/metadata";
import { appBodyClassName } from "@/app/app-shell";

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  applicationName: siteSeo.applicationName,
  icons: {
    icon: "/favicon.ico",
  },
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
  const currentUserProfileSnapshot = await getCurrentUserProfileSnapshot();

  return (
    <html lang={locale}>
      <body className={appBodyClassName}>
        <ClerkProvider>
          <Providers
            locale={locale}
            messages={messages}
            initialUserProfile={currentUserProfileSnapshot?.profile ?? null}
            initialUserProfileClerkId={currentUserProfileSnapshot?.clerkUserId ?? null}
          >
            <GameAtomHydrator>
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
