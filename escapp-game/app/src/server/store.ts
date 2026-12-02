import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import path from "node:path";
import { clampText } from "@/shared/normalize";
import { MAX_PLAYERS, type ActionResult, type ClientAction } from "@/shared/types";
import { addJournal, applyAction, processDue, type EngineCtx, type PushPayload } from "./engine";
import { project } from "./projection";
import { sendPush } from "./push";
import { activePlayers, newGame, nextId, type GameState, type PushSub } from "./state";
import { dbInsert, dbLoad, dbMeta, dbUpdate, remoteEnabled } from "./db";

// Registre des parties, deux modes :
// — local (développement, serveur unique) : mémoire + écriture sur disque (.data/games/CODE.json),
//   un flux SSE par appareil poussé à chaque changement, une horloge interne d’une seconde ;
// — distant (Vercel, SUPABASE_URL + SUPABASE_SECRET_KEY) : l’état vit dans Postgres, chaque requête
//   le relit, rattrape les événements échus et réécrit sous condition de version (verrou optimiste).
//   Le flux SSE interroge la version chaque seconde et renvoie SA projection quand elle change.
// Voir docs/DEPLOIEMENT.md.

interface Sub {
  id: number;
  playerId: string;
  send: (event: string, data: string) => void;
}

interface Registry {
  games: Map<string, GameState>;
  subs: Map<string, Set<Sub>>;
  saveTimers: Map<string, NodeJS.Timeout>;
  broadcastTimers: Map<string, NodeJS.Timeout>;
  tick?: NodeJS.Timeout;
  /** Toujours la version courante du module (le minuteur survit au rechargement à chaud). */
  tickFn?: () => void;
  subSeq: number;
  joinAttempts: Map<string, number[]>;
}

const g = globalThis as unknown as { __afw?: Registry };
const reg: Registry = (g.__afw ??= {
  games: new Map(),
  subs: new Map(),
  saveTimers: new Map(),
  broadcastTimers: new Map(),
  subSeq: 0,
  joinAttempts: new Map(),
});

const DATA_DIR = process.env.AFW_DATA_DIR ?? path.join(process.cwd(), ".data", "games");
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans 0/O, 1/I/L

function ensureDir() {
  try {
    mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    /* lecture seule : on reste en mémoire */
  }
}

function fileOf(code: string) {
  return path.join(DATA_DIR, `${code}.json`);
}

export function isValidCode(code: string) {
  return /^[A-Z2-9]{6}$/.test(code);
}

/** Parties enregistrées par une version antérieure : complète les champs manquants. */
function migrate(g: GameState): GameState {
  g.typing ??= {};
  g.clock ??= [];
  g.lastAutoReply ??= {};
  g.dynItems ??= {};
  g.deposition ??= { step: -1, draft: {}, attempts: 0, solved: false };
  g.deposition.step ??= -1;
  g.deposition.draft ??= {};
  return g;
}

// ——— Lecture

function getLocal(code: string): GameState | null {
  const mem = reg.games.get(code);
  if (mem) return migrate(mem);
  try {
    const f = fileOf(code);
    if (!existsSync(f)) return null;
    const game = migrate(JSON.parse(readFileSync(f, "utf8")) as GameState);
    reg.games.set(code, game);
    ensureTick();
    return game;
  } catch {
    return null;
  }
}

export async function getGame(code: string): Promise<GameState | null> {
  code = code.toUpperCase();
  if (!isValidCode(code)) return null;
  if (!remoteEnabled) return getLocal(code);
  const g = await dbLoad(code);
  return g ? migrate(g) : null;
}

// ——— Écriture

function save(game: GameState) {
  const prev = reg.saveTimers.get(game.code);
  if (prev) clearTimeout(prev);
  reg.saveTimers.set(
    game.code,
    setTimeout(() => {
      reg.saveTimers.delete(game.code);
      try {
        ensureDir();
        const tmp = fileOf(game.code) + ".tmp";
        writeFileSync(tmp, JSON.stringify(game));
        renameSync(tmp, fileOf(game.code));
      } catch (e) {
        console.error("[afw] sauvegarde impossible", e);
      }
    }, 300),
  );
}

