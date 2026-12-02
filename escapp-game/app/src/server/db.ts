import "server-only";
import type { GameState } from "./state";

// Persistance des parties dans Supabase (Postgres, via l’API REST de PostgREST).
// Activée quand SUPABASE_URL et SUPABASE_SECRET_KEY sont présentes (déploiement Vercel) ;
// sinon le jeu reste en mémoire et sur disque (développement local).
// La clé secrète ne quitte jamais le serveur ; la table a la RLS active et aucune politique.

const URL_ = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const KEY = process.env.SUPABASE_SECRET_KEY;
const TABLE = "afw_games";

export const remoteEnabled = !!(URL_ && KEY);

function headers(extra: Record<string, string> = {}): Record<string, string> {
  const h: Record<string, string> = { apikey: KEY!, "Content-Type": "application/json", ...extra };
  // Anciennes clés (JWT service_role) : aussi en Authorization. Les nouvelles (sb_secret_…) non.
  if (KEY!.startsWith("eyJ")) h.Authorization = `Bearer ${KEY}`;
  return h;
}

async function rest(path: string, init: RequestInit = {}, extra: Record<string, string> = {}) {
  const res = await fetch(`${URL_}/rest/v1/${path}`, { ...init, headers: headers(extra), cache: "no-store" });
  if (!res.ok && res.status !== 409) {
    throw new Error(`[afw] Supabase ${init.method ?? "GET"} ${path.split("?")[0]} : ${res.status} ${await res.text().catch(() => "")}`);
  }
  return res;
}

/** Prochain instant où l’horloge du jeu a quelque chose à faire (événement ou appel en cours). */
export function nextDueAt(game: GameState): number | null {
  let t = Infinity;
  for (const s of game.scheduled) t = Math.min(t, s.at);
  if (game.call) t = Math.min(t, Date.now() + 2000);
  return Number.isFinite(t) ? t : null;
}

const iso = (t: number | null) => (t === null ? null : new Date(t).toISOString());

export async function dbLoad(code: string): Promise<GameState | null> {
  const res = await rest(`${TABLE}?code=eq.${code}&select=state`);
  const rows = (await res.json()) as { state: GameState }[];
  return rows[0]?.state ?? null;
}

/** Version et prochaine échéance, sans l’état complet (lecture légère du flux). */
export async function dbMeta(code: string): Promise<{ version: number; due: number | null } | null> {
  const res = await rest(`${TABLE}?code=eq.${code}&select=version,next_due_at`);
  const rows = (await res.json()) as { version: number; next_due_at: string | null }[];
  if (!rows[0]) return null;
  return { version: rows[0].version, due: rows[0].next_due_at ? Date.parse(rows[0].next_due_at) : null };
}

/** Création ; false si le code existe déjà. */
export async function dbInsert(game: GameState): Promise<boolean> {
  const res = await rest(
    TABLE,
    { method: "POST", body: JSON.stringify({ code: game.code, state: game, version: game.version, next_due_at: iso(nextDueAt(game)) }) },
    { Prefer: "return=minimal" },
  );
  return res.status !== 409;
}

/** Écriture conditionnelle : ne passe que si personne n’a écrit depuis `prevVersion`. */
export async function dbUpdate(game: GameState, prevVersion: number): Promise<boolean> {
  const res = await rest(
    `${TABLE}?code=eq.${game.code}&version=eq.${prevVersion}&select=code`,
    {
      method: "PATCH",
      body: JSON.stringify({ state: game, version: game.version, next_due_at: iso(nextDueAt(game)), updated_at: new Date().toISOString() }),
    },
    { Prefer: "return=representation", "Accept-Profile": "public" },
  );
  const rows = (await res.json()) as unknown[];
  return rows.length === 1;
}

/** Parties dont un événement est échu (pour /api/tick, appelé par pg_cron). */
export async function dbDueCodes(limit = 50): Promise<string[]> {
  const res = await rest(`${TABLE}?next_due_at=lte.${encodeURIComponent(new Date().toISOString())}&select=code&order=next_due_at.asc&limit=${limit}`);
  return ((await res.json()) as { code: string }[]).map((r) => r.code);
}
