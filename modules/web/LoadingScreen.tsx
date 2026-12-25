import type { CSSProperties, Ref } from "react";

const TEXT = "Hy I'm ROX";

/**
 * Desktop intro. It runs on CSS alone (see .intro-screen in globals.css), so it
 * always lifts on time, even while the JavaScript is still downloading or if it
 * never arrives. Phones and visitors who prefer reduced motion never see it.
 */
export default function LoadingScreen({ ref }: { ref: Ref<HTMLElement> }) {
  return (
    <aside
      ref={ref}
      aria-hidden="true"
      className="intro-screen fixed inset-0 z-[90] flex-col justify-between bg-[#c5eb35] text-[#121814] p-16 select-none overflow-hidden"
    >
      <div className="w-full h-8" />

      <div className="my-auto flex flex-col items-center justify-center text-center px-4">
        <div className="flex items-center justify-center">
          <p className="font-serif text-9xl lg:text-[10rem] tracking-tight text-black leading-none whitespace-pre">
            {[...TEXT].map((char, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed text
                key={i}
                className="intro-char"
                style={{ "--i": i } as CSSProperties}
              >
                {char}
              </span>
            ))}
          </p>
          <span className="inline-block w-5 h-20 lg:w-6 lg:h-24 bg-[#121814] animate-[pulse_0.75s_infinite] ml-2" />
        </div>
        <p className="font-sans font-medium text-base text-[#121814]/75 mt-6 tracking-widest uppercase">
          AI Engineer &amp; Builder
        </p>
      </div>

      <div className="w-full flex justify-between items-end">
        <span className="font-sans text-sm font-medium tracking-wide text-black">
          Loading Experience
        </span>
        <span className="intro-count font-silkscreen text-6xl font-bold tracking-tight leading-none" />
      </div>
    </aside>
  );
}
