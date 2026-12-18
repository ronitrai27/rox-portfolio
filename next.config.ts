import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The chat agent reads Profile.md at runtime with fs, so ship it with the route
  outputFileTracingIncludes: {
    "/api/roxy-agent": ["./Profile.md"],
  },
  // The resume used to live at this address; keep links already shared working
  redirects: async () => [
    {
      source: "/resume.pdf",
      destination: "/Ronit_Rai_AI_Engineer.pdf",
      permanent: true,
    },
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
