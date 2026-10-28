import { NextResponse, type NextRequest } from "next/server";

import { welcomePath } from "@/data/content/site-links";
import { isBotUserAgent } from "@/utils/bot-ua";
import { isPhoneUserAgent } from "@/utils/phone-ua";

/**
 * A real page load, by the browser's own Fetch Metadata. Next hides its `rsc`
 * and `next-router-prefetch` headers from the proxy, so this is what tells a
 * fresh open of `/` (`document`) from an in-app navigation or prefetch of it
 * (`empty`). A browser that doesn't send it (Safari < 16.4) is never redirected.
 */
const isDocumentLoad = (request: NextRequest): boolean => request.headers.get("sec-fetch-dest") === "document";

/** Leaving the welcome screen through one of its real links (tapped before it
 *  hydrated, or Next's hard-navigation fallback): let it through, don't loop. */
const fromWelcome = (request: NextRequest): boolean => {
  const referer = request.headers.get("referer");
  if (!referer || request.headers.get("sec-fetch-site") !== "same-origin") return false;
  try {
    return new URL(referer).pathname === welcomePath;
  } catch {
    return false;
  }
};

/**
 * Robots get the home page at rest (owner rule D-016).
 *
 * A crawler or a lab tool (Lighthouse, PageSpeed) asking for `/` is rewritten
 * to `/robot-view`: the same view, content, metadata and canonical — without
 * the intro and the motion a robot never watches. Both routes stay static:
 * reading the UA here, not with `headers()` in the page, keeps the human `/`
 * prerendered and CDN-cached. A person who types `/robot-view` is sent to `/`.
 *
 * A phone's fresh open of `/` stops at the welcome screen first (ADR-0042): it
 * counts down while the homepage's code and images download, then hands off
 * in-site, the way a visit from another page arrives. Robots are never sent
 * there, and neither is any desktop or tablet.
 */
export function proxy(request: NextRequest) {
  const userAgent = request.headers.get("user-agent");
  const bot = isBotUserAgent(userAgent);
  const { pathname } = request.nextUrl;
  if (pathname === "/" && bot) {
    return NextResponse.rewrite(new URL("/robot-view", request.url));
  }
  if (pathname === "/" && isPhoneUserAgent(userAgent) && isDocumentLoad(request) && !fromWelcome(request)) {
    const url = request.nextUrl.clone();
    url.pathname = welcomePath;
    const response = NextResponse.redirect(url, 307);
    response.headers.set("cache-control", "private, no-store");
    return response;
  }
  if (pathname === "/robot-view" && !bot) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/robot-view"],
};
