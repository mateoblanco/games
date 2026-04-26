import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";

import "@/styles/reset.scss";
import "@/styles/global.scss";
import { getMetadataBase, siteSeo } from "@/lib/seo/metadata";
import { appBodyClassName } from "@/app/app-shell";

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
  return (
    <html lang="en">
      <body className={appBodyClassName}>
        <ClerkProvider>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
