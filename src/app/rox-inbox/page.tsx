import type { Metadata } from "next";
import { Resend } from "resend";
import { CopyButton, MessageBody } from "./inbox-client";

// Unlisted: no links point here, and search engines are told to stay out
export const metadata: Metadata = {
  title: "Inbox",
  robots: { index: false, follow: false, nocache: true },
};

const SUBJECT = "Portfolio Contact:";

interface Contact {
  id: string;
  name: string | null;
  email: string;
  sentAt: string;
}

/** Every contact-form email Resend has sent, newest first. */
async function loadContacts(): Promise<{ contacts: Contact[]; error?: string }> {
  if (!process.env.RESEND_API_KEY) {
    return { contacts: [], error: "RESEND_API_KEY is not set." };
  }
  const resend = new Resend(process.env.RESEND_API_KEY);
  const contacts: Contact[] = [];
  let after: string | undefined;
  for (let page = 0; page < 5; page++) {
    const { data, error } = await resend.emails.list(
      after ? { limit: 100, after } : { limit: 100 },
    );
    if (error || !data) {
      return { contacts, error: error?.message ?? "Could not reach Resend." };
    }
    for (const mail of data.data) {
      if (!mail.subject?.startsWith(SUBJECT)) continue;
      // "Message from Name (email)" or "Message from email"
      const rest = mail.subject.replace(/^.*?Message from\s*/, "");
      const named = rest.match(/^(.*)\s+\(([^)]+)\)$/);
      contacts.push({
        id: mail.id,
        name: named ? named[1] : null,
        email: mail.reply_to?.[0] ?? (named ? named[2] : rest),
        sentAt: mail.created_at,
      });
    }
    if (!data.has_more || data.data.length === 0) break;
    after = data.data[data.data.length - 1].id;
  }
  return { contacts };
}

export default async function InboxPage() {
  const { contacts, error } = await loadContacts();
  const emails = [...new Set(contacts.map((contact) => contact.email))];

  return (
    <main className="min-h-screen bg-[#fafafa] px-5 py-10 font-sans text-[#141b16] sm:px-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-medium font-serif text-5xl">Inbox</h1>
            <p className="mt-2 text-neutral-600 text-sm">
              {contacts.length} message{contacts.length === 1 ? "" : "s"} from{" "}
              {emails.length} {emails.length === 1 ? "person" : "people"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {emails.length > 0 && <CopyButton text={emails.join(", ")} />}
          </div>
        </header>

        {error && (
          <p className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-red-700 text-sm">
            {error}
          </p>
        )}

        {contacts.length === 0 && !error ? (
          <p className="text-neutral-500 text-sm">No messages yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {contacts.map((contact) => (
              <li
                key={contact.id}
                className="rounded-2xl border border-black/8 bg-white p-5 shadow-[0_6px_20px_rgba(0,0,0,0.04)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    {contact.name && (
                      <p className="font-semibold text-base">{contact.name}</p>
                    )}
                    <a
                      href={`mailto:${contact.email}`}
                      className="break-all text-[#123826] text-sm underline-offset-2 hover:underline"
                    >
                      {contact.email}
                    </a>
                  </div>
                  <div className="flex items-center gap-3">
                    <time
                      dateTime={contact.sentAt}
                      className="text-neutral-500 text-xs"
                    >
                      {new Date(contact.sentAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: "Asia/Kolkata",
                      })}
                    </time>
                    <CopyButton text={contact.email} />
                  </div>
                </div>
                <div className="mt-3">
                  <MessageBody id={contact.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
