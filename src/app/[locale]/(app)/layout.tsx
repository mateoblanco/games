import { Analytics } from "@vercel/analytics/next";

import AppLayout from "@/components/app/AppLayout/AppLayout";
import { buildInitialGameHydration } from "@/lib/game-topic-hydration";
import { AppProviders } from "@/providers/AppProviders";

export default async function AppRouteLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  const initialGameHydration = buildInitialGameHydration(locale);

  return (
    <AppProviders
      key={locale}
      initialGameHydration={initialGameHydration}
    >
      <AppLayout>{children}</AppLayout>
      <Analytics />
    </AppProviders>
  );
}
