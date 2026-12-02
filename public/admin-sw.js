/*
 * Ivy Desk's service worker (ADR-0050; ported from Goldiam's House Desk): phone alerts only.
 *
 * Registered by the inbox with scope "/admin". It shows each push as a
 * notification and opens the lead when it is tapped. It has NO fetch
 * handler and caches nothing on purpose: the desk must never show stale data.
 */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let alert = {};
  try {
    alert = event.data ? event.data.json() : {};
  } catch {
    alert = { body: event.data ? event.data.text() : "" };
  }
  const title = alert.title || "Ivy Desk";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: alert.body || "",
      tag: alert.tag || undefined,
      icon: "/icon",
      badge: "/icon",
      data: { url: alert.url || "/admin" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    (event.notification.data && event.notification.data.url) || "/admin",
    self.location.origin,
  );
  // Only ever open the desk itself.
  const url = target.origin === self.location.origin ? target.href : `${self.location.origin}/admin`;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const desk = open.find((client) => new URL(client.url).pathname.startsWith("/admin"));
      if (desk) {
        try {
          // Works on a window this worker controls; otherwise a new one opens.
          const moved = await desk.navigate(url);
          if (moved) return moved.focus();
        } catch {
          /* not controlled: fall through */
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
