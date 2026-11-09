/** `2026-11-09` → `9 November 2026` (the site's date style, see `legal.ts`). */
export const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
