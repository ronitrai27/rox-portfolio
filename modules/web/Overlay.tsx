"use client";

import Link from "next/link";
import Image from "next/image";
import React, { forwardRef, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight } from "lucide-react";
import { projectNumber, projects } from "@/lib/projects";
import Footer from "./Footer";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface OverlayProps {
  className?: string;
}

/** Text split into words that light up one by one as the page scrolls. */
function Words({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: fixed text
    <React.Fragment key={i}>
      <span className="overlay-word">{word}</span>{" "}
    </React.Fragment>
  ));
}

const Overlay = forwardRef<HTMLDivElement, OverlayProps>(
  ({ className = "" }, ref) => {
    const sectionRef = useRef<HTMLDivElement>(null);

    // Projects & Curtain Lift elements
    const stageContainerRef = useRef<HTMLDivElement>(null);
    const projectsPanelRef = useRef<HTMLDivElement>(null);
    const stageBgRef = useRef<HTMLDivElement>(null);
    const projectsTitleRef = useRef<HTMLHeadingElement>(null);
    const projectsSubtitleRef = useRef<HTMLParagraphElement>(null);
    const cardsTrackRef = useRef<HTMLDivElement>(null);

    // Footer underlying element
    const footerRef = useRef<HTMLDivElement>(null);

    // Combine forwarded ref and internal ref
    const setRefs = (node: HTMLDivElement | null) => {
      sectionRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    };

    // 1. The words follow the scroll position: down reveals them one by one, up
    // hides them again. Only opacity changes, which phones can do smoothly.
    useGSAP(
      () => {
        gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
          const reveal = (block: string, start: string, end: string) =>
            gsap.fromTo(
              `${block} .overlay-word`,
              { opacity: 0.08 },
              {
                opacity: 1,
                ease: "none",
                duration: 1,
                stagger: 0.5,
                scrollTrigger: { trigger: block, start, end, scrub: true },
              },
            );
          reveal(".overlay-headline", "top 80%", "bottom 50%");
          reveal(".overlay-subtext", "top 75%", "bottom 55%");
        });
      },
      { scope: sectionRef },
    );

    // 2. GSAP animation: Pinned Projects Stage + Curtain Lift to reveal Achievements
    // - Pinned on scroll
    // - Phase 1: Background transitions from green #123826 to light grey #eaeae8
    // - Phase 2: Project cards glide in horizontally from right side
    // - Phase 3 (Curtain Lift): Entire Projects panel glides UPWARD (yPercent: -100),
    //   unmasking the underlying green Achievements section that was sitting there all along!
    useGSAP(
      () => {
        if (
          !stageContainerRef.current ||
          !projectsPanelRef.current ||
          !cardsTrackRef.current ||
          !stageBgRef.current
        )
          return;

        const stage = stageContainerRef.current;
        const panel = projectsPanelRef.current;
        const bg = stageBgRef.current;
        const track = cardsTrackRef.current;
        const title = projectsTitleRef.current;
        const subtitle = projectsSubtitleRef.current;

        // Set initial states
        gsap.set(bg, { backgroundColor: "#123826" });
        gsap.set(title, { color: "#ffffff", autoAlpha: 1 });
        gsap.set(subtitle, { color: "rgba(255, 255, 255, 0.7)" });
        gsap.set(panel, { yPercent: 0 });

        // Cards start off-screen to the right
        gsap.set(track, {
          x: () => window.innerWidth + 80,
        });

        // Keep the cards moving at the same speed however many there are
        const slideDuration = projects.length * 0.62;
        const totalDuration = 3.5 + slideDuration;

        // Master pinned scrubbed timeline
        const masterTl = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: `+=${Math.round(totalDuration * 637)}`,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // PHASE 1 (0 -> 1.0): Color Shift
        // Background changes to light grey (#eaeae8), "Projects" turns Lemon green (#96cc14)
        masterTl.to(
          bg,
          {
            backgroundColor: "#eaeae8",
            duration: 1.0,
            ease: "power2.inOut",
          },
          "colorShift",
        );

        masterTl.to(
          title,
          {
            color: "#96cc14",
            duration: 1.0,
            ease: "power2.inOut",
          },
          "colorShift",
        );

        masterTl.to(
          subtitle,
          {
            color: "#383f3a",
            duration: 0.8,
            ease: "power2.inOut",
          },
          "colorShift",
        );

        // Hold briefly so user sees centered Lemon green Projects
        masterTl.to({}, { duration: 0.3 });

        // PHASE 2: Horizontal Project Cards Slide Across
        masterTl.to(
          track,
          {
            x: () => {
              const trackWidth = track.scrollWidth;
              const viewportWidth = window.innerWidth;
              return -(trackWidth - viewportWidth + 160);
            },
            duration: slideDuration,
            ease: "none",
          },
          ">",
        );

        // Hold cards briefly
        masterTl.to({}, { duration: 0.4 });

        // PHASE 3: CURTAIN LIFT OVERLAY TRANSITION
        // As you scroll further, the Projects panel glides UPWARD off the screen,
        // perfectly uncovering the green Achievements page resting underneath!
        masterTl.to(
          panel,
          {
            yPercent: -100,
            duration: 1.8,
            ease: "power1.inOut",
          },
          ">",
        );

        // Trigger refresh after setup
        ScrollTrigger.refresh();
      },
      { scope: sectionRef },
    );

    return (
      <section
        ref={setRefs}
        aria-label="Overlay Section — About, Projects & Footer"
        className={`relative w-full bg-[#123826] text-white select-none ${className}`}
      >
        {/* ==================================================================== */}
        {/* STAGE 1: ABOUT ME & LINK TO THE ABOUT PAGE                            */}
        {/* ==================================================================== */}
        <div
          id="about-section"
          className="relative min-h-screen w-full flex flex-col justify-center md:justify-between items-center gap-14 px-4 sm:px-6 md:px-12 pt-16 pb-32 md:py-20 overflow-hidden bg-[#123826] rounded-t-none z-20"
        >
          {/* Subtle radial emerald background ambient glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 75% 45% at 50% 25%, rgba(34, 110, 72, 0.35) 0%, rgba(18, 56, 38, 0) 100%)",
            }}
          />

          {/* Film grain noise overlay */}
          <div className="hidden md:block absolute inset-0 bg-noise opacity-15 pointer-events-none mix-blend-overlay" />

          {/* Top/Center: About Me Content */}
          <div className="relative z-10 w-full max-w-5xl mx-auto flex flex-col items-center text-center pt-2 sm:pt-6">
            {/* Top Category Badge */}
            <div className="flex items-center gap-2 px-8 py-1.5 rounded-full bg-white/25 border border-white/10 mb-5 sm:mb-7">
              <span className="w-1.5 h-1.5 rounded-full bg-[#c5eb35]" />
              <span className="font-sans text-sm tracking-wide">ABOUT ME</span>
            </div>

            {/* Center Bold Big About Me */}
            <h2 className="overlay-headline font-sans font-normal tracking-tight text-[1.75rem] sm:text-4xl md:text-[2.75rem] lg:text-[3.25rem] xl:text-[3.6rem] leading-[1.12] sm:leading-[1.16] text-center text-balance max-w-5xl mx-auto">
              <span className="md:block">
                <Words>I am ROX, an experienced</Words>
              </span>
              <span className="md:block">
                <span className="font-serif italic tracking-normal">
                  <Words>Full-Stack AI Engineer</Words>
                </span>
                <Words>who</Words>
              </span>
              <span className="md:block">
                <Words>architects intelligent systems,</Words>
              </span>
              <span className="md:block">
                <Words>builds at scale, ships relentlessly,</Words>
              </span>
              <span className="md:block">
                <Words>breaks boundaries, and builds again.</Words>
              </span>
            </h2>

            {/* Subtext below it */}
            <p className="overlay-subtext font-sans text-sm md:text-[15px] lg:text-base text-neutral-300 font-normal max-w-2xl sm:max-w-3xl mx-auto leading-relaxed mt-6 sm:mt-12 px-4">
              <Words>
                {
                  "I'm Ronit Rai. I work across AI/ML, LLMs, RAG, multi-agent systems, MCP, distributed architectures, cloud infrastructure, and full-stack engineering — turning ambitious ideas into production-grade systems built to scale."
                }
              </Words>
            </p>
          </div>

          {/* Bottom: wide link to the about page, always visible */}
          <div className="relative z-30 w-full flex flex-col items-center md:mt-auto md:pb-4 pointer-events-auto">
            <div className="w-full flex justify-center px-2 sm:px-4">
              <Link
                href="/about"
                className="group relative cursor-pointer block rounded-full p-[2px] hover:from-[#c5eb35]/90 hover:via-white/40 hover:to-[#c5eb35]/40 transition-all duration-500 w-full max-w-[720px] sm:max-w-[880px] md:max-w-[1020px] lg:max-w-[900px] z-30 pointer-events-auto"
              >
                <div className="relative w-full h-[105px] sm:h-[135px] md:h-[200px] lg:h-[245px] rounded-full overflow-hidden flex items-center justify-center">
                  <Image
                    src="/hills.webp"
                    alt=""
                    fill
                    loading="eager"
                    fetchPriority="low"
                    sizes="(min-width: 1024px) 900px, 95vw"
                    className="object-cover group-hover:scale-106 transition-transform duration-700 ease-out"
                  />

                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/15 transition-colors duration-500 pointer-events-none" />

                  <div className="relative z-10 flex items-center justify-center gap-3 px-6 pointer-events-none select-none">
                    <span className="font-serif font-semibold text-white text-lg sm:text-2xl md:text-3xl lg:text-4xl tracking-[0.10em] sm:tracking-[0.16em] uppercase drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)] transition-transform duration-300 group-hover:scale-102">
                      Know more about me
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* STAGE 2 & 3 PINNED CONTAINER: PROJECTS WITH CURTAIN LIFT REVEAL     */}
        {/* ==================================================================== */}
        <div
          ref={stageContainerRef}
          id="works-stage"
          className="relative w-full h-screen overflow-hidden select-none z-20"
        >
          {/* Layer 0 (Underneath): Footer Section */}
          <Footer ref={footerRef} />

          {/* Layer 1 (On Top): Projects Panel — Slides UPWARD on scroll! */}
          <div
            ref={projectsPanelRef}
            className="absolute inset-0 w-full h-full z-20 overflow-hidden rounded-b-xl sm:rounded-b-2xl will-change-transform"
          >
            {/* Stage Background: transitions from #123826 to #eaeae8 */}
            <div
              ref={stageBgRef}
              className="absolute inset-0 w-full h-full will-change-[background-color]"
              style={{ backgroundColor: "#123826" }}
            />

            {/* Film grain noise overlay */}
            <div className="hidden md:block absolute inset-0 bg-noise opacity-10 pointer-events-none mix-blend-overlay" />

            {/* Centered "Projects" & "Top Loved Works" */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10 px-4 text-center">
              <h2
                ref={projectsTitleRef}
                className="font-sans font-medium tracking-tight text-6xl sm:text-7xl md:text-8xl lg:text-[7.5rem] leading-none will-change-[color]"
              >
                Projects
              </h2>
              <p
                ref={projectsSubtitleRef}
                className="font-sans text-base sm:text-xl md:text-2xl font-normal tracking-tight mt-3 sm:mt-4 will-change-[color]"
              >
                Top Loved Works
              </p>
            </div>

            {/* Horizontal Project Photo Cards */}
            <div
              ref={cardsTrackRef}
              className="absolute top-1/2 -translate-y-1/2 left-0 flex items-center gap-6 sm:gap-8 md:gap-9 pl-8 pr-20 z-20 will-change-transform"
            >
              {projects.map((project, index) => (
                <Link
                  key={project.id}
                  href="/work"
                  className="group relative flex-shrink-0 w-[320px] sm:w-[420px] md:w-[510px] lg:w-[610px] xl:w-[650px] h-[260px] sm:h-[320px] md:h-[380px] lg:h-[410px]  rounded-2xl sm:rounded-3xl overflow-hidden bg-transparent shadow-[0_16px_45px_rgba(0,0,0,0.12)] border border-black/10 transition-all duration-500 hover:shadow-[0_24px_55px_rgba(0,0,0,0.22)] hover:-translate-y-1.5 cursor-pointer will-change-transform block"
                >
                  {/* Project Screenshot — Clean & Natural */}
                  <div className="relative w-full h-full overflow-hidden bg-neutral-100">
                    <Image
                      src={project.image}
                      alt={`${project.title}: ${project.tagline}`}
                      fill
                      sizes="(min-width: 1280px) 650px, (min-width: 1024px) 610px, (min-width: 768px) 510px, (min-width: 640px) 420px, 320px"
                      className="object-cover object-top group-hover:scale-104 transition-transform duration-700 ease-out"
                    />

                    {/* Subtle bottom-only shade strictly to make text readable */}
                    <div className="absolute bottom-0 inset-x-0 h-36 sm:h-44 md:h-52 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none" />

                    {/* Top Number & External Arrow with Frosted Glass Badges */}
                    <div className="absolute top-3.5 sm:top-4 left-3.5 sm:left-4 right-3.5 sm:right-4 flex justify-between items-center z-10">
                      <span className="px-2.5 py-0.5 rounded-full bg-black/55 border border-white/20 text-[11px] sm:text-xs font-mono font-medium text-white tracking-widest shadow-xs">
                        {projectNumber(index)}
                      </span>

                      <div className="w-8 h-8 rounded-full bg-black/55 border border-white/20 flex items-center justify-center text-white group-hover:bg-[#c5eb35] group-hover:text-black group-hover:rotate-45 transition-all duration-300 shadow-xs">
                        <ArrowUpRight className="w-4 h-4" />
                      </div>
                    </div>

                    {/* Bottom Project Info */}
                    <div className="absolute bottom-3.5 sm:bottom-4 left-3.5 sm:left-5 right-3.5 sm:right-5 z-10 flex flex-col gap-1 sm:gap-1.5">
                      <h3 className="font-sans font-bold text-lg sm:text-xl md:text-2xl text-white tracking-tight leading-tight drop-shadow-sm">
                        {project.title}
                      </h3>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  },
);

Overlay.displayName = "Overlay";

export default Overlay;
