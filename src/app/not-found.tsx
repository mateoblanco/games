import { getLocale, getMessages } from "next-intl/server";

import NotFoundPage from "@/components/common/NotFoundPage/NotFoundPage";
import { SharedProviders } from "@/providers/SharedProviders";
import { getCurrentUserProfileSnapshot } from "@/server/user-profile";
import { appBodyClassName } from "@/app/app-shell";

export default async function NotFound() {
  const locale = await getLocale();
  const messages = await getMessages();
  const currentUserProfileSnapshot = await getCurrentUserProfileSnapshot();

  return (
    <html lang={locale}>
      <body className={appBodyClassName}>
        <SharedProviders
          locale={locale}
          messages={messages}
          initialUserProfile={currentUserProfileSnapshot?.profile ?? null}
          initialUserProfileClerkId={currentUserProfileSnapshot?.clerkUserId ?? null}
        >
          <NotFoundPage />
        </SharedProviders>
      </body>
    </html>
  );
}