/** En mode distant, un joueur est « connecté » s’il a donné signe de vie récemment (flux ou action). */
const PRESENCE_MS = 45_000;
const PRESENCE_WRITE_MS = 20_000;

export function isConnected(game: GameState, playerId: string): boolean {
  if (remoteEnabled) {
    const p = game.players.find((x) => x.id === playerId);
    return !!p && !p.left && Date.now() - (p.lastSeen ?? 0) < PRESENCE_MS;
  }
  const subs = reg.subs.get(game.code);
  if (!subs) return false;
  for (const s of subs) if (s.playerId === playerId) return true;
  return false;
}

function makeCtx(game: GameState, outbox: PushPayload[]): EngineCtx {
  return {
    now: Date.now(),
    isConnected: (id) => isConnected(game, id),
    push: (p) => outbox.push(p),
  };
}

/** Envoie les notifications ; renvoie les abonnements expirés à retirer. */
async function flushPush(game: GameState, outbox: PushPayload[]): Promise<{ playerId: string; endpoint: string }[]> {
  if (!outbox.length) return [];
  const targets: { playerId: string; sub: PushSub }[] = [];
  for (const [pid, subs] of Object.entries(game.push)) for (const sub of subs) targets.push({ playerId: pid, sub });
  const sends: Promise<{ playerId: string; endpoint: string } | null>[] = [];
  for (const p of outbox) {
    for (const t of targets) {
      if (p.exclude === t.playerId) continue;
      sends.push(
        sendPush(t.sub, { title: p.title, body: p.body, url: `/p/${game.code}${p.link.startsWith("#") ? p.link : ""}`, tag: `${game.code}-${p.tag}` }).then((gone) =>
          gone ? { playerId: t.playerId, endpoint: t.sub.endpoint } : null,
        ),
      );
    }
  }
  const gone = (await Promise.allSettled(sends)).flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
  return gone;
}

function dropSubs(game: GameState, gone: { playerId: string; endpoint: string }[]) {
  for (const g of gone) game.push[g.playerId] = (game.push[g.playerId] ?? []).filter((s) => s.endpoint !== g.endpoint);
}

class Conflict extends Error {}

/** Enregistre un état modifié (version déjà incrémentée). Mode distant : refuse si quelqu’un a écrit entre-temps. */
async function persist(game: GameState, prevVersion: number) {
  if (!remoteEnabled) {
    save(game);
    scheduleBroadcast(game.code);
    return;
  }
  if (!(await dbUpdate(game, prevVersion))) throw new Conflict();
}

/**
 * Charge la partie, applique `fn`, enregistre, envoie les notifications.
 * Mode distant : rattrape d’abord l’horloge (événements échus) et recommence en cas d’écriture concurrente.
 */
const queues = new Map<string, Promise<unknown>>();

export function mutate<T>(code: string, fn: (game: GameState, ctx: EngineCtx) => T): Promise<{ game: GameState; result: T } | null> {
  if (!remoteEnabled) return mutateOnce(code, fn);
  // File par partie dans l’instance : les écritures d’une même instance ne se gênent plus ;
  // le verrou de version arbitre entre instances.
  code = code.toUpperCase();
  const run = (queues.get(code) ?? Promise.resolve()).catch(() => {}).then(() => mutateOnce(code, fn));
  queues.set(code, run);
  void run
    .finally(() => {
      if (queues.get(code) === run) queues.delete(code);
    })
    .catch(() => {}); // l’appelant reçoit l’erreur ; ici, seulement le ménage de la file
  return run;
}

