/** What the agent route reports about one reply; shown under it in the chat. */
export interface RoxyReplyStats {
  model: string;
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  /** Server time from request to the last token. */
  durationMs: number;
}
