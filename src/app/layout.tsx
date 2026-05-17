import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";

import StructuredDataScript from "@/components/seo/StructuredDataScript";
import "@/styles/reset.scss";
import "@/styles/global.scss";
import { getMetadataBase, siteSeo } from "@/lib/seo/metadata";
import { buildGlobalStructuredData } from "@/lib/seo/structuredData";
import { appBodyClassName } from "@/app/app-shell";

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  applicationName: siteSeo.applicationName,
  manifest: "/favicon/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      {
        url: "/favicon/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: "/favicon/favicon-16x16.png",
        sizes: "16x16",
        type: "image/png",
      },
    ],
    shortcut: ["/favicon.ico"],
    apple: [
      {
        url: "/favicon/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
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
        <StructuredDataScript data={buildGlobalStructuredData()} />
        <ClerkProvider>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
