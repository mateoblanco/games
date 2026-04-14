import { Bricolage_Grotesque, Noto_Sans } from "next/font/google";

import styles from "@/styles/theme/theme_light.module.scss";

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage-grotesque",
  subsets: ["latin"],
});

const notoSans = Noto_Sans({
  variable: "--font-noto-sans",
  subsets: ["latin"],
});

export const appBodyClassName =
  `${bricolageGrotesque.variable} ${notoSans.variable} ${styles.theme_light} root`;
