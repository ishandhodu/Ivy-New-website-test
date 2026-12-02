import { CsvTools } from "@/components/admin/csv-tools";
import { Icon } from "@/components/admin/icons";
import { PasskeyManager } from "@/components/admin/passkey-manager";
import { PushAlerts } from "@/components/admin/push-alerts";
import { TemplateEditor } from "@/components/admin/template-editor";
import { getServerEnv } from "@/env";
import { getAdminConfig } from "@/lib/admin/auth";
import { getCronSecret } from "@/lib/cron-auth";
import { IMPORT_COLUMNS } from "@/lib/desk/csv-import";
import { getDeskDb } from "@/lib/desk/db/client";
import { getMailConfig } from "@/lib/desk/mail";
import { getPushConfig } from "@/lib/desk/push";
import { listDevices, listPasskeys, listTemplates } from "@/lib/desk/queries";

import { NotConnected, PageHeader, Panel } from "./parts";

/** Which env groups are set — booleans only, never values. */
const checklist = () => {
  const env = getServerEnv();
  const mail = getMailConfig();
  return [
    { label: "Database (Neon)", ok: Boolean(env.DATABASE_URL), how: "vercel integration add neon → DATABASE_URL" },
    { label: "Sign-in", ok: getAdminConfig() !== null, how: "ADMIN_USERNAME, ADMIN_PASSWORD_HASH, ADMIN_SESSION_SECRET" },
    { label: "Push alerts", ok: getPushConfig() !== null, how: "npx web-push generate-vapid-keys → VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT" },
    { label: "Email sending (Resend)", ok: mail !== null, how: "RESEND_API_KEY, DESK_FROM_EMAIL (verified domain)" },
    { label: "Alert inboxes", ok: Boolean(mail?.alertTo.length), how: "DESK_ALERT_EMAILS (comma-separated)" },
    { label: "Inbound replies", ok: Boolean(mail?.replyDomain && env.RESEND_WEBHOOK_SECRET), how: "DESK_REPLY_DOMAIN + RESEND_WEBHOOK_SECRET, MX on the reply subdomain" },
    { label: "Reminders cron", ok: getCronSecret() !== null, how: "CRON_SECRET (32+ characters)" },
    { label: "Discord (optional)", ok: Boolean(env.DISCORD_WEBHOOK_URL), how: "DISCORD_WEBHOOK_URL" },
  ];
};

/** `/admin/settings`: this device's alerts, passkeys, reply templates, data, setup (ADR-0050). */
export const SettingsView = async () => {
  const db = getDeskDb();
  if (!db) return <NotConnected />;
  const [keys, devices, templates] = await Promise.all([listPasskeys(db), listDevices(db), listTemplates(db)]);
  const setup = checklist();

  return (
    <>
      <PageHeader title="Settings" lede="Alerts, sign-in, replies and data" />
      <div className="grid gap-[1rem] xl:grid-cols-2">
        <Panel title="Alerts on this device">
          <PushAlerts publicKey={getPushConfig()?.publicKey ?? null} />
          {devices.length ? (
            <p className="text-[0.75rem] text-desk-subtle">
              {devices.length} device{devices.length === 1 ? "" : "s"} receiving alerts: {devices.map((d) => d.label ?? "Unnamed").join(", ")}
            </p>
          ) : null}
        </Panel>
        <Panel title="Passkeys">
          <PasskeyManager
            keys={keys.map((k) => ({ id: k.id, label: k.label, createdAt: k.createdAt.toISOString(), lastUsedAt: k.lastUsedAt?.toISOString() ?? null }))}
          />
        </Panel>
        <Panel title="Reply templates">
          <TemplateEditor templates={templates.map((t) => ({ id: t.id, title: t.title, subject: t.subject, body: t.body }))} />
        </Panel>
        <div className="flex flex-col gap-[1rem]">
          <Panel title="Data">
            <CsvTools columns={IMPORT_COLUMNS} />
          </Panel>
          <Panel title="Setup checklist">
            <ul className="flex flex-col gap-[0.55rem]">
              {setup.map((s) => (
                <li key={s.label} className="flex items-start gap-[0.6rem]">
                  <span className={`mt-[0.1rem] grid size-[1.1rem] shrink-0 place-items-center rounded-full ${s.ok ? "bg-desk-ivy text-desk-on-accent" : "border border-desk-line-strong"}`}>
                    {s.ok ? <Icon name="check" className="size-[0.7rem]" strokeWidth={2.6} /> : null}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-[0.875rem] text-desk-ink">
                      {s.label} <span className="sr-only">{s.ok ? "— set" : "— not set"}</span>
                    </span>
                    {s.ok ? null : <span className="text-[0.75rem] text-desk-subtle">{s.how}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
};
