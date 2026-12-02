/**
 * The routes Vercel BotID guards (ADR-0050). One list for the browser's
 * `initBotId` and the tests: a protected route the client does not list gets
 * no BotID headers, and `checkBotId()` then reads it as a bot.
 *
 * Basic only — free on every plan. Deep Analysis is billed per check, so it
 * is pinned off here rather than left to a dashboard toggle.
 */
export interface BotIdRoute {
  path: string;
  method: "POST";
  advancedOptions: { checkLevel: "basic" };
}

export const BOTID_PROTECTED_ROUTES: BotIdRoute[] = [
  { path: "/api/contact", method: "POST", advancedOptions: { checkLevel: "basic" } },
  { path: "/api/admin/session", method: "POST", advancedOptions: { checkLevel: "basic" } },
];
