import type { MetadataRoute } from "next";

import { getCanonicalPageUrls } from "@/lib/seo/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  return getCanonicalPageUrls().map((url) => ({ url }));
}
