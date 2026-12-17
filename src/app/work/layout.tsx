import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
import { workGraph } from "@/lib/structured-data";

export const metadata = pageMetadata(
  "/work",
  "Work: AI Agents and Products by Ronit Rai (ROX)",
  "Projects by Ronit Rai (ROX): Catelog, a marketplace for AI agents, Rox, an autonomous SRE agent, plus wekraft, clarioo, looma, Aria and vocalx.",
);

export default function WorkLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLd data={workGraph} />
      {children}
    </>
  );
}
