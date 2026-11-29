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
