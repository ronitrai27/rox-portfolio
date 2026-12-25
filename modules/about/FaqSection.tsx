import { ChevronDown } from "lucide-react";
import { faqs } from "@/lib/faq";

export default function FaqSection() {
  return (
    <section id="faq" className="mt-24 sm:mt-32 scroll-mt-12">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/5 text-[#5a625b] text-[11px] font-mono uppercase tracking-[0.15em] mb-4">
        <span className="w-1.5 h-1.5 rounded-full bg-[#c5eb35]" />
        04 / Questions
      </div>
      <h2
        style={{ fontFamily: "var(--font-instrument), Georgia, serif" }}
        className="text-4xl sm:text-6xl text-[#141b16] font-normal tracking-[-0.02em] leading-[1.05]"
      >
        Quick <span className="italic font-normal">answers</span>.
      </h2>

      <div className="mt-10 border-t border-black/10">
        {faqs.map((faq) => (
          <details
            key={faq.question}
            className="group border-b border-black/10"
          >
            <summary className="flex items-center justify-between gap-6 py-5 sm:py-6 list-none [&::-webkit-details-marker]:hidden">
              <h3 className="font-sans text-base sm:text-lg md:text-xl font-semibold tracking-tight text-[#141b16]">
                {faq.question}
              </h3>
              <ChevronDown className="w-5 h-5 shrink-0 text-[#5a625b] transition-transform duration-300 group-open:rotate-180" />
            </summary>
            <p className="pb-6 max-w-3xl font-sans text-sm sm:text-[15px] leading-relaxed text-[#4e5550]">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
