import type { Metadata } from "next";
import { Bricolage_Grotesque} from "next/font/google";
import "@/styles/reset.scss";
import "@/styles/global.scss";
import { Providers } from "@/providers/Providers";
import styles from "@/styles/theme.module.scss";

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage-grotesque",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Wozzy",
  description: "Word puzzles for your friends",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${bricolageGrotesque.variable} ${styles.theme_light} root`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
