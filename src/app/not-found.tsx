import { getLocale, getMessages } from "next-intl/server";

import NotFoundPage from "@/components/common/NotFoundPage/NotFoundPage";
import { buildInitialGameHydration } from "@/lib/game-topic-hydration";
import { Providers } from "@/providers/Providers";

export default async function NotFound() {
  const locale = await getLocale();
  const messages = await getMessages();
  const initialGameHydration = buildInitialGameHydration(locale);

  return (
    <Providers locale={locale} messages={messages} initialGameHydration={initialGameHydration}>
      <NotFoundPage />
    </Providers>
  );
}
