import { assertAdmin } from "@/lib/admin/auth";
import { ApiError, handle } from "@/lib/api";
import { adminPaths } from "@/lib/admin/paths";
import { requireDeskDb } from "@/lib/desk/db/client";
import { getPushConfig, sendPush } from "@/lib/desk/push";

/** "Send a test alert" from settings: every saved device (ADR-0050). */
export const POST = handle(async (req) => {
  assertAdmin(req);
  const config = getPushConfig();
  if (!config) throw new ApiError(503, "push_off", "Alerts aren't set up yet — add the VAPID keys.");
  return sendPush(requireDeskDb(), config, {
    title: "Test alert ✦",
    body: "If you can read this, Ivy Desk can reach this device.",
    url: adminPaths.settings(),
    tag: "desk-test",
  });
});
