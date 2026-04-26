import { getLocale, getMessages } from "next-intl/server";

import NotFoundPage from "@/components/common/NotFoundPage/NotFoundPage";
import { Providers } from "@/providers/Providers";

export default async function NotFound() {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <Providers locale={locale} messages={messages}>
      <NotFoundPage />
    </Providers>
  );
}
