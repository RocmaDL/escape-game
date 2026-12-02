"use client";

import { api } from "./identity";

export function isIOS() {
  return typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

export function pushSupported() {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function urlB64(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const b = (base64 + pad).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export type PushOutcome = "ok" | "denied" | "unsupported" | "needs-install" | "error";

/** Demande l’autorisation (toujours après un geste) puis abonne l’appareil à la partie. */
export async function enablePush(code: string, token: string): Promise<PushOutcome> {
  if (isIOS() && !isStandalone()) return "needs-install";
  if (!pushSupported()) return "unsupported";
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return "denied";
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    const k = await api<{ key: string }>("/api/push/key");
    if (!k.ok) return "error";
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64(k.key) }));
    const r = await api(`/api/games/${code}/push`, { method: "POST", body: JSON.stringify({ subscription: sub.toJSON() }), token });
    return r.ok ? "ok" : "error";
  } catch {
    return "error";
  }
}

export async function disablePush(code: string, token: string) {
  await api(`/api/games/${code}/push`, { method: "DELETE", token });
}

// ————————————————————————————————— Écran toujours allumé (audit 08, §3)

type Sentinel = { release: () => Promise<void>; addEventListener: (t: "release", f: () => void) => void };
type WakeLockApi = { request: (type: "screen") => Promise<Sentinel> };

/**
 * Garde l’écran réel allumé pendant la partie (`navigator.wakeLock`). Le verrou tombe quand
 * l’onglet passe en arrière-plan : on le reprend au retour (`visibilitychange`), et au toucher
 * suivant si le navigateur l’a refusé sans geste. Absent (anciens iOS, Firefox) : rien.
 * L’état se lit sur `<html data-wakelock="on|off|absent">` (captures et essais).
 */
export function keepScreenOn(): () => void {
  const wl = (navigator as unknown as { wakeLock?: WakeLockApi }).wakeLock;
  const root = document.documentElement;
  if (!wl?.request) {
    root.dataset.wakelock = "absent";
    return () => {
      delete root.dataset.wakelock;
    };
  }
  let sentinel: Sentinel | null = null;
  let asking = false;
  let stopped = false;
  const ask = async () => {
    if (stopped || sentinel || asking || document.visibilityState !== "visible") return;
    asking = true;
    try {
      const s = await wl.request("screen");
      if (stopped) {
        void s.release().catch(() => {});
      } else {
        sentinel = s;
        root.dataset.wakelock = "on";
        s.addEventListener("release", () => {
          sentinel = null;
          if (!stopped) root.dataset.wakelock = "off";
        });
      }
    } catch {
      // Refus (économie d’énergie, pas de geste, onglet caché) : nouvel essai au prochain toucher.
      root.dataset.wakelock = "off";
    }
    asking = false;
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") void ask();
  };
  void ask();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("pointerdown", onVisible, true);
  return () => {
    stopped = true;
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("pointerdown", onVisible, true);
    if (sentinel) void sentinel.release().catch(() => {});
    sentinel = null;
    delete root.dataset.wakelock;
  };
}

// ————————————————————————————————— Pastille de l’icône (audit 08, §3)

type BadgeNav = { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };

/** Nombre de non-lus sur l’icône de l’appli installée (iOS 16.4+, Chrome). Sans effet ailleurs. */
export function setIconBadge(n: number) {
  if (typeof navigator === "undefined") return;
  const nav = navigator as unknown as BadgeNav;
  try {
    if (n > 0 && nav.setAppBadge) void nav.setAppBadge(n).catch(() => {});
    else if (n <= 0 && nav.clearAppBadge) void nav.clearAppBadge().catch(() => {});
  } catch {
    /* refusé (autorisation des notifications absente) */
  }
}
