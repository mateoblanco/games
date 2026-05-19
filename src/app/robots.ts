import type { MetadataRoute } from "next";

import { getMetadataBase } from "@/lib/seo/metadata";

const disallowedPaths = [
  "/api/",
  "/monitoring",
  "/*/play",
] as const;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: [...disallowedPaths],
    },
    sitemap: new URL("/sitemap.xml", getMetadataBase()).toString(),
  };
}
