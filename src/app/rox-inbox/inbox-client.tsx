"use client";

import { Check, ChevronDown, Copy, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { readMessage } from "./actions";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title="Copy email"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/5 px-3 py-1 font-semibold text-[#141b16] text-xs transition hover:bg-black/10"
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function MessageBody({ id }: { id: string }) {
  const [text, setText] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const toggle = () => {
    setIsOpen((open) => !open);
    if (text === null) {
      startTransition(async () => setText(await readMessage(id)));
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        className="inline-flex cursor-pointer items-center gap-1 font-medium text-neutral-600 text-xs hover:text-[#141b16]"
      >
        {isPending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <ChevronDown
            className={`size-3.5 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        )}
        {isOpen ? "Hide message" : "Show message"}
      </button>
      {isOpen && text !== null && (
        <p className="mt-3 whitespace-pre-wrap rounded-xl border-[#c5eb35] border-l-4 bg-[#f6f6f4] px-4 py-3 text-neutral-800 text-sm leading-relaxed">
          {text}
        </p>
      )}
    </div>
  );
}
