import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { getLocale, getMessages } from "next-intl/server";

import "@/styles/reset.scss";
import "@/styles/global.scss";
import { getMetadataBase, siteSeo } from "@/lib/seo/metadata";
import { appBodyClassName } from "@/app/app-shell";
import { Providers } from "@/providers/Providers";
import { getCurrentUserProfileSnapshot } from "@/server/user-profile";

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  applicationName: siteSeo.applicationName,
  icons: {
    icon: "/favicon.ico",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const messages = await getMessages();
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
            {children}
          </Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
