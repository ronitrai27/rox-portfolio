"use client";

import dynamic from "next/dynamic";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useRoxyAgent } from "@/modules/roxy-agent/use-roxy-agent";
import type { RoxMood } from "./rox-engine";

const RoxChat = dynamic(() => import("./RoxChat"), { ssr: false });

interface RoxContextValue {
  /** Id of the mascot that opened the chat, or null while it is closed. */
  ownerId: string | null;
  openChat: (id: string) => void;
  /** Closes the chat if it belongs to this mascot. */
  releaseChat: (id: string) => void;
  mood: RoxMood;
  /** The dialog he sits on, while it is open. */
  panel: HTMLElement | null;
  /** Click-through layer above the dialog. */
  stage: HTMLElement | null;
}

const RoxContext = createContext<RoxContextValue | null>(null);

export function useRox() {
  const value = useContext(RoxContext);
  if (!value) throw new Error("useRox must be used inside RoxProvider");
  return value;
}

/**
 * Holds the one conversation of the site, so that every mascot opens the same
 * chat and it survives moving between pages.
 */
export default function RoxProvider({ children }: { children: ReactNode }) {
  const agent = useRoxyAgent();
  const { messages, toolStatus, isStreaming } = agent;
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [hasOpened, setHasOpened] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  const [stage, setStage] = useState<HTMLElement | null>(null);

  const openChat = useCallback((id: string) => {
    setHasOpened(true);
    setOwnerId(id);
  }, []);
  const releaseChat = useCallback(
    (id: string) => setOwnerId((owner) => (owner === id ? null : owner)),
    [],
  );
  const close = useCallback(() => setOwnerId(null), []);

  // Words are coming in only while the newest bubble is a reply with text
  const last = messages.at(-1);
  const isWorking =
    last?.role !== "assistant" ||
    !last.text ||
    toolStatus?.status === "running";
  let mood: RoxMood = isTyping ? "reading" : "listening";
  if (isStreaming) mood = isWorking ? "thinking" : "talking";

  const value = useMemo(
    () => ({ ownerId, openChat, releaseChat, mood, panel, stage }),
    [ownerId, openChat, releaseChat, mood, panel, stage],
  );

  return (
    <RoxContext.Provider value={value}>
      {children}
      {hasOpened && (
        <RoxChat
          agent={agent}
          isOpen={ownerId !== null}
          mood={mood}
          onClose={close}
          onTyping={setIsTyping}
          panelRef={setPanel}
        />
      )}
      <div
        ref={setStage}
        className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      />
    </RoxContext.Provider>
  );
}
