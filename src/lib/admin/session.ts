/**
 * The owner's session (ADR-0050, ported from Goldiam House Desk): an HMAC-signed cookie, `<payload>.<signature>`,
 * holding who and until when. Stateless — nothing to store, and changing
 * `ADMIN_SESSION_SECRET` signs everyone out. Server-only.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

export const ADMIN_COOKIE = "ivy_desk";
/** Two weeks: the owner checks from a phone, and should not sign in daily. */
export const SESSION_SECONDS = 60 * 60 * 24 * 14;

const payloadSchema = z.object({ sub: z.string(), exp: z.number() });

const sign = (payload: string, secret: string) =>
  createHmac("sha256", secret).update(payload).digest("base64url");

export function createSessionToken(
  email: string,
  secret: string,
  now = Date.now(),
): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: email, exp: Math.floor(now / 1000) + SESSION_SECONDS }),
  ).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

/** The signed-in e-mail, or null for a missing, forged, expired or foreign token. */
export function verifySessionToken(
  token: string | undefined,
  secret: string,
  expectedEmail: string,
  now = Date.now(),
): string | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return null;
  }
  try {
    const parsed = payloadSchema.safeParse(
      JSON.parse(Buffer.from(payload, "base64url").toString("utf8")),
    );
    if (!parsed.success) return null;
    const { sub, exp } = parsed.data;
    // A new owner e-mail signs the old one out.
    if (sub !== expectedEmail || exp * 1000 <= now) return null;
    return sub;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_SECONDS,
} as const;
