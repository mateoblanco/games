import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { ClerkProvider } from "@clerk/nextjs";
import { routing } from "@/i18n/routing";
import { setRequestLocale } from "next-intl/server";

import StructuredDataScript from "@/components/seo/StructuredDataScript";
import { SharedProviders } from "@/providers/SharedProviders";
import { getCurrentUserProfileSnapshot } from "@/server/user-profile";
import { buildGlobalStructuredData } from "@/lib/seo/structuredData";
import { appBodyClassName } from "@/app/app-shell";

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
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = (await import(`../../../messages/${locale}.json`)).default;
  const currentUserProfileSnapshot = await getCurrentUserProfileSnapshot();

  return (
    <html lang={locale}>
      <body className={appBodyClassName}>
        <StructuredDataScript data={buildGlobalStructuredData()} />
        <ClerkProvider>
          <SharedProviders
            key={locale}
            locale={locale}
            messages={messages}
            initialUserProfile={currentUserProfileSnapshot?.profile ?? null}
            initialUserProfileClerkId={currentUserProfileSnapshot?.clerkUserId ?? null}
          >
            {children}
          </SharedProviders>
        </ClerkProvider>
      </body>
    </html>
  );
}
