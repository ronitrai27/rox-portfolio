"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { type RefObject, useEffect, useRef, useState } from "react";
import type { PixelPortraitEngine } from "./pixel-portrait-engine";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface PixelPortraitProps {
  isLoaded: boolean;
  /** Build the portrait out of loose pixels when it appears. */
  animate: boolean;
  /** Element whose pointer movement disturbs the portrait. */
  stageRef: RefObject<HTMLElement | null>;
}

/**
 * The hero photo, drawn with Three.js as pixels that scatter around the pointer
 * and spring back. The plain photo shows until that is ready, and stays on
 * phones, without WebGL and when the visitor prefers reduced motion.
 */
export default function PixelPortrait({
  isLoaded,
  animate,
  stageRef,
}: PixelPortraitProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const engineRef = useRef<PixelPortraitEngine | null>(null);
  const photoSeenRef = useRef(false);
  const [mode, setMode] = useState<"pending" | "pixels" | "photo">("pending");

  useEffect(() => {
    const layer = layerRef.current;
    const box = boxRef.current;
    const image = imageRef.current;
    const stage = stageRef.current;
    if (!layer || !box || !image || !stage) return;

    if (
      !window.matchMedia(
        "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
      ).matches
    ) {
      setMode("photo");
      return;
    }

    let cancelled = false;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let observer: ResizeObserver | undefined;

    const onPointer = (event: PointerEvent) =>
      engineRef.current?.setPointer({ x: event.clientX, y: event.clientY });
    const onPointerEnd = () => engineRef.current?.setPointer(null);
    const onTouchEnd = (event: PointerEvent) => {
      if (event.pointerType === "touch") onPointerEnd();
    };
    let canvas: HTMLCanvasElement | null = null;
    const onContextLost = () => {
      canvas?.removeEventListener("webglcontextlost", onContextLost);
      engineRef.current?.dispose();
      engineRef.current = null;
      setMode("photo");
    };

    const scheduleLayout = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => engineRef.current?.layout(), 120);
    };

    const start = async () => {
      try {
        const [{ createPixelPortrait }] = await Promise.all([
          import("./pixel-portrait-engine"),
          image.decode(),
        ]);
        if (cancelled) return;
        engineRef.current = createPixelPortrait(layer, box, image);
        canvas = layer.querySelector("canvas");
        canvas?.addEventListener("webglcontextlost", onContextLost);
        observer = new ResizeObserver(scheduleLayout);
        observer.observe(layer);
        // A resize can make the browser pick a larger version of the photo
        image.addEventListener("load", scheduleLayout);
        setMode("pixels");
      } catch {
        if (!cancelled) setMode("photo");
      }
    };
    start();

    stage.addEventListener("pointerdown", onPointer, { passive: true });
    stage.addEventListener("pointermove", onPointer, { passive: true });
    stage.addEventListener("pointerleave", onPointerEnd);
    stage.addEventListener("pointercancel", onPointerEnd);
    stage.addEventListener("pointerup", onTouchEnd);

    return () => {
      cancelled = true;
      clearTimeout(resizeTimer);
      observer?.disconnect();
      canvas?.removeEventListener("webglcontextlost", onContextLost);
      image.removeEventListener("load", scheduleLayout);
      stage.removeEventListener("pointerdown", onPointer);
      stage.removeEventListener("pointermove", onPointer);
      stage.removeEventListener("pointerleave", onPointerEnd);
      stage.removeEventListener("pointercancel", onPointerEnd);
      stage.removeEventListener("pointerup", onTouchEnd);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [stageRef]);

  useGSAP(
    () => {
      if (!isLoaded) return;
      if (mode !== "pixels") {
        photoSeenRef.current = true;
        return;
      }

      if (animate && !photoSeenRef.current) {
        // Entrance: the portrait builds itself out of loose pixels
        const progress = { value: 0 };
        gsap.to(progress, {
          value: 1,
          duration: 2.4,
          ease: "power1.inOut",
          onUpdate: () => engineRef.current?.setAssemble(progress.value),
        });
      } else {
        // The photo was already on show: swap it for the same picture in pixels
        engineRef.current?.setAssemble(1);
      }

      // Scrolling away blows the pixels off; scrolling back restores them
      ScrollTrigger.create({
        start: 0,
        end: () => window.innerHeight,
        onUpdate: (self) => engineRef.current?.setDissolve(self.progress),
        onRefresh: (self) => engineRef.current?.setDissolve(self.progress),
      });
    },
    { dependencies: [isLoaded, animate, mode] },
  );

  return (
    <div
      ref={layerRef}
      className="absolute inset-0 z-10 stage:z-20 pointer-events-none"
    >
      <div
        ref={boxRef}
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[85vw] max-w-[320px] sm:max-w-[460px] h-[46vh] sm:h-[60vh] stage:left-[calc(50%-var(--hero-u)*272)] stage:w-[calc(var(--hero-u)*646)] stage:max-w-none stage:h-[calc(var(--hero-u)*634)]"
      >
        <Image
          ref={imageRef}
          src="/rox_sofa.png"
          alt="Ronit Rai (ROX), Full-Stack AI Engineer, seated in an armchair"
          fill
          priority
          sizes="(min-width: 768px) and (min-aspect-ratio: 5/4) min(43vw, 78vh), (min-width: 640px) 460px, 85vw"
          className={`object-contain object-bottom ${mode === "pixels" ? "opacity-0" : ""}`}
        />
      </div>
    </div>
  );
}
