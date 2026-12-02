// BALDOUR Cloud Production Service Worker - Native OS Lock-Screen Web Push & Notification Handler
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {
    title: "🔔 طلبك جاهز للاستلام الآن!",
    body: "يرجى التوجه للكاونتر لاستلام طلبك · منصة بالدور",
    tag: "baldour-ready-alert",
    url: "/",
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") data = Object.assign(data, parsed);
    }
  } catch (_) {}

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      tag: data.tag || "baldour-ready-alert",
      renotify: true,
      requireInteraction: true,
      vibrate: [320, 110, 320, 110, 480, 120, 480],
      data: { url: data.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
