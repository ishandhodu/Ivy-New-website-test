import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DeskBackdrop } from "@/components/admin/desk-backdrop";
import { LoginForm } from "@/components/admin/login-form";
import { LoginHeadline } from "@/components/admin/login-headline";
import { LOGIN_CARD_ID, LoginScene } from "@/components/admin/login-scene";
import { Rise } from "@/components/admin/motion";
import { LABEL, PANEL_HERO } from "@/components/admin/styles";
import { getAdminConfig, getAdminSession } from "@/lib/admin/auth";
import { DESK_NAME, adminPaths } from "@/lib/admin/paths";

export const loginMetadata: Metadata = { title: "Sign in" };

const NotSetUp = () => (
  <div className="flex flex-col gap-[0.9rem] text-[0.875rem] text-desk-muted">
    <p>The sign-in isn&rsquo;t set up yet. To turn it on:</p>
    <ol className="flex list-decimal flex-col gap-[0.5rem] pl-[1.25rem]">
      <li>
        Run <code className="text-desk-ink">yarn admin:hash-password</code> and type the shared password (12+ characters).
      </li>
      <li>
        In Vercel → Settings → Environment Variables, set <code className="text-desk-ink">ADMIN_USERNAME</code>,{" "}
        <code className="text-desk-ink">ADMIN_PASSWORD_HASH</code> (the <code>scrypt:…</code> line) and{" "}
        <code className="text-desk-ink">ADMIN_SESSION_SECRET</code> (32+ random characters, e.g.{" "}
        <code className="text-desk-ink">openssl rand -base64 48</code>).
      </li>
      <li>Redeploy, then come back here.</li>
    </ol>
  </div>
);

/** `/admin/login`: the shared sign-in on the desk's backdrop (ADR-0050). */
export const LoginView = async () => {
  if (await getAdminSession()) redirect(adminPaths.home());
  const ready = getAdminConfig() !== null;
  return (
    <div data-desk className="relative isolate grid min-h-svh place-items-center overflow-hidden px-[1rem] py-[3rem] text-desk-ink">
      <DeskBackdrop scene={false} />
      <LoginScene />
      <main className="w-full max-w-[25rem]">
        <Rise order={2}>
          <section
            id={LOGIN_CARD_ID}
            aria-labelledby="desk-login-title"
            className={`${PANEL_HERO} flex flex-col gap-[1.5rem] p-[1.75rem] sm:p-[2rem]`}
          >
            <header className="flex flex-col gap-[0.6rem]">
              <p className={`${LABEL} flex items-center gap-[0.5rem]`}>
                <span aria-hidden className="size-[0.4rem] rounded-full bg-desk-ivy shadow-desk-glow" />
                Ivy Devs · private
              </p>
              <LoginHeadline id="desk-login-title" brand={DESK_NAME} />
              <p className="text-[0.875rem] text-desk-muted">Every lead, deal and follow-up in one place.</p>
            </header>
            {ready ? <LoginForm /> : <NotSetUp />}
          </section>
        </Rise>
      </main>
    </div>
  );
};
