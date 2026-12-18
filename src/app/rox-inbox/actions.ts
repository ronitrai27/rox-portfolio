"use server";

import { Resend } from "resend";

const unescape = (html: string) =>
  html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();

/** The message itself, fetched one at a time to stay under Resend's rate limit. */
export async function readMessage(id: string): Promise<string> {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { data, error } = await resend.emails.get(id);
  if (error || !data) return `Could not load: ${error?.message ?? "unknown"}`;
  const box = data.html?.match(
    /<div class="message-box">([\s\S]*?)<\/div>/,
  )?.[1];
  if (box) return unescape(box);
  return data.text?.trim() || "(empty message)";
}
