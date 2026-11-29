"use client";

// Identité sans compte : une place par onglet (sessionStorage), et la liste des parties
// récentes de l’appareil (localStorage) pour reprendre plus tard.

export interface Identity {
  code: string;
  playerId: string;
  token: string;
  name?: string;
  color?: number;
  t?: number;
}

const SKEY = (code: string) => `afw:id:${code}`;
const RECENT = "afw:recent";

// Instantané stable : useSyncExternalStore compare par référence, et la reprise
// de session doit s’afficher sans setState pendant l’hydratation (cette mise à
// jour restait coincée sur « Connexion à la partie »).
const sessionCache = new Map<string, { raw: string; id: Identity | null }>();
const sessionListeners = new Set<() => void>();

export function subscribeSession(cb: () => void) {
  sessionListeners.add(cb);
  return () => sessionListeners.delete(cb);
}

export function readSession(code: string): Identity | null {
  const raw = sessionStorage.getItem(SKEY(code)) ?? "";
  const hit = sessionCache.get(code);
  if (hit && hit.raw === raw) return hit.id;
  let id: Identity | null = null;
  if (raw) {
    try {
      id = JSON.parse(raw) as Identity;
    } catch {
      id = null;
    }
  }
  sessionCache.set(code, { raw, id });
  return id;
}

function emitSession(code: string) {
  sessionCache.delete(code);
  sessionListeners.forEach((l) => l());
}

export function getSessionIdentity(code: string): Identity | null {
  try {
    const raw = sessionStorage.getItem(SKEY(code));
    return raw ? (JSON.parse(raw) as Identity) : null;
  } catch {
    return null;
  }
}

export function setIdentity(id: Identity) {
  try {
    sessionStorage.setItem(SKEY(id.code), JSON.stringify(id));
    const list = getRecent().filter((r) => !(r.code === id.code && r.playerId === id.playerId));
    list.unshift({ ...id, t: Date.now() });
    localStorage.setItem(RECENT, JSON.stringify(list.slice(0, 8)));
  } catch {
    /* navigation privée */
  }
  emitSession(id.code);
}

export function clearIdentity(code: string, playerId?: string) {
  try {
    sessionStorage.removeItem(SKEY(code));
    const list = getRecent().filter((r) => !(r.code === code && (!playerId || r.playerId === playerId)));
    localStorage.setItem(RECENT, JSON.stringify(list));
  } catch {
    /* rien */
  }
  emitSession(code);
}

export function getRecent(): Identity[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT) ?? "[]") as Identity[];
  } catch {
    return [];
  }
}

export function getProfile(): { name: string; color: number } {
  try {
    return JSON.parse(localStorage.getItem("afw:profile") ?? "") as { name: string; color: number };
  } catch {
    return { name: "", color: 0 };
  }
}

export function saveProfile(name: string, color: number) {
  try {
    localStorage.setItem("afw:profile", JSON.stringify({ name, color }));
  } catch {
    /* rien */
  }
}

export async function api<T = Record<string, unknown>>(path: string, init: RequestInit & { token?: string } = {}): Promise<T & { ok: boolean; error?: string; message?: string }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (init.token) headers["x-player-token"] = init.token;
  try {
    const res = await fetch(path, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) } });
    const data = await res.json().catch(() => ({ ok: false, error: "bad-json", message: "Réponse illisible." }));
    return data;
  } catch {
    return { ok: false, error: "network", message: "Pas de réseau. Réessaie dans un instant." } as T & { ok: boolean; error?: string; message?: string };
  }
}
