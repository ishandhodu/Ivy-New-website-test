import { checkBotId } from "botid/server";

/**
 * Is this request a bot? Vercel BotID, Basic level (free; ADR-0079).
 *
 * Fails open: when BotID itself cannot answer — its API is down, the OIDC
 * token is missing, or the app runs outside Vercel (`next start` locally) —
 * the request is treated as a person and the error is logged. A lost real
 * enquiry, or a founder locked out of the desk, costs more than one bot
 * let through; the sign-in keeps its Postgres lockout either way.
 *
 * In development BotID itself answers "human" (bypassed), per its docs.
 */
export async function isBotRequest(route: string): Promise<boolean> {
  try {
    const verdict = await checkBotId({ advancedOptions: { checkLevel: "basic" } });
    return verdict.isBot;
  } catch (error) {
    console.warn(
      `[botid] ${route}: no verdict, letting it through:`,
      error instanceof Error ? error.message : error,
    );
    return false;
  }
}
