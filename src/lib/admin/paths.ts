/**
 * Ivy Desk's `/admin` URLs (ADR-0050). Kept apart from `lib/routes.ts`: the
 * desk is not part of the site's map — never linked, never in the sitemap.
 * Plain data, safe on the client.
 */
export const adminPaths = {
  home: () => "/admin",
  login: () => "/admin/login",
  inbox: (q?: string) => (q ? `/admin/inbox?q=${encodeURIComponent(q)}` : "/admin/inbox"),
  lead: (id: string) => `/admin/leads/${id}`,
  pipeline: () => "/admin/pipeline",
  contacts: (q?: string) => (q ? `/admin/contacts?q=${encodeURIComponent(q)}` : "/admin/contacts"),
  contact: (id: string) => `/admin/contacts/${id}`,
  tasks: () => "/admin/tasks",
  /** The month holding `month` (`YYYY-MM`), or this month. */
  calendar: (month?: string) => (month ? `/admin/calendar?month=${month}` : "/admin/calendar"),
  /** Over 30, 90 or 365 days; 30 is the default and has no query. */
  insights: (range?: number) =>
    range && range !== 30 ? `/admin/insights?range=${range}` : "/admin/insights",
  settings: () => "/admin/settings",
  exportCsv: (what: "contacts" | "leads") => `/api/admin/export/${what}.csv`,
} as const;

/** True on every `/admin` page. */
export const isAdminPath = (pathname: string | null): boolean =>
  pathname === "/admin" || Boolean(pathname?.startsWith("/admin/"));

/** The desk's service worker: alerts only, no caching. Scope covers `/admin` and below. */
export const adminServiceWorker = { url: "/admin-sw.js", scope: "/admin" } as const;

/** The Home Screen app's manifest: linked from the admin's metadata only. */
export const adminManifest = "/admin.webmanifest";

/** The desk's name, on the sign-in and in alerts. */
export const DESK_NAME = "Ivy Desk";
