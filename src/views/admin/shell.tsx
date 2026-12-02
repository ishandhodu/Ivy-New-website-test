import Link from "next/link";
import type { ReactNode } from "react";

import { AlertsPrompt } from "@/components/admin/alerts-prompt";
import { DeskBackdrop } from "@/components/admin/desk-backdrop";
import { DeskSideNav, DeskTabBar } from "@/components/admin/desk-nav";
import { DeskOverlays, DeskQuickActions } from "@/components/admin/desk-overlays";
import { SignOutButton } from "@/components/admin/sign-out-button";
import { FOCUS } from "@/components/admin/styles";
import { requireAdmin } from "@/lib/admin/auth";
import { DESK_NAME, adminPaths } from "@/lib/admin/paths";
import { getDeskDb } from "@/lib/desk/db/client";
import { getPushConfig } from "@/lib/desk/push";
import { unreadCount } from "@/lib/desk/queries";

const Brand = () => (
  <Link href={adminPaths.home()} className={`flex items-center gap-[0.6rem] rounded-desk-sm ${FOCUS}`}>
    <span aria-hidden className="grid size-[1.9rem] place-items-center rounded-[0.55rem] bg-[image:var(--desk-gradient)] shadow-desk-glow">
      <svg viewBox="0 0 24 24" className="size-[1.05rem] text-desk-on-accent" fill="currentColor" aria-hidden>
        <path d="M12 2C7 6 5 10 5 14a7 7 0 0 0 6 6.9V16l-3-3 1-1 2 2V9h2v5l2-2 1 1-3 3v4.9A7 7 0 0 0 19 14c0-4-2-8-7-12Z" />
      </svg>
    </span>
    <span className="text-[0.9375rem] font-medium tracking-[0.01em] text-desk-ink">{DESK_NAME}</span>
  </Link>
);

/**
 * The desk's frame (ADR-0050): a glass sidebar on desktop, a top bar and a
 * bottom tab bar on phones, the ⌘K palette and the new-lead form mounted once,
 * and the alerts prompt above every page (ADR-0052).
 *
 * `data-desk` hides the site's consent banner (`desk.css`); `data-lenis-prevent`
 * keeps the site's smooth-scroll out of the desk's own scroll areas.
 */
export const DeskShell = ({
  unread,
  pushKey,
  children,
}: {
  unread: number;
  pushKey: string | null;
  children: ReactNode;
}) => (
  <div data-desk data-lenis-prevent className="relative isolate min-h-svh overflow-x-clip text-desk-ink">
    <DeskBackdrop />
    <aside
      aria-label="Desk"
      className="fixed inset-y-0 left-0 z-20 hidden h-dvh w-desk-nav flex-col gap-[1.25rem] border-r border-desk-line bg-desk-panel p-[1rem] backdrop-blur-desk lg:flex"
    >
      <Brand />
      <DeskQuickActions stack />
      <nav aria-label="Sections" className="flex-1">
        <DeskSideNav unread={unread} />
      </nav>
      <SignOutButton />
    </aside>

    <header className="sticky top-0 z-20 flex items-center gap-[0.75rem] border-b border-desk-line bg-desk-panel px-[1rem] pt-[max(0.65rem,env(safe-area-inset-top))] pb-[0.65rem] backdrop-blur-desk lg:hidden">
      <Brand />
      <div className="ml-auto min-w-0 max-w-[13rem] flex-1">
        <DeskQuickActions />
      </div>
    </header>

    <main
      id="desk-main"
      className="relative mx-auto w-full min-w-0 max-w-[96rem] flex-1 px-[1rem] pt-[1.25rem] pb-[7rem] lg:pl-[17.25rem] lg:pr-[2.25rem] lg:pt-[2rem] lg:pb-[3rem]"
    >
      <AlertsPrompt publicKey={pushKey} />
      {children}
    </main>

    <nav
      aria-label="Sections"
      className="fixed inset-x-[0.75rem] bottom-[calc(0.6rem+env(safe-area-inset-bottom))] z-20 rounded-[1.4rem] desk-glass lg:hidden"
    >
      <DeskTabBar unread={unread} />
    </nav>
    <DeskOverlays />
  </div>
);

/** Every desk page: the shared session checked on the server, or the sign-in page. */
export const DeskFrame = async ({ children }: { children: ReactNode }) => {
  await requireAdmin();
  const db = getDeskDb();
  const unread = db ? await unreadCount(db).catch(() => 0) : 0;
  return (
    <DeskShell unread={unread} pushKey={getPushConfig()?.publicKey ?? null}>
      {children}
    </DeskShell>
  );
};
