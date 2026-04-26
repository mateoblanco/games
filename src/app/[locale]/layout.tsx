import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { setRequestLocale } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";
import GameAtomHydrator from "@/components/pages/GameAtomHydrator";
import Layout from "@/components/pages/common/Layout/Layout";
import { Providers } from "@/providers/Providers";
import { getCurrentUserProfileSnapshot } from "@/server/user-profile";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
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
  );
}
