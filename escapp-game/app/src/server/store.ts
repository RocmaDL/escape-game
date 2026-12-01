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

// Registre des parties : mémoire + écriture sur disque (.data/games/CODE.json).
// Temps réel : un flux SSE par appareil ; chaque changement d’état renvoie à chacun
// SA projection. Une horloge interne déclenche les événements programmés.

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

export function getGame(code: string): GameState | null {
  code = code.toUpperCase();
  if (!isValidCode(code)) return null;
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

export function isConnected(code: string, playerId: string): boolean {
  const subs = reg.subs.get(code);
  if (!subs) return false;
  for (const s of subs) if (s.playerId === playerId) return true;
  return false;
}

function makeCtx(game: GameState, outbox: PushPayload[]): EngineCtx {
  return {
    now: Date.now(),
    isConnected: (id) => isConnected(game.code, id),
    push: (p) => outbox.push(p),
  };
}

function flushPush(game: GameState, outbox: PushPayload[]) {
  if (!outbox.length) return;
  const targets: { playerId: string; sub: PushSub }[] = [];
  for (const [pid, subs] of Object.entries(game.push)) for (const sub of subs) targets.push({ playerId: pid, sub });
  if (!targets.length) return;
  for (const p of outbox) {
    for (const t of targets) {
      if (p.exclude === t.playerId) continue;
      sendPush(t.sub, { title: p.title, body: p.body, url: `/p/${game.code}${p.link.startsWith("#") ? p.link : ""}`, tag: `${game.code}-${p.tag}` }).then((gone) => {
        if (gone) {
          game.push[t.playerId] = (game.push[t.playerId] ?? []).filter((s) => s.endpoint !== t.sub.endpoint);
          save(game);
        }
      });
    }
  }
}

function changed(game: GameState) {
  game.version++;
  game.updatedAt = Date.now();
  save(game);
  scheduleBroadcast(game.code);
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
      s.send("state", JSON.stringify(project(game, s.playerId, (id) => isConnected(code, id), now)));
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
      changed(game);
      flushPush(game, outbox);
    }
  }
}
reg.tickFn = tickOnce;

function ensureTick() {
  if (reg.tick) return;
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

export function createGame(name: unknown, color: unknown) {
  const prof = validateProfile(name, color);
  if (typeof prof === "string") return { error: prof } as const;
  let code = "";
  for (let i = 0; i < 20; i++) {
    code = Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
    if (!getGame(code)) break;
  }
  const now = Date.now();
  const game = newGame(code, now);
  reg.games.set(code, game);
  ensureTick();
  const token = newToken();
  const id = nextId(game, "p");
  game.players.push({ id, name: prof.name, color: prof.color, tokenHash: hashToken(token), joinedAt: now, lastSeen: now });
  addJournal(game, now, { kind: "join", by: id, text: "a créé la partie." });
  changed(game);
  return { code, playerId: id, token } as const;
}

export function suggestName(game: GameState, name: string) {
  for (let i = 2; i < 50; i++) {
    const s = `${name.slice(0, 15)} ${i}`;
    if (!activePlayers(game).some((p) => p.name.toLowerCase() === s.toLowerCase())) return s;
  }
  return `${name.slice(0, 12)} ${randomInt(100, 999)}`;
}

export function joinGame(game: GameState, name: unknown, color: unknown) {
  const prof = validateProfile(name, color);
  if (typeof prof === "string") return { error: "name", message: prof } as const;
  const act = activePlayers(game);
  if (act.length >= MAX_PLAYERS) return { error: "full", message: "Partie complète." } as const;
  if (act.some((p) => p.name.toLowerCase() === prof.name.toLowerCase())) {
    return { error: "name-taken", message: "Ce pseudo est déjà pris.", suggestion: suggestName(game, prof.name) } as const;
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
  changed(game);
  return { playerId: id, token, late: game.status !== "lobby" } as const;
}

/** « Je suis [pseudo] » : reprendre la place d’un joueur déconnecté. */
export function reclaimSeat(game: GameState, playerId: string) {
  const p = game.players.find((x) => x.id === playerId && !x.left);
  if (!p) return { error: "unknown", message: "Cette place n’existe plus." } as const;
  if (isConnected(game.code, p.id)) return { error: "connected", message: `${p.name} est connecté en ce moment.` } as const;
  const token = newToken();
  p.tokenHash = hashToken(token);
  addJournal(game, Date.now(), { kind: "join", by: p.id, text: "a repris sa place sur un autre appareil." });
  changed(game);
  return { playerId: p.id, token } as const;
}

export function publicInfo(game: GameState) {
  return {
    code: game.code,
    status: game.status,
    players: activePlayers(game).map((p) => ({ id: p.id, name: p.name, color: p.color, connected: isConnected(game.code, p.id) })),
    full: activePlayers(game).length >= MAX_PLAYERS,
  };
}

export function act(game: GameState, playerId: string, action: ClientAction): ActionResult {
  const outbox: PushPayload[] = [];
  const res = applyAction(game, makeCtx(game, outbox), playerId, action);
  // On diffuse après chaque action (vues, journal, présence) : simple et sûr.
  changed(game);
  flushPush(game, outbox);
  return res;
}

export function subscribe(game: GameState, playerId: string, send: Sub["send"]): () => void {
  const sub: Sub = { id: ++reg.subSeq, playerId, send };
  let set = reg.subs.get(game.code);
  if (!set) reg.subs.set(game.code, (set = new Set()));
  const wasConnected = isConnected(game.code, playerId);
  set.add(sub);
  ensureTick();
  const p = game.players.find((x) => x.id === playerId);
  if (p) p.lastSeen = Date.now();
  // Premier envoi immédiat, puis diffusion de la présence aux autres.
  send("state", JSON.stringify(project(game, playerId, (id) => isConnected(game.code, id), Date.now())));
  if (!wasConnected) scheduleBroadcast(game.code);
  return () => {
    set!.delete(sub);
    if (!isConnected(game.code, playerId)) scheduleBroadcast(game.code);
  };
}

export function addPushSub(game: GameState, playerId: string, sub: PushSub) {
  const list = (game.push[playerId] ??= []);
  if (!list.some((s) => s.endpoint === sub.endpoint)) list.push(sub);
  if (list.length > 3) list.splice(0, list.length - 3);
  changed(game);
}

export function removePushSub(game: GameState, playerId: string, endpoint?: string) {
  game.push[playerId] = endpoint ? (game.push[playerId] ?? []).filter((s) => s.endpoint !== endpoint) : [];
  changed(game);
}
