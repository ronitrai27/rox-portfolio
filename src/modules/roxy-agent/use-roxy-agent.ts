// src/modules/roxy-agent/use-roxy-agent.ts
"use client";

import { useCallback, useRef, useState } from "react";
import type { RoxyReplyStats } from "@/lib/roxy-agent/roxy-stats";
import { streamRoxyAgent } from "./roxy-stream";

export interface RoxyMessage {
  id: string;
  role: "user" | "assistant" | "tool";
  text: string;
  toolName?: string;
  toolStatus?: "running" | "done";
  toolOutput?: { message?: string } & Record<string, unknown>;
  /** Something quiet the agent is doing for this bubble, like reading the profile. */
  activity?: string;
  /** Tokens, model and time, on the last message of a finished reply. */
  stats?: RoxyReplyStats;
  /** Tools the agent used for this reply, in order, on its last message. */
  tools?: string[];
}

export interface RoxyToolStatus {
  toolName: string;
  status: "running" | "done";
  output?: unknown;
}

/** Tools that only gather context: shown inside the reply, not as a card. */
const QUIET_TOOLS: Record<string, string> = {
  readProfile: "Reading ROX's profile",
};

let nextId = 0;
const newId = (prefix: string) => `${prefix}-${Date.now()}-${++nextId}`;

export function useRoxyAgent() {
  const [messages, setMessages] = useState<RoxyMessage[]>([]);
  const [toolStatus, setToolStatus] = useState<RoxyToolStatus | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setToolStatus(null);
  }, []);

  const clear = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setMessages([]);
    setIsStreaming(false);
    setToolStatus(null);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim()) return;

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const userMsg: RoxyMessage = { id: newId("user"), role: "user", text };
      // The bubble that text goes into; after a visible tool card a new one starts
      let bubbleId: string | null = newId("assistant");
      const firstBubble = bubbleId;
      setMessages((prev) => [
        ...prev,
        userMsg,
        { id: firstBubble, role: "assistant", text: "" },
      ]);
      setIsStreaming(true);
      setToolStatus(null);
      const toolsUsed: string[] = [];

      const history = [...messages, userMsg]
        .filter((m) => (m.role === "user" || m.role === "assistant") && m.text)
        .map((m) => ({
          id: m.id,
          role: m.role,
          parts: [{ type: "text", text: m.text }],
        }));

      const patchBubble = (patch: (m: RoxyMessage) => RoxyMessage) => {
        if (!bubbleId) {
          const id = newId("assistant");
          bubbleId = id;
          setMessages((prev) => [
            ...prev,
            patch({ id, role: "assistant", text: "" }),
          ]);
          return;
        }
        const id = bubbleId;
        setMessages((prev) => prev.map((m) => (m.id === id ? patch(m) : m)));
      };

      const finish = () => {
        setIsStreaming(false);
        setToolStatus(null);
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      };

      const fail = (err: unknown) => {
        const error = err as Error | undefined;
        if (error?.name !== "AbortError") {
          console.error("[Agent] Stream error:", err);
          patchBubble((m) => ({
            ...m,
            activity: undefined,
            text: `⚠️ ${error?.message || "Something went wrong. Please try again."}`,
          }));
        }
        finish();
      };

      try {
        await streamRoxyAgent(
          { messages: history },
          {
            onText: (delta) =>
              patchBubble((m) => ({
                ...m,
                activity: undefined,
                text: m.text + delta,
              })),
            onToolStart: (toolName) => {
              if (!toolsUsed.includes(toolName)) toolsUsed.push(toolName);
              setToolStatus({ toolName, status: "running" });
              const quiet = QUIET_TOOLS[toolName];
              if (quiet) {
                patchBubble((m) => ({ ...m, activity: quiet }));
                return;
              }
              // An empty bubble before the card would only show typing dots
              const emptyId = bubbleId;
              bubbleId = null;
              setMessages((prev) => [
                ...prev.filter((m) => !(m.id === emptyId && !m.text)),
                {
                  id: newId("tool"),
                  role: "tool",
                  text: "",
                  toolName,
                  toolStatus: "running",
                },
              ]);
            },
            onToolDone: (toolName, output) => {
              setToolStatus({ toolName, status: "done", output });
              if (QUIET_TOOLS[toolName]) return;
              setMessages((prev) =>
                prev.map((m) =>
                  m.role === "tool" &&
                  m.toolName === toolName &&
                  m.toolStatus === "running"
                    ? {
                        ...m,
                        toolStatus: "done",
                        toolOutput: output as RoxyMessage["toolOutput"],
                      }
                    : m,
                ),
              );
            },
            onStats: (stats) =>
              setMessages((prev) => {
                // On the last message of this reply, whatever kind it is
                const last = prev.at(-1);
                if (!last || last.role === "user") return prev;
                const tools = toolsUsed.length ? [...toolsUsed] : undefined;
                return [...prev.slice(0, -1), { ...last, stats, tools }];
              }),
            onFinish: finish,
            onError: fail,
          },
          controller.signal,
        );
      } catch (err) {
        fail(err);
      }
    },
    [messages],
  );

  return { messages, toolStatus, isStreaming, sendMessage, stop, clear };
}
