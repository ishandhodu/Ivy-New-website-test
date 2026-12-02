/**
 * Ivy Desk e-mail over Resend (ADR-0050). Server-only.
 *
 * - Alerts: a short e-mail to the founders on every new lead, plus the daily digest.
 * - Replies: sent from `DESK_FROM_EMAIL` with `Reply-To: lead+<leadId>@<DESK_REPLY_DOMAIN>`,
 *   so the client's answer comes back through Resend's inbound webhook and lands
 *   on the right lead's thread (`threading.ts`).
 *
 * Every function is null-safe: with no Resend key the desk works and simply
 * sends nothing.
 */
import { Resend } from "resend";

import { getServerEnv } from "@/env";

let client: Resend | undefined;

export function getResend(): Resend | null {
  const key = getServerEnv().RESEND_API_KEY;
  if (!key) return null;
  client ??= new Resend(key);
  return client;
}

export interface MailConfig {
  from: string;
  replyDomain: string | null;
  alertTo: string[];
}

export function getMailConfig(): MailConfig | null {
  const env = getServerEnv();
  if (!env.RESEND_API_KEY || !env.DESK_FROM_EMAIL) return null;
  return {
    from: env.DESK_FROM_EMAIL,
    replyDomain: env.DESK_REPLY_DOMAIN?.toLowerCase() ?? null,
    alertTo: (env.DESK_ALERT_EMAILS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

/** The address a client's reply should go to so it threads onto this lead. */
export const replyAddressFor = (leadId: string, domain: string): string => `lead+${leadId}@${domain}`;

/** The bare address inside `"Name" <a@b.c>`, lower-cased. */
export const bareAddress = (value: string): string =>
  (value.match(/<([^>]+)>/)?.[1] ?? value).trim().toLowerCase();

export interface OutgoingMail {
  to: string | string[];
  subject: string;
  text: string;
  replyTo?: string;
}

/** Sends one e-mail. Returns Resend's id, or null when mail is off or it failed (logged). */
export async function sendMail(mail: OutgoingMail): Promise<string | null> {
  const resend = getResend();
  const config = getMailConfig();
  if (!resend || !config) return null;
  try {
    const { data, error } = await resend.emails.send({
      from: config.from,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      replyTo: mail.replyTo,
    });
    if (error) {
      console.error("[mail] not sent:", error.message);
      return null;
    }
    return data?.id ?? null;
  } catch (error) {
    console.error("[mail] send failed:", error instanceof Error ? error.message : "unknown error");
    return null;
  }
}

/** Mail to the founders' inboxes (alerts, digest). Never throws. */
export async function mailFounders(subject: string, text: string): Promise<string | null> {
  const config = getMailConfig();
  if (!config || config.alertTo.length === 0) return null;
  return sendMail({ to: config.alertTo, subject, text });
}
