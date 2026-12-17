import type { MetadataRoute } from "next";
import { projects } from "@/lib/projects";
import { SITE_URL } from "@/lib/site";

// Update when page content changes: crawlers ignore dates that always move.
const LAST_UPDATED = "2026-12-17";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, images: [`${SITE_URL}/rox_sofa.png`] },
    {
      url: `${SITE_URL}/work`,
      images: projects.map((project) => `${SITE_URL}${project.image}`),
    },
    { url: `${SITE_URL}/about`, images: [`${SITE_URL}/rox_study.png`] },
    { url: `${SITE_URL}/contact` },
  ].map((entry) => ({ ...entry, lastModified: LAST_UPDATED }));
}