async function mutateOnce<T>(code: string, fn: (game: GameState, ctx: EngineCtx) => T): Promise<{ game: GameState; result: T } | null> {
  for (let attempt = 0; attempt < 12; attempt++) {
    const game = await getGame(code);
    if (!game) return null;
    const outbox: PushPayload[] = [];
    const ctx = makeCtx(game, outbox);
    const prev = game.version;
    if (remoteEnabled) processDue(game, ctx);
    const result = fn(game, ctx);
    game.version = prev + 1;
    game.updatedAt = Date.now();
    try {
      await persist(game, prev);
    } catch (e) {
      if (e instanceof Conflict) {
        await new Promise((r) => setTimeout(r, Math.min(400, 15 * 2 ** attempt) * (0.5 + Math.random())));
        continue;
      }
      throw e;
    }
    let gone: { playerId: string; endpoint: string }[] = [];
    if (remoteEnabled) gone = await flushPush(game, outbox);
    else
      void flushPush(game, outbox).then((g) => {
        if (g.length) {
          dropSubs(game, g);
          save(game);
        }
      });
    if (gone.length) void mutate(code, (g) => dropSubs(g, gone)).catch((e) => console.error("[afw] abonnements expirés", e));
    return { game, result };
  }
  throw new Error(`[afw] ${code} : trop d’écritures concurrentes`);
}

function scheduleBroadcast(code: string) {
  if (reg.broadcastTimers.has(code)) return;
  reg.broadcastTimers.set(
    code,
    setTimeout(() => {
      reg.broadcastTimers.delete(code);
      broadcast(code);
    }, 30),
  );
}

function broadcast(code: string) {
  const game = reg.games.get(code);
  const subs = reg.subs.get(code);
  if (!game || !subs) return;
  const now = Date.now();
  for (const s of subs) {
    try {
      s.send("state", JSON.stringify(project(game, s.playerId, (id) => isConnected(game, id), now)));
    } catch {
      /* flux fermé */
    }
  }
}

function tickOnce() {
  for (const game of reg.games.values()) {
    migrate(game);
    if (!game.scheduled.length && !game.call) continue;
    const outbox: PushPayload[] = [];
    if (processDue(game, makeCtx(game, outbox))) {
      game.version++;
      game.updatedAt = Date.now();
      save(game);
      scheduleBroadcast(game.code);
      void flushPush(game, outbox).then((g) => {
        if (g.length) {
          dropSubs(game, g);
          save(game);
        }
      });
    }
  }
}
reg.tickFn = tickOnce;

function ensureTick() {
  if (remoteEnabled || reg.tick) return;
  reg.tick = setInterval(() => reg.tickFn?.(), 1000);
  reg.tick.unref?.();
}

// ——— Identité sans compte

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function authPlayer(game: GameState, token: string | null): string | null {
  if (!token) return null;
  const h = hashToken(token);
  return game.players.find((p) => p.tokenHash === h && !p.left)?.id ?? null;
}

function newToken() {
  return randomBytes(24).toString("base64url");
}

/** Limite par instance (en mode distant, chaque instance a la sienne : garde-fou, pas une barrière). */
export function rateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (reg.joinAttempts.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  reg.joinAttempts.set(key, arr);
  return arr.length > max;
}

function validateProfile(name: unknown, color: unknown): { name: string; color: number } | string {
  const n = clampText(String(name ?? ""), 18);
  if (n.length < 1) return "Choisis un pseudo.";
  const c = Number(color);
  return { name: n, color: Number.isInteger(c) && c >= 0 && c < 4 ? c : 0 };
}

