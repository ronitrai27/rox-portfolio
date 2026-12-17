/** Canonical origin. Set NEXT_PUBLIC_SITE_URL once a custom domain is attached. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://rox-portfolio.vercel.app"
).replace(/\/$/, "");

export const PERSON = {
  name: "Ronit Rai",
  nickname: "ROX",
  jobTitle: "Full-Stack AI Engineer",
  github: "https://github.com/ronitrai27",
  linkedin: "https://www.linkedin.com/in/rox-aa53a1300/",
  x: "https://x.com/roxrai0027",
  summary:
    "Ronit Rai, known as ROX, is a Full-Stack AI Engineer from India. He is the founder of VRSA Analytics and Catelog, and builds production multi-agent AI systems, MCP integrations and full-stack web products.",
} as const;
