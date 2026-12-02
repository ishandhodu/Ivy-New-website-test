import { generateRegistrationOptions, verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { NextResponse } from "next/server";
import { z } from "zod";

import { assertAdmin, getAdminConfig } from "@/lib/admin/auth";
import { DESK_NAME } from "@/lib/admin/paths";
import {
  CHALLENGE_COOKIE,
  challengeCookieOptions,
  packChallenge,
  relyingParty,
  unpackChallenge,
} from "@/lib/admin/passkeys";
import { ApiError, handle } from "@/lib/api";
import { requireDeskDb } from "@/lib/desk/db/client";
import { passkeys } from "@/lib/desk/db/schema";

/**
 * Add a passkey to the signed-in desk (ADR-0050).
 *
 * - GET: registration options (excluding keys already stored).
 * - POST: verify the new credential and store it under a label.
 */
export const GET = handle(async (req) => {
  assertAdmin(req);
  const config = getAdminConfig();
  if (!config) throw new ApiError(503, "not_configured", "The desk sign-in is not set up yet.");
  const db = requireDeskDb();
  const existing = await db.select({ id: passkeys.id, transports: passkeys.transports }).from(passkeys);
  const { rpID } = relyingParty(req);
  const options = await generateRegistrationOptions({
    rpName: DESK_NAME,
    rpID,
    userName: config.username,
    userDisplayName: DESK_NAME,
    // One account: the same user handle on every device.
    userID: new TextEncoder().encode("ivy-desk"),
    attestationType: "none",
    excludeCredentials: existing.map((k) => ({ id: k.id, transports: k.transports })),
    authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
  });
  const res = NextResponse.json({ data: options });
  res.cookies.set(CHALLENGE_COOKIE, packChallenge("register", options.challenge, config.secret), challengeCookieOptions);
  return res;
});

const bodySchema = z.object({
  label: z.string().trim().min(1).max(60),
  response: z.custom<RegistrationResponseJSON>(
    (v) => typeof v === "object" && v !== null && "id" in v && "response" in v,
  ),
});

export const POST = handle(async (req) => {
  assertAdmin(req);
  const config = getAdminConfig();
  if (!config) throw new ApiError(503, "not_configured", "The desk sign-in is not set up yet.");
  const db = requireDeskDb();
  const { label, response } = bodySchema.parse(await req.json());
  const challenge = unpackChallenge(req.cookies.get(CHALLENGE_COOKIE)?.value, "register", config.secret);
  if (!challenge) throw new ApiError(400, "expired", "That took too long — please try again.");

  const { rpID, origin } = relyingParty(req);
  const result = await verifyRegistrationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
  }).catch(() => null);
  if (!result?.verified) throw new ApiError(400, "not_verified", "This device's passkey couldn't be verified.");

  const { credential } = result.registrationInfo;
  await db.insert(passkeys).values({
    id: credential.id,
    publicKey: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: credential.transports ?? [],
    label,
  });
  const res = NextResponse.json({ data: { id: credential.id, label } });
  res.cookies.set(CHALLENGE_COOKIE, "", { ...challengeCookieOptions, maxAge: 0 });
  return res;
});