export async function createGame(name: unknown, color: unknown) {
  const prof = validateProfile(name, color);
  if (typeof prof === "string") return { error: prof } as const;
  for (let i = 0; i < 20; i++) {
    const code = Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
    if (!remoteEnabled && getLocal(code)) continue;
    const now = Date.now();
    const game = newGame(code, now);
    const token = newToken();
    const id = nextId(game, "p");
    game.players.push({ id, name: prof.name, color: prof.color, tokenHash: hashToken(token), joinedAt: now, lastSeen: now });
    addJournal(game, now, { kind: "join", by: id, text: "a créé la partie." });
    game.version++;
    game.updatedAt = now;
    if (remoteEnabled) {
      if (!(await dbInsert(game))) continue; // code déjà pris
    } else {
      reg.games.set(code, game);
      ensureTick();
      save(game);
      scheduleBroadcast(code);
    }
    return { code, playerId: id, token } as const;
  }
  return { error: "Impossible de créer la partie, réessaie." } as const;
}

export function suggestName(game: GameState, name: string) {
  for (let i = 2; i < 50; i++) {
    const s = `${name.slice(0, 15)} ${i}`;
    if (!activePlayers(game).some((p) => p.name.toLowerCase() === s.toLowerCase())) return s;
  }
  return `${name.slice(0, 12)} ${randomInt(100, 999)}`;
}

type JoinResult =
  | { error: "name"; message: string }
  | { error: "full"; message: string }
  | { error: "name-taken"; message: string; suggestion: string }
  | { playerId: string; token: string; late: boolean };

export async function joinGame(code: string, name: unknown, color: unknown): Promise<JoinResult | null> {
  const prof = validateProfile(name, color);
  if (typeof prof === "string") return { error: "name", message: prof };
  const r = await mutate(code, (game): JoinResult => {
    const act = activePlayers(game);
    if (act.length >= MAX_PLAYERS) return { error: "full", message: "Partie complète." };
    if (act.some((p) => p.name.toLowerCase() === prof.name.toLowerCase())) {
      return { error: "name-taken", message: "Ce pseudo est déjà pris.", suggestion: suggestName(game, prof.name) };
    }
    const now = Date.now();
    const token = newToken();
    const id = nextId(game, "p");
    // Couleur libre la plus proche si déjà prise.
    const used = new Set(act.map((p) => p.color));
    let c = prof.color;
    if (used.has(c)) c = [0, 1, 2, 3].find((x) => !used.has(x)) ?? c;
    game.players.push({ id, name: prof.name, color: c, tokenHash: hashToken(token), joinedAt: now, lastSeen: now });
    addJournal(game, now, { kind: "join", by: id, text: game.status === "lobby" ? "est entré dans le salon." : "a rejoint la partie en cours." });
    return { playerId: id, token, late: game.status !== "lobby" };
  });
  return r?.result ?? null;
}

type ReclaimResult = { error: "unknown" | "connected"; message: string } | { playerId: string; token: string };

/** « Je suis [pseudo] » : reprendre la place d’un joueur déconnecté. */
export async function reclaimSeat(code: string, playerId: string): Promise<ReclaimResult | null> {
  const r = await mutate(code, (game): ReclaimResult => {
    const p = game.players.find((x) => x.id === playerId && !x.left);
    if (!p) return { error: "unknown", message: "Cette place n’existe plus." };
    if (isConnected(game, p.id)) return { error: "connected", message: `${p.name} est connecté en ce moment.` };
    const token = newToken();
    p.tokenHash = hashToken(token);
    p.lastSeen = Date.now();
    addJournal(game, Date.now(), { kind: "join", by: p.id, text: "a repris sa place sur un autre appareil." });
    return { playerId: p.id, token };
  });
  return r?.result ?? null;
}

export function publicInfo(game: GameState) {
  return {
    code: game.code,
    status: game.status,
    players: activePlayers(game).map((p) => ({ id: p.id, name: p.name, color: p.color, connected: isConnected(game, p.id) })),
    full: activePlayers(game).length >= MAX_PLAYERS,
  };
}

export async function act(code: string, playerId: string, action: ClientAction): Promise<ActionResult> {
  // On diffuse après chaque action (vues, journal, présence) : simple et sûr.
  const r = await mutate(code, (game, ctx) => {
    const p = game.players.find((x) => x.id === playerId);
    if (p) p.lastSeen = ctx.now;
    return applyAction(game, ctx, playerId, action);
  });
  return r?.result ?? { ok: false, error: "not-found", message: "Cette partie n’existe plus." };
}

