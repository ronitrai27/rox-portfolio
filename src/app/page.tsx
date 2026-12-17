import { pageMetadata } from "@/lib/page-metadata";
import HomePage from "../../modules/web/HomePage";

export const metadata = pageMetadata(
  "/",
  "Ronit Rai (ROX): Full-Stack AI Engineer",
  "Ronit Rai (ROX) is a Full-Stack AI Engineer from India building multi-agent AI systems, MCP integrations and web products, including Catelog and Rox.",
);

export default function Page() {
  return <HomePage />;
}
