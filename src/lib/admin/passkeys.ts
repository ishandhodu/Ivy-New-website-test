/**
 * Passkeys for the shared sign-in (ADR-0050): Face ID, Touch ID or a
 * security key instead of typing the password. Free — SimpleWebAuthn, no
 * third-party service. A passkey can only be added while signed in, and each
 * one signs in as the single desk account. Server-only.
 *
 * The WebAuthn challenge rides in a short-lived HttpOnly cookie, HMAC-signed
 * with `ADMIN_SESSION_SECRET` — no table, no state between requests.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

import type { NextRequest } from "next/server";

export const CHALLENGE_COOKIE = "ivy_desk_challenge";
const CHALLENGE_SECONDS = 5 * 60;

/** The site the passkey belongs to: the request's own host and origin. */
export const relyingParty = (req: NextRequest): { rpID: string; origin: string } => {
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") ?? url.host;
  const proto = req.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return { rpID: host.split(":")[0], origin: `${proto}://${host}` };
};

const sign = (value: string, secret: string) =>
  createHmac("sha256", secret).update(`challenge:${value}`).digest("base64url");

/** `<purpose>.<challenge>.<exp>.<sig>` — purpose stops a sign-in challenge registering a key. */
export const packChallenge = (
  purpose: "register" | "login",
  challenge: string,
  secret: string,
  now = Date.now(),
): string => {
  const body = `${purpose}.${challenge}.${Math.floor(now / 1000) + CHALLENGE_SECONDS}`;
  return `${body}.${sign(body, secret)}`;
};

export const unpackChallenge = (
  cookie: string | undefined,
  purpose: "register" | "login",
  secret: string,
  now = Date.now(),
): string | null => {
  if (!cookie) return null;
  const parts = cookie.split(".");
  if (parts.length !== 4) return null;
  const [kind, challenge, exp, sig] = parts;
  const expected = Buffer.from(sign(`${kind}.${challenge}.${exp}`, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (kind !== purpose || Number(exp) * 1000 <= now) return null;
  return challenge;
};

export const challengeCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/admin",
  maxAge: CHALLENGE_SECONDS,
} as const;
