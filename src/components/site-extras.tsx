"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const SmoothCursor = dynamic(
  () => import("@/components/ui/smooth-cursor").then((m) => m.SmoothCursor),
  { ssr: false },
);
const DesktopRecommendationModal = dynamic(
  () =>
    import("@/components/ui/DesktopRecommendationModal").then(
      (m) => m.DesktopRecommendationModal,
    ),
  { ssr: false },
);

/** Extras that load after the page, and only on the devices that use them. */
export function SiteExtras() {
  const [device, setDevice] = useState<{ mouse: boolean; small: boolean }>();

  useEffect(() => {
    setDevice({
      mouse: window.matchMedia("(any-hover: hover) and (any-pointer: fine)")
        .matches,
      small: window.innerWidth < 768,
    });
  }, []);

  return (
    <>
      {device?.mouse && <SmoothCursor />}
      {device?.small && <DesktopRecommendationModal />}
    </>
  );
}
