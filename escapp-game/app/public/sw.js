// Service worker de L’Afterwork : notifications hors de l’appli et coquille hors ligne.
const SHELL = "afw-shell-v1";

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(["/"]).catch(() => {})));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// Navigation : réseau d’abord, coquille en secours (le jeu exige une connexion).
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.mode !== "navigate") return;
  e.respondWith(fetch(req).catch(() => caches.match("/").then((r) => r || new Response("Hors ligne", { status: 503 }))));
});

self.addEventListener("push", (e) => {
  let data = { title: "L’Afterwork", body: "Du nouveau dans l’enquête.", url: "/", tag: "afw" };
  try {
    data = { ...data, ...e.data.json() };
  } catch {}
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      // Appli au premier plan : la bannière dans l’appli suffit.
      if (clients.some((c) => c.visibilityState === "visible" && c.focused)) {
        self.__afwBadge = 0; // l’appli est ouverte : elle tient sa pastille elle-même
        return;
      }
      // Pastille de l’icône (iOS : la page en arrière-plan ne reçoit plus rien du serveur).
      self.__afwBadge = (self.__afwBadge || 0) + 1;
      navigator.setAppBadge?.(self.__afwBadge).catch(() => {});
      return self.registration.showNotification(data.title, {
        body: data.body,
        tag: data.tag,
        renotify: true,
        icon: "/icon",
        badge: "/icon",
        data: { url: data.url },
        vibrate: data.tag.endsWith("call") ? [400, 200, 400, 200, 400] : [120],
      });
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  self.__afwBadge = 0;
  navigator.clearAppBadge?.().catch(() => {});
  const url = new URL(e.notification.data?.url || "/", self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const same = clients.find((c) => c.url.split("#")[0] === url.split("#")[0]);
      if (same) {
        same.navigate(url).catch(() => {});
        return same.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
