import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
import { aboutGraph } from "@/lib/structured-data";

export const metadata = pageMetadata(
  "/about",
  "About Ronit Rai (ROX), Full-Stack AI Engineer",
  "Who Ronit Rai (ROX) is: founder of VRSA Analytics and Catelog, how he builds multi-agent AI systems, his tech stack, and answers to common questions.",
);

export default function AboutLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLd data={aboutGraph} />
      {children}
    </>
  );
}
