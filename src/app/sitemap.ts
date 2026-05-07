import type { MetadataRoute } from "next";

import {
  getCanonicalPageSitemapEntries,
  getTopicLandingSitemapEntries,
} from "@/lib/seo/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...getCanonicalPageSitemapEntries(),
    ...getTopicLandingSitemapEntries(),
  ];
}
