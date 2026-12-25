"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { type RefObject, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRox } from "./RoxProvider";
import type { RoxEngine, RoxRole } from "./rox-engine";

interface RoxMascotProps {
  /** Start loading him. Keep false while something more important loads. */
  active?: boolean;
  /**
   * Invisible box that says where he lives: he stands on its bottom edge, is
   * as tall as it is, and walks no further than its sides.
   */
  standRef: RefObject<HTMLElement | null>;
  /**
   * Big heading up and to the left of the stand: he props a ladder against
   * its last word, climbs up and mostly sits there.
   */
  perchRef?: RefObject<HTMLElement | null>;
  /** Wanderers stroll around, greeters stay put and wave. */
  role?: RoxRole;
}

/**
 * Rox, the 3D mascot. Fills its nearest positioned parent with a click-through
 * layer and lives in it; clicking him opens the chat, which he then sits on.
 * Without WebGL a plain button takes his place.
 */
export default function RoxMascot({
  active = true,
  standRef,
  perchRef,
  role = "wander",
}: RoxMascotProps) {
  const id = useId();
  const { ownerId, openChat, releaseChat, mood, panel, stage } = useRox();
  const layerRef = useRef<HTMLDivElement>(null);
  const actorRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RoxEngine | null>(null);
  const [status, setStatus] = useState<"waiting" | "ready" | "failed">(
    "waiting",
  );
  const [line, setLine] = useState<string | null>(null);
  const isReady = status === "ready";
  const isOwner = ownerId === id;

  useEffect(() => {
    const layer = layerRef.current;
    const actor = actorRef.current;
    const shadow = shadowRef.current;
    const stand = standRef.current;
    if (!active || !stage || !layer || !actor || !shadow || !stand) return;

    let cancelled = false;
    let observer: ResizeObserver | undefined;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    const onPointerMove = (event: PointerEvent) =>
      engineRef.current?.lookAt(event.clientX, event.clientY);
    const stop = () => {
      observer?.disconnect();
      engineRef.current?.dispose();
      engineRef.current = null;
    };

    const start = async () => {
      // On a slow or data-saving connection the light button does the job
      const { connection } = navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      };
      if (
        connection?.saveData ||
        /2g|3g/.test(connection?.effectiveType ?? "")
      ) {
        setStatus("failed");
        return;
      }
      try {
        // His shirt is printed with the site font
        const [{ createRoxEngine }] = await Promise.all([
          import("./rox-engine"),
          document.fonts.load("800 118px Inter", "Rox").catch(() => null),
        ]);
        if (cancelled) return;
        engineRef.current = createRoxEngine({
          layer,
          stage,
          actor,
          shadow,
          stand,
          perch: perchRef?.current,
          role,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches,
          onSay: setLine,
          onContextLost: () => {
            stop();
            setStatus("failed");
          },
        });
        observer = new ResizeObserver(() => {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(() => engineRef.current?.layout(), 120);
        });
        observer.observe(layer);
        observer.observe(stand);
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("failed");
      }
    };

    // Wait until his spot is on show, then let the page finish its entrance
    let delay: ReturnType<typeof setTimeout> | undefined;
    const watch = setInterval(() => {
      const { left, top, width, height } = stand.getBoundingClientRect();
      const found = document.elementFromPoint(
        left + width / 2,
        top + height / 2,
      );
      if (!found || !layer.parentElement?.contains(found)) return;
      clearInterval(watch);
      delay = setTimeout(start, role === "greet" ? 200 : 1000);
    }, 300);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      cancelled = true;
      clearInterval(watch);
      clearTimeout(delay);
      clearTimeout(resizeTimer);
      window.removeEventListener("pointermove", onPointerMove);
      stop();
      setStatus("waiting");
    };
  }, [active, role, stage, standRef, perchRef]);

  useEffect(() => {
    if (isReady) engineRef.current?.setChat(isOwner ? panel : null);
  }, [isReady, isOwner, panel]);

  useEffect(() => {
    if (isReady) engineRef.current?.setMood(mood);
  }, [isReady, mood]);

  // Leaving the page takes the dialog he is sitting on with him
  useEffect(() => () => releaseChat(id), [id, releaseChat]);

  return (
    <div
      ref={layerRef}
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
    >
      <div
        ref={actorRef}
        className={`absolute top-0 left-0 select-none will-change-transform ${isReady ? "" : "invisible"}`}
      >
        <div
          ref={shadowRef}
          className="absolute bottom-[4.5%] left-1/2 -z-10 h-[6%] w-[38%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(0,0,0,0.32),transparent)]"
        />
        <button
          type="button"
          aria-label={isOwner ? "Tickle Rox" : "Chat with Rox's AI assistant"}
          onClick={() => (isOwner ? engineRef.current?.poke() : openChat(id))}
          onPointerEnter={() => engineRef.current?.greet()}
          className={`absolute left-1/2 w-[34%] -translate-x-1/2 cursor-pointer rounded-full outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#c5eb35] ${isOwner ? "bottom-[26%] h-[58%]" : "bottom-[6%] h-[79%]"} ${isReady ? "pointer-events-auto" : ""}`}
        />
        <AnimatePresence>
          {line && (
            <motion.span
              key={line}
              initial={{ opacity: 0, scale: 0.6, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", damping: 18, stiffness: 320 }}
              className="absolute bottom-[89%] left-1/2 origin-bottom -translate-x-1/2 whitespace-nowrap rounded-full bg-[#141b16] px-3 py-1.5 font-medium font-sans text-[11px] text-white shadow-lg ring-1 ring-white/15 sm:text-xs"
            >
              {line}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {status === "failed" &&
        standRef.current &&
        createPortal(
          <button
            type="button"
            onClick={() => openChat(id)}
            className="pointer-events-auto absolute right-0 bottom-0 flex cursor-pointer items-center gap-2 rounded-full bg-white py-1.5 pr-4 pl-1.5 font-sans font-semibold text-[#141b16] text-xs shadow-lg"
          >
            <Image
              src="/rox_circle.png"
              alt=""
              width={36}
              height={36}
              className="rounded-full"
            />
            Ask me anything
          </button>,
          standRef.current,
        )}
    </div>
  );
}
