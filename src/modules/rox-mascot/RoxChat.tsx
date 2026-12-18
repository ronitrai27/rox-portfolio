"use client";

import {
  CheckCircle2,
  CircleAlert,
  Clock3,
  Coins,
  GripHorizontal,
  Loader2,
  Mic,
  RotateCcw,
  Send,
  Wrench,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { type FormEvent, type Ref, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { RoxyReplyStats } from "@/lib/roxy-agent/roxy-stats";
import type {
  RoxyMessage,
  useRoxyAgent,
} from "@/modules/roxy-agent/use-roxy-agent";
import type { RoxMood } from "./rox-engine";
import {
  MessageArt,
  ProfileArt,
  ProjectsArt,
  ResumeArt,
  StackArt,
} from "./rox-iso-art";

const SUGGESTIONS = [
  {
    label: "Who is ROX?",
    hint: "Background, role and what he's building now",
    prompt: "Who is Ronit Rai (ROX) and what is his background?",
    Art: ProfileArt,
  },
  {
    label: "Top projects",
    hint: "What he shipped",
    prompt: "Tell me about ROX's top projects and the results they got.",
    Art: ProjectsArt,
  },
  {
    label: "Tech stack",
    hint: "Tools he's best at",
    prompt: "What is ROX's core technical stack and engineering expertise?",
    Art: StackArt,
  },
  {
    label: "Get his resume",
    hint: "Sent to your inbox",
    prompt:
      "Can you send ROX's complete portfolio details, resume, and links to my email?",
    Art: ResumeArt,
  },
  {
    label: "Leave a message",
    hint: "Goes straight to Ronit",
    prompt: "I would like to send a project inquiry / message to Ronit Rai.",
    Art: MessageArt,
  },
];

const STATUS: Record<RoxMood, string> = {
  listening: "Online",
  reading: "Online",
  thinking: "Thinking...",
  talking: "Typing...",
};

const ICON_BUTTON =
  "flex size-8 cursor-pointer items-center justify-center rounded-full bg-neutral-100 text-neutral-700 transition-colors hover:bg-neutral-200";

interface RoxChatProps {
  agent: ReturnType<typeof useRoxyAgent>;
  isOpen: boolean;
  mood: RoxMood;
  onClose: () => void;
  onTyping: (isTyping: boolean) => void;
  panelRef: Ref<HTMLElement>;
}

/**
 * The chat, as a dialog in the middle of the screen that can be dragged around
 * by its header. The room kept free above it is for Rox, who sits on top.
 */
export default function RoxChat({ isOpen, ...props }: RoxChatProps) {
  const boundsRef = useRef<HTMLDivElement>(null);

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] flex px-3 pt-36 pb-5 sm:pt-40">
      <div
        ref={boundsRef}
        className="flex min-h-0 min-w-0 flex-1 items-center justify-center"
      >
        <AnimatePresence>
          {isOpen && <ChatPanel {...props} boundsRef={boundsRef} />}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ChatPanel({
  agent,
  mood,
  onClose,
  onTyping,
  panelRef,
  boundsRef,
}: Omit<RoxChatProps, "isOpen"> & {
  boundsRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { messages, isStreaming, sendMessage, clear } = agent;
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const drag = useDragControls();

  // biome-ignore lint/correctness/useExhaustiveDependencies: new messages are what moves the end of the list
  useEffect(() => {
    const list = scrollRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  useEffect(() => {
    // On touch screens focusing would throw the keyboard over the chat
    if (window.matchMedia("(pointer: fine)").matches) {
      inputRef.current?.focus({ preventScroll: true });
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    onTyping(input.trim() !== "");
    return () => onTyping(false);
  }, [input, onTyping]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || isStreaming) return;
    setInput("");
    sendMessage(text);
  };

  return (
    <motion.section
      ref={panelRef}
      role="dialog"
      aria-label="Chat with Rox's AI assistant"
      drag
      dragControls={drag}
      dragListener={false}
      dragConstraints={boundsRef}
      dragElastic={0.06}
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ type: "spring", damping: 26, stiffness: 320 }}
      className="pointer-events-auto flex h-full max-h-[600px] w-full max-w-[460px] flex-col overflow-hidden rounded-3xl border border-black/10 bg-white text-black shadow-[0_30px_90px_rgba(0,0,0,0.32)]"
    >
      <header
        onPointerDown={(event) => drag.start(event)}
        className="relative flex touch-none select-none items-center justify-between border-black/8 border-b bg-[linear-gradient(180deg,#f7f9f1,#fff)] px-4 pt-5 pb-3.5 sm:px-5"
      >
        <GripHorizontal
          aria-hidden="true"
          className="absolute top-1 left-1/2 size-4 -translate-x-1/2 text-neutral-300"
        />
        <div className="flex items-center gap-3">
          <div className="relative size-10 shrink-0 rounded-full bg-[#123826] p-0.5 ring-2 ring-[#c5eb35]/60">
            {/* biome-ignore lint/performance/noImgElement: a 40px avatar needs no optimiser */}
            <img
              src="/rox_circle.png"
              alt=""
              className="size-full rounded-full object-cover"
            />
            <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-white bg-[#9fc41f]" />
          </div>
          <div>
            <h2 className="font-sans font-semibold text-neutral-900 text-sm tracking-tight sm:text-base">
              Ask me anything
            </h2>
            <p className="flex items-center gap-1.5 font-sans text-[11px] text-neutral-500">
              ROX's AI assistant
              <span className="text-neutral-300">·</span>
              <span
                className={
                  mood === "thinking" || mood === "talking"
                    ? "text-[#6f8f0c]"
                    : undefined
                }
              >
                {STATUS[mood]}
              </span>
            </p>
          </div>
        </div>
        {/* Pressing a button must not start a drag */}
        <div
          className="flex items-center gap-1.5"
          onPointerDown={(event) => event.stopPropagation()}
        >
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clear}
              className={ICON_BUTTON}
              title="Clear chat"
              aria-label="Clear chat"
            >
              <RotateCcw className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className={ICON_BUTTON}
            aria-label="Close chat"
          >
            <X className="size-4" />
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        aria-live="polite"
        className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain rounded-sm  p-3 font-sans text-xs sm:p-4 sm:text-sm"
      >
        {messages.length === 0 ? (
          <Suggestions onPick={sendMessage} />
        ) : (
          messages.map((message) => (
            <Message
              key={message.id}
              message={message}
              isStreaming={isStreaming}
            />
          ))
        )}
      </div>

      <form
        onSubmit={submit}
        className="flex items-center gap-2 border-black/8 border-t bg-neutral-50/50 p-2.5 sm:p-4"
      >
        <div className="relative flex min-w-0 flex-1 items-center">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask anything..."
            aria-label="Your message"
            className="w-full min-w-0 rounded-md! border border-black/10 bg-white py-2 pr-10 pl-3.5 text-base text-neutral-900 transition-all placeholder:text-neutral-600 focus:border-[#c5eb35] focus:outline-hidden focus:ring-1 focus:ring-[#c5eb35] sm:py-2.5 sm:text-sm"
          />
          <button
            type="button"
            onClick={() =>
              setInput("Tell me about ROX's tech stack and experience!")
            }
            className="absolute right-2.5 cursor-pointer p-1 text-neutral-400 transition-colors hover:text-neutral-800"
            title="Suggestion"
            aria-label="Suggest a question"
          >
            <Mic className="size-4" />
          </button>
        </div>
        <button
          type="submit"
          disabled={!input.trim() || isStreaming}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#c5eb35] text-[#141b16] shadow-xs transition-all hover:bg-[#b5e024] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          {isStreaming ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
        </button>
      </form>
    </motion.section>
  );
}

function Message({
  message,
  isStreaming,
}: {
  message: RoxyMessage;
  isStreaming: boolean;
}) {
  if (message.role === "user") {
    return (
      <div className="ml-auto w-fit max-w-[84%] rounded-2xl rounded-br-xs bg-[#c5eb35] px-3.5 py-2.5 font-medium text-[#141b16] leading-relaxed shadow-2xs">
        {message.text}
      </div>
    );
  }

  if (message.role === "tool") {
    if (message.toolStatus === "running") {
      return (
        <div className="flex items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-50/80 p-2.5 font-medium text-amber-900 text-xs">
          <Loader2 className="size-3.5 shrink-0 animate-spin text-amber-600" />
          {message.toolName === "contactRoxy"
            ? "Sending your message to Ronit's inbox..."
            : "Emailing ROX's resume and links to you..."}
        </div>
      );
    }
    const failed = message.toolOutput?.success === false;
    return (
      <div className="flex flex-col items-start gap-1">
        <div
          className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs leading-relaxed ${
            failed
              ? "border-rose-200 bg-rose-50/80 text-rose-900"
              : "border-emerald-300/70 bg-emerald-50/80 text-emerald-900"
          }`}
        >
          {failed ? (
            <CircleAlert className="mt-0.5 size-3.5 shrink-0 text-rose-500" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
          )}
          {message.toolOutput?.message || "Done."}
        </div>
        {message.stats && (
          <ReplyStats stats={message.stats} tools={message.tools} />
        )}
      </div>
    );
  }

  if (!message.text && !isStreaming && !message.stats) return null;
  return (
    <div className="flex flex-col items-start gap-1">
      {(message.text || isStreaming) && (
        <div className="w-fit max-w-[88%] rounded-2xl rounded-bl-xs border border-black/5 bg-white px-3.5 py-2.5 text-neutral-800 leading-relaxed shadow-[0_2px_10px_rgba(18,56,38,0.06)] sm:text-[13px]">
          {message.text ? (
            <div className="[&_a]:text-emerald-700 [&_a]:underline [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:pl-4 [&_p:last-child]:mb-0 [&_p]:mb-2 [&_strong]:font-semibold [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-4">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.text}
              </ReactMarkdown>
            </div>
          ) : message.activity ? (
            <div className="flex items-center gap-2 py-0.5 text-neutral-500 text-xs">
              <Loader2 className="size-3.5 animate-spin text-[#8fae16]" />
              {message.activity}...
            </div>
          ) : (
            <div className="flex items-center gap-1.5 py-1">
              <span className="size-1.5 animate-bounce rounded-full bg-neutral-400" />
              <span className="size-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:0.15s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-neutral-400 [animation-delay:0.3s]" />
            </div>
          )}
        </div>
      )}
      {message.stats && (
          <ReplyStats stats={message.stats} tools={message.tools} />
        )}
    </div>
  );
}

const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const TOOL_LABELS: Record<string, string> = {
  readProfile: "Read profile",
  contactRoxy: "Sent message",
  sendRoxyDetails: "Emailed resume",
};

/** Model, tokens spent, time taken and tools used, under a finished reply. */
function ReplyStats({
  stats,
  tools,
}: {
  stats: RoxyReplyStats;
  tools?: string[];
}) {
  const seconds = stats.durationMs / 1000;
  const detail = [
    `${stats.inputTokens.toLocaleString()} in`,
    `${stats.outputTokens.toLocaleString()} out`,
    stats.reasoningTokens
      ? `${stats.reasoningTokens.toLocaleString()} reasoning`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div
      className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pl-1 font-mono text-[10px] text-black"
      title={`Tokens: ${detail}`}
    >
      <span className="flex items-center gap-1">
        <Coins className="size-3" />
        {compact.format(stats.totalTokens)} tokens
      </span>
      <span className="flex items-center gap-1">
        <Clock3 className="size-3" />
        {seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)}s
      </span>
      {tools?.map((tool) => (
        <span
          key={tool}
          title={`Tool used: ${tool}`}
          className="flex items-center gap-1 rounded-full bg-[#c5eb35]/40 px-1.5 py-0.5"
        >
          <Wrench className="size-3" />
          {TOOL_LABELS[tool] ?? tool}
        </span>
      ))}
    </div>
  );
}

/** The starter questions, each with a small isometric picture. */
function Suggestions({ onPick }: { onPick: (prompt: string) => void }) {
  const [first, ...rest] = SUGGESTIONS;
  const card =
    "group relative flex cursor-pointer overflow-hidden rounded-2xl border border-black/6 bg-[linear-gradient(160deg,#ffffff,#f3f5ee)] text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#c5eb35] hover:shadow-[0_10px_24px_rgba(18,56,38,0.12)]";
  return (
    <div className="space-y-3 py-1">
      <p className="px-1 text-neutral-600 text-xs leading-relaxed sm:text-[13px]">
        Hey! I know ROX's work inside out. Pick a topic or ask your own
        question.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onPick(first.prompt)}
          className={`${card} col-span-2 items-center gap-3 p-3`}
        >
          <span className="flex h-16 w-20 shrink-0 items-center justify-center">
            <first.Art />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold text-neutral-900 text-sm">
              {first.label}
            </span>
            <span className="block text-neutral-500 text-xs">{first.hint}</span>
          </span>
        </button>
        {rest.map(({ label, hint, prompt, Art }) => (
          <button
            key={label}
            type="button"
            onClick={() => onPick(prompt)}
            className={`${card} flex-col items-start gap-1.5 p-3`}
          >
            <span className="flex h-14 w-full items-center justify-center">
              <Art />
            </span>
            <span className="font-semibold text-neutral-900 text-xs sm:text-[13px]">
              {label}
            </span>
            <span className="-mt-1 text-[11px] text-neutral-500">{hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
