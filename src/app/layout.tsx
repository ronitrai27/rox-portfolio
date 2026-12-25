import type { Metadata } from "next";
import "./globals.css";
import { Instrument_Serif, Inter, Silkscreen } from "next/font/google";
import { cn } from "@/lib/utils";
import { SiteExtras } from "@/components/site-extras";
import RoxProvider from "@/modules/rox-mascot/RoxProvider";
import { JsonLd } from "@/components/json-ld";
import { PERSON, SITE_URL } from "@/lib/site";
import { siteGraph } from "@/lib/structured-data";

// Served from our own domain, so text never waits for Google Fonts
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
});
const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-silk",
  preload: false,
});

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
    <html
      lang="en"
      className={cn(
        "antialiased font-sans",
        inter.variable,
        instrumentSerif.variable,
        silkscreen.variable,
      )}
    >
      <body className="min-h-screen bg-white text-neutral-900 selection:bg-[#c5eb35] selection:text-black">
        <JsonLd data={siteGraph} />
        <SiteExtras />
        <RoxProvider>{children}</RoxProvider>
      </body>
    </html>
  );
}