// ——— Flux temps réel

type Send = (event: string, data: string) => void;

function subscribeLocal(game: GameState, playerId: string, send: Send): () => void {
  const sub: Sub = { id: ++reg.subSeq, playerId, send };
  let set = reg.subs.get(game.code);
  if (!set) reg.subs.set(game.code, (set = new Set()));
  const wasConnected = isConnected(game, playerId);
  set.add(sub);
  ensureTick();
  const p = game.players.find((x) => x.id === playerId);
  if (p) p.lastSeen = Date.now();
  // Premier envoi immédiat, puis diffusion de la présence aux autres.
  send("state", JSON.stringify(project(game, playerId, (id) => isConnected(game, id), Date.now())));
  if (!wasConnected) scheduleBroadcast(game.code);
  return () => {
    set!.delete(sub);
    if (!isConnected(game, playerId)) scheduleBroadcast(game.code);
  };
}

/**
 * Mode distant : boucle d’interrogation. Chaque seconde, lit la version (requête légère) ;
 * si un événement est échu ou si la présence doit être rafraîchie, fait avancer la partie ;
 * si la version a changé, renvoie la projection du joueur. S’arrête à `until` (durée max de la
 * fonction) : le client se reconnecte tout seul.
 */
async function pollRemote(code: string, playerId: string, tokenHash: string, send: Send, signal: AbortSignal, until: number) {
  let sentVersion = -1;
  let seenAt = 0;
  while (!signal.aborted && Date.now() < until) {
    const now = Date.now();
    const meta = await dbMeta(code).catch(() => undefined);
    if (meta === null) return; // partie supprimée
    if (meta) {
      let game: GameState | null = null;
      if ((meta.due !== null && meta.due <= now) || now - seenAt > PRESENCE_WRITE_MS) {
        const r = await mutate(code, (g) => {
          const p = g.players.find((x) => x.id === playerId);
          if (p) p.lastSeen = now;
        }).catch((e) => {
          console.error(e);
          return null;
        });
        seenAt = now;
        game = r?.game ?? null;
      } else if (meta.version !== sentVersion) {
        game = await getGame(code).catch(() => null);
      }
      // Place reprise sur un autre appareil (jeton changé) : on coupe ; la reconnexion recevra un 401.
      if (game && game.players.find((x) => x.id === playerId)?.tokenHash !== tokenHash) return;
      if (game && game.version !== sentVersion) {
        sentVersion = game.version;
        const g = game;
        send("state", JSON.stringify(project(g, playerId, (id) => isConnected(g, id), Date.now())));
      }
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

/** Ouvre le flux d’un joueur ; renvoie une fonction de fermeture. `onEnd` : le serveur a clos le flux. */
export function openStream(game: GameState, playerId: string, send: Send, signal: AbortSignal, maxMs: number, onEnd: () => void): () => void {
  if (!remoteEnabled) return subscribeLocal(game, playerId, send);
  const tokenHash = game.players.find((x) => x.id === playerId)?.tokenHash ?? "";
  void pollRemote(game.code, playerId, tokenHash, send, signal, Date.now() + maxMs)
    .catch((e) => console.error("[afw] flux", e))
    .finally(onEnd);
  return () => {};
}

export async function addPushSub(code: string, playerId: string, sub: PushSub) {
  await mutate(code, (game) => {
    const list = (game.push[playerId] ??= []);
    if (!list.some((s) => s.endpoint === sub.endpoint)) list.push(sub);
    if (list.length > 3) list.splice(0, list.length - 3);
  });
}

export async function removePushSub(code: string, playerId: string, endpoint?: string) {
  await mutate(code, (game) => {
    game.push[playerId] = endpoint ? (game.push[playerId] ?? []).filter((s) => s.endpoint !== endpoint) : [];
  });
}
