import { NextResponse } from "next/server";
import { z } from "zod";

import { clientIp, getAdminConfig } from "@/lib/admin/auth";
import { verifyPassword } from "@/lib/admin/password";
import {
  ADMIN_COOKIE,
  createSessionToken,
  sessionCookieOptions,
} from "@/lib/admin/session";
import { isLockedOut, recordAttempt } from "@/lib/admin/throttle";
import { ApiError, handle } from "@/lib/api";
import { isBotRequest } from "@/lib/botid/server";
import { getDeskDb } from "@/lib/desk/db/client";

/**
 * A founder signs in (POST) and out (DELETE) of `/admin` (ADR-0050). One shared
 * account from env; failures are counted in Postgres and lock an address out.
 * A sign-in BotID reads as a bot is refused before any of that:
 * 403, no password check, no attempt recorded.
 */
const signInSchema = z.object({
  username: z.string().trim().max(200),
  password: z.string().max(200),
});

/** Run whenever the username is wrong too, so a wrong username answers as slowly as a wrong password. */
const DECOY_HASH =
  "scrypt:131072:8:1:AAAAAAAAAAAAAAAAAAAAAA:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

export const POST = handle(async (req) => {
  if (await isBotRequest("POST /api/admin/session")) {
    throw new ApiError(403, "forbidden", "This sign-in could not be verified. Please reload and try again.");
  }
  const config = getAdminConfig();
  if (!config) {
    throw new ApiError(503, "not_configured", "The admin sign-in is not set up yet.");
  }
  const { username, password } = signInSchema.parse(await req.json());
  const db = getDeskDb();
  const ip = clientIp(req);

  if (db && (await isLockedOut(db, ip))) {
    throw new ApiError(
      429,
      "locked",
      "Too many attempts. Please wait fifteen minutes and try again.",
    );
  }

  const nameOk = username.toLowerCase() === config.username;
  const passwordOk = await verifyPassword(
    password,
    nameOk ? config.passwordHash : DECOY_HASH,
  );
  const ok = nameOk && passwordOk;
  if (db) await recordAttempt(db, ip, ok);
  if (!ok) {
    throw new ApiError(401, "invalid_credentials", "That username and password don't match.");
  }

  const res = NextResponse.json({ data: { signedIn: true } });
  res.cookies.set(ADMIN_COOKIE, createSessionToken(config.username, config.secret), sessionCookieOptions);
  return res;
});

export const DELETE = handle(async () => {
  const res = NextResponse.json({ data: { signedIn: false } });
  res.cookies.set(ADMIN_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return res;
});
