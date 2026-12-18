import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { SmoothCursor } from "@/components/ui/smooth-cursor";
import RoxProvider from "@/modules/rox-mascot/RoxProvider";
import { JsonLd } from "@/components/json-ld";
import { PERSON, SITE_URL } from "@/lib/site";
import { siteGraph } from "@/lib/structured-data";
import { DesktopRecommendationModal } from "@/components/ui/DesktopRecommendationModal";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${PERSON.name} (${PERSON.nickname}): ${PERSON.jobTitle}`,
  description: PERSON.summary,
  authors: [{ name: PERSON.name, url: SITE_URL }],
  creator: PERSON.name,
  robots: {
    googleBot: { "max-image-preview": "large", "max-snippet": -1 },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("antialiased", "font-sans", geist.variable)}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital,wght@0,400;1,400&family=Inter:wght@300;400;500;600;700;800;900&family=Silkscreen:wght@400;700&family=Almarai:wght@300;400;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white text-neutral-900 selection:bg-[#c5eb35] selection:text-black">
        <JsonLd data={siteGraph} />
        <SmoothCursor />
        <DesktopRecommendationModal />
        <RoxProvider>{children}</RoxProvider>
      </body>
    </html>
  );
}
