/**
 * Who may see `/admin` (ADR-0050, ported from Goldiam House Desk): one owner, one e-mail, one password, from
 * env. Pages call `requireAdmin()`; `/api/admin/*` calls `assertAdmin(req)`.
 * Server-only.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { z } from "zod";

import { getServerEnv } from "@/env";
import { ApiError } from "@/lib/api";

import { ADMIN_COOKIE, verifySessionToken } from "./session";

export interface AdminConfig {
  /** The shared sign-in name (any username or an e-mail), lower-cased. */
  username: string;
  passwordHash: string;
  secret: string;
}

const configSchema = z.object({
  username: z.string().min(3).max(200).transform((name) => name.toLowerCase()),
  passwordHash: z.string().startsWith("scrypt:"),
  secret: z.string().min(32),
});

/**
 * Null until all three env vars are set and valid: `/admin` then says it is
 * not set up, and lets no one in. A bad value is logged, never thrown.
 */
export function getAdminConfig(): AdminConfig | null {
  const env = getServerEnv();
  const raw = {
    username: env.ADMIN_USERNAME?.trim(),
    passwordHash: env.ADMIN_PASSWORD_HASH?.trim(),
    secret: env.ADMIN_SESSION_SECRET?.trim(),
  };
  if (!raw.username && !raw.passwordHash && !raw.secret) return null;
  const parsed = configSchema.safeParse(raw);
  if (!parsed.success) {
    console.error(
      "[admin] sign-in not set up:",
      parsed.error.issues.map((issue) => issue.path.join(".")).join(", "),
    );
    return null;
  }
  return parsed.data;
}

const sessionFrom = (token: string | undefined): string | null => {
  const config = getAdminConfig();
  return config ? verifySessionToken(token, config.secret, config.username) : null;
};

/** The signed-in owner's e-mail, or null. */
export async function getAdminSession(): Promise<string | null> {
  const jar = await cookies();
  return sessionFrom(jar.get(ADMIN_COOKIE)?.value);
}

/** For admin pages: the owner's e-mail, or a redirect to the sign-in page. */
export async function requireAdmin(): Promise<string> {
  const email = await getAdminSession();
  if (!email) redirect("/admin/login");
  return email;
}

/** For `/api/admin/*`: throws 401 unless the request carries the owner's session. */
export function assertAdmin(req: NextRequest): string {
  const email = sessionFrom(req.cookies.get(ADMIN_COOKIE)?.value);
  if (!email) throw new ApiError(401, "unauthorized", "Please sign in again.");
  return email;
}

/** The caller's address, as Vercel's edge reports it. */
export const clientIp = (req: NextRequest): string =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  req.headers.get("x-real-ip") ||
  "unknown";
