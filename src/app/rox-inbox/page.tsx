import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import { getDb } from "@/db";
import { contactMessages } from "@/db/schema";
import { CopyButton } from "./copy-button";

// Unlisted: no links point here, and search engines are told to stay out
export const metadata: Metadata = {
  title: "Inbox",
  robots: { index: false, follow: false, nocache: true },
};

// Always fresh from the database
export const dynamic = "force-dynamic";

async function loadMessages() {
  try {
    const rows = await getDb()
      .select()
      .from(contactMessages)
      .orderBy(desc(contactMessages.createdAt));
    return { rows };
  } catch (error) {
    return {
      rows: [],
      error: error instanceof Error ? error.message : "Could not load",
    };
  }
}

export default async function InboxPage() {
  const { rows, error } = await loadMessages();
  const emails = [...new Set(rows.map((row) => row.email))];

  return (
    <main className="min-h-screen bg-[#fafafa] px-5 py-10 font-sans text-[#141b16] sm:px-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-medium font-serif text-5xl">Inbox</h1>
            <p className="mt-2 text-neutral-600 text-sm">
              {rows.length} message{rows.length === 1 ? "" : "s"} from{" "}
              {emails.length} {emails.length === 1 ? "person" : "people"}
            </p>
          </div>
          {emails.length > 0 && (
            <CopyButton text={emails.join(", ")} label="Copy all emails" />
          )}
        </header>

        {error && (
          <p className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-red-700 text-sm">
            {error}
          </p>
        )}

        {rows.length === 0 && !error ? (
          <p className="text-neutral-500 text-sm">No messages yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map((row) => (
              <li
                key={row.id}
                className="rounded-2xl border border-black/8 bg-white p-5 shadow-[0_6px_20px_rgba(0,0,0,0.04)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    {row.name && (
                      <p className="font-semibold text-base">{row.name}</p>
                    )}
                    <a
                      href={`mailto:${row.email}`}
                      className="break-all text-[#123826] text-sm underline-offset-2 hover:underline"
                    >
                      {row.email}
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <time
                      dateTime={row.createdAt.toISOString()}
                      className="text-neutral-500 text-xs"
                    >
                      {row.createdAt.toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Kolkata",
                      })}
                    </time>
                    <CopyButton text={row.email} />
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap rounded-xl border-[#c5eb35] border-l-4 bg-[#f6f6f4] px-4 py-3 text-neutral-800 text-sm leading-relaxed">
                  {row.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
