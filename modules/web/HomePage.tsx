"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Hero from "./Hero";
import Overlay from "./Overlay";
import LoadingScreen from "./LoadingScreen";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Set once the intro is over: it plays on a full page load, not when coming back
let introDone = false;

/** When the intro starts to lift; matches .intro-screen in globals.css. */
const INTRO_LIFT_MS = 1700;

export default function HomePage() {
  const heroContentRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLElement>(null);
  const [hasIntro] = useState(() => !introDone);
  // The server sends the finished page. "enter" animates the hero in, "still"
  // leaves it alone because the visitor is already looking at it.
  const [phase, setPhase] = useState<"waiting" | "enter" | "still">("waiting");

  useLayoutEffect(() => {
    const finish = (next: "enter" | "still") => {
      introDone = true;
      setPhase(next);
    };
    const animates = window.matchMedia(
      "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
    ).matches;
    if (!animates) return finish("still");
    if (!introRef.current) return finish("enter");

    const lift = introRef.current.getAnimations()[0];
    const elapsed = Number(lift?.currentTime ?? INTRO_LIFT_MS);
    if (elapsed >= INTRO_LIFT_MS) return finish("still");
    const timer = setTimeout(() => finish("enter"), INTRO_LIFT_MS - elapsed);
    return () => clearTimeout(timer);
  }, []);

  useGSAP(() => {
    if (!heroContentRef.current || !overlayRef.current) return;

    // Hero gently glides down as the overlay scrolls up over it
    gsap.to(heroContentRef.current, {
      y: 75,
      ease: "none",
      scrollTrigger: {
        trigger: overlayRef.current,
        start: "top bottom",
        end: "top top",
        scrub: true,
      },
    });
  });

  return (
    <main className="relative w-full bg-[#eaeae8] text-black">
      {hasIntro && <LoadingScreen ref={introRef} />}

      {/* Sticky Hero Page */}
      <div className="sticky top-0 w-full h-svh overflow-hidden z-10 bg-[#eaeae8]">
        <div
          ref={heroContentRef}
          className="w-full h-full will-change-transform"
        >
          <Hero isLoaded={phase !== "waiting"} animate={phase === "enter"} />
        </div>
      </div>

      {/* Extended Overlay Section */}
      <Overlay
        ref={overlayRef}
        className="relative z-20"
      />

      {/* Floating Bottom Navigation */}
      <nav
          aria-label="Main Navigation"
          className="hero-scale fixed bottom-8 sm:bottom-10 left-1/2 -translate-x-1/2 z-50 bg-white/95 md:backdrop-blur-md shadow-[0_12px_40px_rgba(0,0,0,0.18)] border border-black/8 rounded-full p-1.5 flex items-center gap-1 sm:gap-1.5 transition-all duration-300 select-none"
        >
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="px-4 sm:px-5 py-2 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer bg-[#c5eb35] text-[#141b16] shadow-sm scale-[1.02]"
          >
            HOME
          </button>

          <Link
            href="/work"
            className="px-4 sm:px-5 py-2 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer text-[#5a625b] hover:text-[#141b16] hover:bg-black/5"
          >
            WORKS
          </Link>

          <Link
            href="/about"
            className="px-4 sm:px-5 py-2 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer text-[#5a625b] hover:text-[#141b16] hover:bg-black/5"
          >
            ABOUT
          </Link>
      </nav>
    </main>
  );
}

