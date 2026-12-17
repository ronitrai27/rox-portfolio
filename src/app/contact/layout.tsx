import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
import { contactGraph } from "@/lib/structured-data";

export const metadata = pageMetadata(
  "/contact",
  "Contact Ronit Rai (ROX), Full-Stack AI Engineer",
  "Get in touch with Ronit Rai (ROX) about AI agents, multi-agent systems or full-stack product work. Send your project details through the form.",
);

export default function ContactLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLd data={contactGraph} />
      {children}
    </>
  );
}
