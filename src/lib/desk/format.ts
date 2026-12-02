/**
 * Ivy Desk display helpers (ADR-0050): money, dates and "3h ago". The desk
 * runs on Boston time — the founders' day. Pure, safe on server and client.
 */
export const DESK_TIME_ZONE = "America/New_York";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

/** "$12,500", or "—" for no value. */
export const formatMoney = (value: number | null | undefined): string =>
  value === null || value === undefined ? "—" : money.format(value);

/** "$12.5K" for tight spots (column totals, tiles). */
export const formatMoneyCompact = (value: number): string => compact.format(value);

const toDate = (d: Date | string): Date => (d instanceof Date ? d : new Date(d));

/** "Dec 2", "Dec 2, 2025" outside this year. */
export const formatDay = (d: Date | string, now = new Date()): string => {
  const date = toDate(d);
  const sameYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString("en-US", {
    timeZone: DESK_TIME_ZONE,
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
};

/** "Dec 2, 3:40 PM". */
export const formatDateTime = (d: Date | string): string =>
  toDate(d).toLocaleString("en-US", {
    timeZone: DESK_TIME_ZONE,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** "just now", "12m ago", "3h ago", "2d ago", then the date. Future: "in 3h". */
export const relativeTime = (d: Date | string, now = new Date()): string => {
  const diff = now.getTime() - toDate(d).getTime();
  const future = diff < 0;
  const mins = Math.round(Math.abs(diff) / 60_000);
  const say = (s: string) => (future ? `in ${s}` : `${s} ago`);
  if (mins < 1) return "just now";
  if (mins < 60) return say(`${mins}m`);
  const hours = Math.round(mins / 60);
  if (hours < 24) return say(`${hours}h`);
  const days = Math.round(hours / 24);
  if (days < 7) return say(`${days}d`);
  return formatDay(d, now);
};

/** `YYYY-MM-DDTHH:mm` for a `datetime-local` input, in the browser's zone. */
export const toLocalInput = (d: Date | string | null | undefined): string => {
  if (!d) return "";
  const date = toDate(d);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** "4.2 h" / "35 min" for response times. */
export const formatHours = (hours: number | null): string => {
  if (hours === null) return "—";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${hours.toFixed(1)} h`;
  return `${Math.round(hours / 24)} d`;
};

/** First letters of the first two words: "AM". */
export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
