import { generateAuthenticationOptions, verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";

import { clientIp, getAdminConfig } from "@/lib/admin/auth";
import {
  CHALLENGE_COOKIE,
  challengeCookieOptions,
  packChallenge,
  relyingParty,
  unpackChallenge,
} from "@/lib/admin/passkeys";
import { ADMIN_COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/admin/session";
import { isLockedOut, recordAttempt } from "@/lib/admin/throttle";
import { ApiError, handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { passkeys } from "@/lib/desk/db/schema";

/**
 * Sign in with a passkey (ADR-0050).
 *
 * - GET: a fresh challenge (the browser then asks for Face ID / Touch ID).
 * - POST: verify the signed answer against a stored passkey; on success the
 *   same session cookie as the password sign-in.
 */
const ready = () => {
  const config = getAdminConfig();
  if (!config) throw new ApiError(503, "not_configured", "The desk sign-in is not set up yet.");
  return config;
};

export const GET = handle(async (req) => {
  const config = ready();
  const { rpID } = relyingParty(req);
  const options = await generateAuthenticationOptions({ rpID, userVerification: "preferred" });
  const res = NextResponse.json({ data: options });
  res.cookies.set(CHALLENGE_COOKIE, packChallenge("login", options.challenge, config.secret), challengeCookieOptions);
  return res;
});

const bodySchema = z.object({
  response: z.custom<AuthenticationResponseJSON>(
    (v) => typeof v === "object" && v !== null && "id" in v && "response" in v,
  ),
});

export const POST = handle(async (req) => {
  const config = ready();
  const db = requireDeskDb();
  const ip = clientIp(req);
  if (await isLockedOut(db, ip)) {
    throw new ApiError(429, "locked", "Too many attempts. Please wait fifteen minutes and try again.");
  }
  const { response } = bodySchema.parse(await req.json());
  const challenge = unpackChallenge(req.cookies.get(CHALLENGE_COOKIE)?.value, "login", config.secret);
  const [key] = await db.select().from(passkeys).where(eq(passkeys.id, response.id));

  let ok = false;
  if (challenge && key) {
    const { rpID, origin } = relyingParty(req);
    try {
      const result = await verifyAuthenticationResponse({
        response,
        expectedChallenge: challenge,
        expectedOrigin: origin,
        expectedRPID: rpID,
        credential: {
          id: key.id,
          publicKey: new Uint8Array(Buffer.from(key.publicKey, "base64url")),
          counter: key.counter,
          transports: key.transports,
        },
      });
      ok = result.verified;
      if (ok) {
        await db
          .update(passkeys)
          .set({ counter: result.authenticationInfo.newCounter, lastUsedAt: new Date() })
          .where(eq(passkeys.id, key.id));
      }
    } catch (error) {
      console.warn("[passkey] sign-in refused:", error instanceof Error ? error.message : error);
    }
  }
  await recordAttempt(db, ip, ok);
  if (!ok) throw new ApiError(401, "invalid_passkey", "That passkey couldn't be verified. Try your password.");

  const res = NextResponse.json({ data: { signedIn: true } });
  res.cookies.set(ADMIN_COOKIE, createSessionToken(config.username, config.secret), sessionCookieOptions);
  res.cookies.set(CHALLENGE_COOKIE, "", { ...challengeCookieOptions, maxAge: 0 });
  return res;
});
