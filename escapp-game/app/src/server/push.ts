import "server-only";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import webpush from "web-push";
import type { PushSub } from "./state";

// Web Push (notifications hors de l’appli). Clés VAPID : variables d’environnement
// VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY, sinon générées une fois et gardées dans .data/.

let keys: { publicKey: string; privateKey: string } | null = null;

function loadKeys() {
  if (keys) return keys;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  } else {
    const dir = path.join(process.cwd(), ".data");
    const f = path.join(dir, "vapid.json");
    try {
      if (existsSync(f)) keys = JSON.parse(readFileSync(f, "utf8"));
    } catch {
      keys = null;
    }
    if (!keys) {
      keys = webpush.generateVAPIDKeys();
      try {
        mkdirSync(dir, { recursive: true });
        writeFileSync(f, JSON.stringify(keys));
      } catch {
        /* mémoire seulement */
      }
    }
  }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:jeu@afterwork.invalid", keys!.publicKey, keys!.privateKey);
  return keys!;
}

export function vapidPublicKey() {
  return loadKeys().publicKey;
}

/** Renvoie true si l’abonnement n’existe plus (à supprimer). */
export async function sendPush(sub: PushSub, payload: { title: string; body: string; url: string; tag: string }): Promise<boolean> {
  loadKeys();
  try {
    await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 600, urgency: "high" });
    return false;
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    return status === 404 || status === 410;
  }
}
