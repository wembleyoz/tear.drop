import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// The public pages worth finding: the conversation, the deck and the cards of the days.

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/talia`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/dni`, changeFrequency: "daily", priority: 0.7 },
  ];
}
