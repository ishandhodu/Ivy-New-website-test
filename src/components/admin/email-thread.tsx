import type { Email } from "@/lib/desk/db/schema";
import { formatDateTime } from "@/lib/desk/format";

/** The e-mail conversation as chat bubbles: theirs left, ours right. */
export const EmailThread = ({ emails }: { emails: Email[] }) => (
  <ol className="flex flex-col gap-[0.75rem]">
    {emails.map((m) => {
      const ours = m.direction === "out";
      return (
        <li key={m.id} className={`flex ${ours ? "justify-end" : "justify-start"}`}>
          <article
            aria-label={`${ours ? "Sent" : "Received"} ${formatDateTime(m.createdAt)}`}
            className={`flex max-w-[92%] flex-col gap-[0.35rem] rounded-desk px-[1rem] py-[0.75rem] sm:max-w-[80%] ${
              ours
                ? "rounded-br-[0.25rem] border border-desk-ivy-soft bg-[image:linear-gradient(135deg,var(--desk-ivy-soft),var(--desk-ocean-soft))] shadow-desk-glow"
                : "desk-glass rounded-bl-[0.25rem]"
            }`}
          >
            <header className="flex flex-wrap items-baseline justify-between gap-x-[0.75rem] text-[0.6875rem] text-desk-subtle">
              <span className="font-medium uppercase tracking-[0.12em]">{ours ? "Us" : m.fromAddress}</span>
              <time dateTime={m.createdAt.toISOString()}>{formatDateTime(m.createdAt)}</time>
            </header>
            <p className="text-[0.8125rem] font-medium text-desk-ink">{m.subject}</p>
            <p className="whitespace-pre-wrap break-words text-[0.875rem] leading-[1.55] text-desk-muted">{m.text}</p>
          </article>
        </li>
      );
    })}
  </ol>
);
