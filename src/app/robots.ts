import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// The wildcard also covers AI crawlers (GPTBot, ClaudeBot, PerplexityBot, …),
// which are welcome here.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
