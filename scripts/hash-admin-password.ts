/**
 * Turns the owner's /admin password into the hash Vercel keeps (ADR-0050, ported from Goldiam House Desk):
 *
 *   yarn admin:hash-password          # then type the password, Enter
 *
 * Prints `scrypt:…` for ADMIN_PASSWORD_HASH. The password itself is never
 * stored anywhere.
 */
import { createInterface } from "node:readline/promises";

import { MIN_PASSWORD_LENGTH, hashPassword } from "../src/lib/admin/password";

async function main() {
  const rl = createInterface({ input: process.stdin, output: process.stderr, terminal: false });
  process.stderr.write("Password: ");
  const password = await rl.question("");
  rl.close();

  if (password.length < MIN_PASSWORD_LENGTH) {
    process.stderr.write(`\nUse at least ${MIN_PASSWORD_LENGTH} characters.\n`);
    process.exit(1);
  }
  process.stdout.write(`${await hashPassword(password)}\n`);
}

void main();
