"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, Download } from "lucide-react";
import { NoiseBackground } from "@/components/ui/noise-background";
import { SpinningText } from "@/components/ui/spinning-text";
import RoxMascot from "@/modules/rox-mascot/RoxMascot";
import PixelPortrait from "./PixelPortrait";

gsap.registerPlugin(useGSAP, SplitText);

interface HeroProps {
  isLoaded?: boolean;
}

export default function Hero({ isLoaded = false }: HeroProps) {
  const containerRef = useRef<HTMLElement>(null);
  const topNavRef = useRef<HTMLDivElement>(null);
  const title1Ref = useRef<HTMLHeadingElement>(null);
  const title2Ref = useRef<HTMLHeadingElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);
  const bottomArrowRef = useRef<HTMLDivElement>(null);
  const bottomSocialsRef = useRef<HTMLDivElement>(null);
  const mascotStandRef = useRef<HTMLDivElement>(null);

  // Set initial states for clean GSAP entrance
  useGSAP(
    () => {
      const safeSet = (
        targets: (Element | null | undefined)[] | Element | null | undefined,
        vars: gsap.TweenVars,
      ) => {
        const valid = Array.isArray(targets)
          ? targets.filter((el): el is Element => Boolean(el))
          : targets
            ? [targets]
            : [];
        if (valid.length > 0) {
          gsap.set(valid, vars);
        }
      };

      safeSet(topNavRef.current, { autoAlpha: 0, y: -25 });
      safeSet([title1Ref.current, title2Ref.current], { autoAlpha: 0 });
      safeSet(taglineRef.current, { autoAlpha: 0, y: 30 });
      safeSet(
        [
          bottomArrowRef.current,
          bottomSocialsRef.current,
        ],
        {
          autoAlpha: 0,
          scale: 0.85,
        },
      );
    },
    { scope: containerRef },
  );

  // Trigger smooth entrance animation as soon as the loading screen finishes
  useEffect(() => {
    if (!isLoaded) return;

    const tl = gsap.timeline({
      defaults: { ease: "power3.out" },
    });

    // 1. Top bar fades down
    if (topNavRef.current) {
      tl.to(
        topNavRef.current,
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.0,
          ease: "power2.out",
        },
        0,
      );
    }

    // 2. Titles rise into place letter by letter
    const titles = [title1Ref.current, title2Ref.current].filter(
      (el): el is HTMLHeadingElement => Boolean(el),
    );
    const splits = titles.map((title) =>
      SplitText.create(title, { type: "chars" }),
    );
    splits.forEach((split, i) => {
      tl.set(titles[i], { autoAlpha: 1 }, 0);
      tl.from(
        split.chars,
        {
          autoAlpha: 0,
          yPercent: 70,
          rotateX: -80,
          transformPerspective: 600,
          transformOrigin: "50% 100%",
          duration: 1.1,
          stagger: 0.045,
          ease: "power3.out",
          onComplete: () => split.revert(),
        },
        0.1 + i * 0.35,
      );
    });

    // 3. Tagline & buttons fade in
    if (taglineRef.current) {
      tl.to(
        taglineRef.current,
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.2,
          ease: "power2.out",
        },
        0.35,
      );
    }

    // 4. Left circular arrow, and right socials appear
    const bottomControls = [
      bottomArrowRef.current,
      bottomSocialsRef.current,
    ].filter((el): el is HTMLDivElement => Boolean(el));

    if (bottomControls.length > 0) {
      tl.to(
        bottomControls,
        {
          autoAlpha: 1,
          scale: 1,
          duration: 0.9,
          stagger: 0.1,
          ease: "back.out(1.4)",
        },
        0.5,
      );
    }

    return () => {
      tl.kill();
      for (const split of splits) split.revert();
    };
  }, [isLoaded]);

  // Titles drift slightly against the pointer, giving the hero some depth
  useGSAP(
    () => {
      const stage = containerRef.current;
      const title = title1Ref.current;
      const tagline = title2Ref.current;
      if (!stage || !title || !tagline) return;

      const media = gsap.matchMedia();
      media.add(
        "(hover: hover) and (prefers-reduced-motion: no-preference)",
        () => {
          const to = { duration: 1.1, ease: "power3.out" };
          const titleX = gsap.quickTo(title, "x", to);
          const titleY = gsap.quickTo(title, "y", to);
          const taglineX = gsap.quickTo(tagline, "x", to);
          const onMove = (event: PointerEvent) => {
            const x = event.clientX / window.innerWidth - 0.5;
            const y = event.clientY / window.innerHeight - 0.5;
            titleX(x * -22);
            titleY(y * -10);
            taglineX(x * 14);
          };
          stage.addEventListener("pointermove", onMove, { passive: true });
          return () => stage.removeEventListener("pointermove", onMove);
        },
      );
    },
    { scope: containerRef },
  );

  return (
    <section
      ref={containerRef}
      className="relative h-screen w-full bg-[#eaeae8] text-black overflow-hidden flex flex-col justify-between px-6 py-6 stage:p-[calc(var(--hero-u)*24)] select-none"
    >
      {/* Top Header Bar */}
      <header
        ref={topNavRef}
        className="hero-scale relative z-30 w-full flex justify-between items-center max-w-7xl mx-auto"
      >
        {/* Name / Brand */}
        <span className="font-sans font-semibold text-lg sm:text-xl tracking-tight text-[#141b16]">
          ROX
        </span>

        {/* Contact Pill Button */}
        <Link
          href="/contact"
          className="group bg-[#c5eb35] hover:bg-[#b5e024] text-[#141b16] font-sans font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-full flex items-center gap-2 transition-all duration-300 shadow-sm hover:scale-105 active:scale-95 cursor-pointer"
        >
          <span>Contact</span>
          <span className="w-5 h-5 rounded-full bg-black/10 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
            <ArrowUpRight className="w-3.5 h-3.5 text-[#141b16]" />
          </span>
        </Link>
      </header>

      {/* Main Center Stage */}
      <div className="absolute inset-x-0 top-0 bottom-0 stage:top-auto stage:h-[calc(var(--hero-u)*824)] hero-scale z-20">
        {/* Positioning lives on the wrappers: GSAP bakes the translate of the
            elements it animates into pixels, which breaks on resize */}
        <div className="absolute top-36 stage:top-40 left-1/2 stage:left-[calc(50%-var(--hero-u)*146)] -translate-x-1/2">
          <h1
            ref={title1Ref}
            className="text-5xl sm:text-7xl stage:text-[calc(var(--hero-u)*112)] font-serif tracking-wider italic font-light whitespace-nowrap will-change-transform"
          >
            AI ENGINEER
          </h1>
        </div>
        <div className="absolute top-52 sm:top-56 stage:top-86 left-1/2 -translate-x-1/2 stage:translate-x-0 w-full max-w-xs sm:max-w-md stage:max-w-none text-center stage:text-left px-4 stage:px-0">
          <div ref={taglineRef} className="will-change-transform">
            <h2
              ref={title2Ref}
              className="text-4xl sm:text-5xl stage:text-7xl font-sans leading-tight stage:leading-7 tracking-tight font-semibold"
            >
              WHO SHIPS
            </h2>
            <p className="mt-4 sm:mt-6 stage:mt-10 text-base">
              <span className="text-sm sm:text-base stage:text-lg tracking-tight capitalize leading-relaxed stage:leading-0 font-sans font-medium">
                code is the medium.
                <br />
                building the impossible is the point.
              </span>
            </p>

            <div className="flex items-center justify-center stage:justify-start gap-2.5 sm:gap-3 mt-5 sm:mt-6 ml-0 stage:ml-10">
              <NoiseBackground
                containerClassName="w-fit p-1 rounded-full"
                gradientColors={[
                  "rgb(197, 235, 53)",
                  "rgb(181, 224, 36)",
                  "rgb(220, 252, 70)",
                ]}
              >
                <a
                  href="/Ronit_Rai_AI_Engineer.pdf"
                  download="Ronit_Rai_AI_Engineer.pdf"
                  className="h-full w-full cursor-pointer rounded-full bg-linear-to-r from-neutral-100 via-neutral-100 to-white px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-black shadow-[0px_2px_0px_0px_var(--color-neutral-50)_inset,0px_0.5px_1px_0px_var(--color-neutral-400)] transition-all duration-100 active:scale-98 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-black" />
                  <span>Download CV</span>
                </a>
              </NoiseBackground>

              <NoiseBackground
                containerClassName="w-fit p-1 rounded-full"
                gradientColors={[
                  "rgb(197, 235, 53)",
                  "rgb(181, 224, 36)",
                  "rgb(220, 252, 70)",
                ]}
              >
                <Link
                  href="/work"
                  className="h-full w-full cursor-pointer rounded-full bg-linear-to-r from-neutral-100 via-neutral-100 to-white px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-black shadow-[0px_2px_0px_0px_var(--color-neutral-50)_inset,0px_0.5px_1px_0px_var(--color-neutral-400)] transition-all duration-100 active:scale-98 flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
                >
                  <span>View my Work</span>
                  <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-black" />
                </Link>
              </NoiseBackground>
            </div>
          </div>
        </div>
      </div>

      {/* Portrait: pixels that scatter under the pointer and spring back */}
      <PixelPortrait isLoaded={isLoaded} stageRef={containerRef} />

      {/* Where the mascot lives: the free space beside the buttons, or between
          them and the portrait on narrow screens. On wide screens he puts a
          ladder against "SHIPS" and mostly sits on top of it */}
      <div
        ref={mascotStandRef}
        className="pointer-events-none absolute inset-x-4 top-[25.5rem] h-[7.5rem] sm:top-[29rem] sm:h-40 stage:inset-x-auto stage:top-auto stage:right-[calc(var(--hero-u)*28)] stage:bottom-[calc(var(--hero-u)*168)] stage:left-[calc(50%+var(--hero-u)*400)] stage:h-[calc(var(--hero-u)*212)]"
      />
      <RoxMascot
        active={isLoaded}
        standRef={mascotStandRef}
        perchRef={title2Ref}
      />

      {/* Bottom Controls Bar */}
      <footer className="hero-scale relative z-30 w-full max-w-7xl mx-auto flex justify-between items-center mt-2 sm:mt-4">
        {/* Bottom Left: Spinning Text Scroll Indicator */}
        <div
          ref={bottomArrowRef}
          onClick={() =>
            window.scrollTo({
              top: window.innerHeight,
              behavior: "smooth",
            })
          }
          className="relative flex items-center justify-center cursor-pointer select-none group w-14 h-14 sm:w-16 sm:h-16"
          aria-label="Scroll down"
        >
          <SpinningText
            radius={4.2}
            duration={12}
            className="font-sans text-[8px] sm:text-[9px] stage:text-[calc(var(--hero-u)*9)] font-bold uppercase tracking-[0.2em] text-[#141b16] opacity-80 group-hover:opacity-100 transition-opacity"
          >
            • SCROLL DOWN • DISCOVER MORE
          </SpinningText>
          <div className="w-2 h-2 rounded-full bg-[#141b16]/40 group-hover:bg-[#141b16] group-hover:scale-125 transition-all duration-300" />
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Bottom Right: Social Icons (GitHub, LinkedIn, X) */}
        <div
          ref={bottomSocialsRef}
          className="flex items-center gap-2 sm:gap-3 text-[#141b16]"
        >
          {/* GitHub */}
          <a
            href="https://github.com/ronitrai27"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/5 hover:scale-110 transition-all text-[#141b16]"
          >
            <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
              />
            </svg>
          </a>

          {/* LinkedIn */}
          <a
            href="https://www.linkedin.com/in/rox-aa53a1300/"
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/5 hover:scale-110 transition-all text-[#141b16]"
          >
            <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.45 1.45 0 1 0 0-2.9 1.45 1.45 0 0 0 0 2.9m1.4 9.74V9.97H5.06v8.53h2.8z" />
            </svg>
          </a>

          {/* X / Twitter */}
          <a
            href="https://x.com/roxrai0027"
            target="_blank"
            rel="noreferrer"
            aria-label="X"
            className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/5 hover:scale-110 transition-all text-[#141b16]"
          >
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
        </div>
      </footer>
    </section>
  );
}
