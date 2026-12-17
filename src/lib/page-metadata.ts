import type { Metadata } from "next";
import { PERSON } from "./site";

/**
 * Title, description, canonical URL and social tags for one page. Next.js
 * replaces nested fields such as openGraph instead of merging them, so each
 * page has to carry the full set, share image included.
 */
export function pageMetadata(
  path: string,
  title: string,
  description: string,
): Metadata {
  const image = {
    url: "/og.png",
    width: 1200,
    height: 630,
    alt: `${PERSON.name} (${PERSON.nickname}), ${PERSON.jobTitle}`,
  };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: `${PERSON.name} (${PERSON.nickname})`,
      locale: "en_US",
      url: path,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      creator: "@roxrai0027",
      title,
      description,
      images: [image],
    },
  };
}
