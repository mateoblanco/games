import type { MetadataRoute } from "next";

import { getMetadataBase } from "@/lib/seo/metadata";

const allowedPaths = [
  "/",
  "/en",
  "/es",
  "/en/trivia",
  "/es/trivia",
  "/en/crossword",
  "/es/crossword",
  "/en/mini-crossword",
  "/es/mini-crossword",
  "/favicon.ico",
  "/og/",
] as const;

const disallowedPaths = [
  "/api/",
  "/monitoring",
] as const;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [...allowedPaths],
      disallow: [...disallowedPaths],
    },
    sitemap: new URL("/sitemap.xml", getMetadataBase()).toString(),
  };
}
