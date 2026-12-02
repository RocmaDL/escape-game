import "server-only";
import { END_CLOCK_MIN, fictionMinutes, fmtClock, TRIAL_CLOCK } from "@/shared/clock";
import { clampText, normalizeAddress, normalizeCode, normalizeTime } from "@/shared/normalize";
import type { ActionResult, AppId, ClientAction, JournalEntry, SearchResult } from "@/shared/types";
import { CONTACT_NAMES, onChoose, onConnect, onInput, onUnanswered, ringMs, type CallCtx, type DialogueResult } from "./scenario/calls";
import { ITEM_BY_ID, type ItemDef } from "./scenario/content";
import { TRIGGERS, UNSCALED_TRIGGERS, type Effect } from "./scenario/events";
import {
  AUTOREPLY,
  CONTACTS,
  ENVELOPE_GOT,
  LAWYER,
  DEPOSITION,
  ENVELOPES,
  PLACES,
  PROFILES,
  PUZZLES,
  THREADS,
  type ProfileDef,
  type PuzzleDef,
} from "./scenario/world";
import { activePlayers, nextId, type CallState, type GameState, type Scheduled } from "./state";
import { socialSearch, webOpenable } from "./social-search";
import { PUBLIC_AVATARS } from "./scenario/extra/social2";
import type { MsgItem } from "@/shared/types";

export interface PushPayload {
  title: string;
  body: string;
  link: string;
  tag: string;
  exclude?: string;
}

export interface EngineCtx {
  now: number;
  isConnected: (playerId: string) => boolean;
  push: (p: PushPayload) => void;
}

export const TIME_SCALE = (() => {
  const v = Number(process.env.AFW_TIME_SCALE ?? "1");
  return Number.isFinite(v) && v > 0 ? v : 1;
})();

const RING_TIMEOUT = 35_000;
const LEADER_GRACE = 12_000;
const CALL_LINGER = 5_000;
const ATTEMPT_COOLDOWN = 1_200;

const lastAttempt = new Map<string, number>();

// ————————————————————————————————— utilitaires

/** Heure de la fiction (« H:MM ») à l’instant serveur `t`, sauts d’horloge compris. */
export function fictionClock(game: GameState, t: number): string {
  return fmtClock(fictionMinutes(game.startedAt, game.clock, t));
}

/** Fait sauter l’horloge de la fiction à `min` (minutes depuis minuit) à l’instant `at`. */
function jumpClock(game: GameState, at: number, min: number, rate = 1) {
  game.clock = [...(game.clock ?? []).filter((j) => j.at < at), { at, min, rate }];
}

function playerName(game: GameState, id: string | null | undefined): string {
  if (!id) return "Quelqu’un";
  return game.players.find((p) => p.id === id)?.name ?? "Quelqu’un";
}

export function addJournal(game: GameState, now: number, e: Omit<JournalEntry, "id" | "t">) {
  game.journal.push({ id: nextId(game, "j"), t: now, ...e });
  if (game.journal.length > 600) game.journal.splice(0, game.journal.length - 600);
}

function addNotif(game: GameState, now: number, n: { app: AppId | "systeme"; title: string; body: string; link: string; silent?: boolean }) {
  game.notifications.push({ id: nextId(game, "n"), t: now, ...n });
  if (game.notifications.length > 60) game.notifications.splice(0, game.notifications.length - 60);
}

function short(text: string | undefined, n = 110): string {
  if (!text) return "";
  return text.length > n ? text.slice(0, n - 1) + "…" : text;
}

function threadOf(id: string) {
  return THREADS.find((t) => t.id === id);
}

function linkFor(def: ItemDef): { app: AppId; link: string } {
  switch (def.kind) {
    case "msg":
    case "request": {
      const th = threadOf(def.thread);
      const app = th?.app ?? "messages";
      return { app, link: `#/${app}/${def.thread}` };
    }
    case "mail":
      return { app: "gmaille", link: `#/gmaille/${def.id}` };
    case "story":
      return { app: "instagrim", link: `#/instagrim/story/${def.id}` };
    case "post":
      return { app: "facebouc", link: `#/facebouc/${def.id}` };
    case "article":
      return { app: "navigateur", link: `#/navigateur/${def.id}` };
    case "photo":
    case "video":
      return { app: "galerie", link: `#/galerie/${def.id}` };
    case "note":
      return { app: "notes", link: `#/notes/${def.id}` };
    default:
      return { app: "galerie", link: `#/view/${def.id}` };
  }
}

/** Les pièces jointes d’un élément livré sont livrées avec lui (silencieusement). */
function attachmentRefs(def: ItemDef): string[] {
  const out: string[] = [];
  if ((def.kind === "msg" || def.kind === "mail") && def.att) {
    for (const a of def.att) {
      if (a.type === "doc") out.push(a.doc);
      if (a.type === "video") out.push(a.video);
      if (a.type === "article") out.push(a.article);
      if (a.type === "story") out.push(a.story);
      if (a.type === "image" && a.item) out.push(a.item);
    }
  }
  return out;
}

const PUSH_THREADS = new Set(["t-avocat", "w-jojo", "w-camille", "w-gaetan"]);

function deliver(game: GameState, ctx: EngineCtx, ids: string[], silent: boolean, quiet = false) {
  for (const id of ids) {
    const def = ITEM_BY_ID.get(id);
    if (!def || game.delivered[id]) continue;
    game.delivered[id] = ctx.now;
    for (const ref of attachmentRefs(def)) {
      if (!game.delivered[ref] && ITEM_BY_ID.has(ref)) game.delivered[ref] = ctx.now;
    }
    if (silent || def.notify === false) continue;

    const target = linkFor(def);
    const link = target.link;
    let app: AppId | "systeme" = target.app;
    let title = "";
    let body = "";
    if (def.notify) {
      title = def.notify.title;
      body = def.notify.body;
    } else if (def.kind === "msg") {
      const th = threadOf(def.thread);
      title = th?.group ? `${th.title}` : th?.title ?? def.from;
      body = (th?.group ? `${def.from} : ` : "") + (def.text ? short(def.text) : "📎 Pièce jointe");
    } else if (def.kind === "request") {
      title = threadOf(def.thread)?.title ?? "Messages";
      body = short(def.prompt);
    } else if (def.kind === "mail") {
      title = def.from;
      body = def.subject;
    } else if (def.kind === "post") {
      title = def.group ?? def.author;
      body = `${def.author} : ${short(def.text, 80)}`;
    } else if (def.kind === "article") {
      // SYS-53 : un article de La Voix de Valmont arrive par son appli d’actualité, comme sur
      // un vrai téléphone (l’article s’ouvre toujours dans le Navigateur). Les archives passent
      // par la rubrique « Archives ».
      title = def.site;
      body = def.id === "art-batte" ? `Archives · ${def.title}` : def.title;
      if (def.site === "La Voix de Valmont") app = "lavoix";
    } else if (def.kind === "story") {
      title = "Instagrim";
      body = `${def.account} a publié une story`;
    } else continue;

    addNotif(game, ctx.now, { app, title, body, link, ...(quiet ? { silent: true } : {}) });
    if ((def.kind === "msg" || def.kind === "request") && PUSH_THREADS.has(def.thread)) {
      ctx.push({ title, body, link, tag: `msg-${def.thread}` });
    }
    if (def.kind === "msg" && def.thread === "t-avocat" && def.tag !== "trial") {
      addJournal(game, ctx.now, { kind: "lawyer", text: `Message de l’avocat : « ${short(def.text, 90)} »`, link });
    }
    if (def.kind === "request") {
      addJournal(game, ctx.now, { kind: "lawyer", text: `L’avocat demande : « ${short(def.prompt, 90)} »`, link });
    }
  }
}

function fire(game: GameState, ctx: EngineCtx, trigger: string) {
  const steps = TRIGGERS[trigger];
  if (!steps) return;
  const scale = UNSCALED_TRIGGERS.has(trigger) ? 1 : TIME_SCALE;
  steps.forEach((s, i) => {
    game.scheduled.push({ id: nextId(game, "s"), at: ctx.now + s.delay * 1000 * scale, trigger, step: i });
  });
}

function setFlag(game: GameState, ctx: EngineCtx, flag: string) {
  if (game.flags[flag]) return;
  game.flags[flag] = ctx.now;
  fire(game, ctx, `flag:${flag}`);
  if (flag === "depositionReady") askQuestion(game, ctx, 0, 2500);
}

// ————————————————————————————————— messages dynamiques (réponses tapées, contacts)

const LAWYER_NAME = "Maître Lacombe-Fontaine";

function scheduleReply(game: GameState, ctx: EngineCtx, thread: string, from: string, text: string, delayMs: number, extra: Partial<MsgItem> = {}, after?: Scheduled["after"]) {
  const at = ctx.now + delayMs;
  const id = nextId(game, "d");
  game.typing[thread] = Math.max(game.typing[thread] ?? 0, at);
  game.scheduled.push({ id: nextId(game, "s"), at, trigger: "__dyn", step: 0, dyn: { kind: "msg", id, thread, from, text, at: "", t: at, ...extra }, after });
}

function meSays(game: GameState, ctx: EngineCtx, thread: string, text: string, by: string) {
  const id = nextId(game, "d");
  game.dynItems[id] = { kind: "msg", id, thread, from: "me", text, at: "", t: ctx.now, by, tag: "reply" };
}

function deliverDyn(game: GameState, ctx: EngineCtx, s: Scheduled) {
  const m = s.dyn!;
  game.dynItems[m.id] = { ...m, t: ctx.now };
  if ((game.typing[m.thread] ?? 0) <= ctx.now) delete game.typing[m.thread];
  const th = THREADS.find((t) => t.id === m.thread);
  const link = `#/${th?.app ?? "messages"}/${m.thread}`;
  addNotif(game, ctx.now, { app: th?.app ?? "messages", title: th?.title ?? m.from, body: short(m.text), link });
  if (m.thread === "t-avocat") ctx.push({ title: LAWYER_NAME, body: short(m.text), link, tag: "msg-t-avocat" });
  // Les effets arrivent un peu après la réponse, pour que le fil se lise dans l’ordre.
  if (s.after) game.scheduled.push({ id: nextId(game, "s"), at: ctx.now + 1200, trigger: "__after", step: 0, after: s.after });
}

function applyAfter(game: GameState, ctx: EngineCtx, after: NonNullable<Scheduled["after"]>) {
  if (after.open) openEnvelope(game, ctx, after.open, after.by ?? null);
  if (after.flag) setFlag(game, ctx, after.flag);
  if (after.trial) startTrial(game, ctx);
}

function askQuestion(game: GameState, ctx: EngineCtx, step: number, delay = 1400) {
  game.deposition.step = step;
  const q = DEPOSITION.questions[step];
  const intro = step === 0 && game.deposition.attempts === 0 ? `${LAWYER.depositionIntro} ` : "";
  scheduleReply(game, ctx, "t-avocat", LAWYER_NAME, `${intro}${LAWYER.questionPrefix(step)}${q.q}`, delay, { tag: "question" });
}

function startTrial(game: GameState, ctx: EngineCtx) {
  if (game.status !== "playing") return;
  game.deposition.solved = true;
  game.status = "trial";
  addJournal(game, ctx.now, { kind: "ending", text: "L’audience commence. L’avocat commente en direct." });
  ctx.push({ title: "L’Afterwork", body: "L’audience commence ! Suis-la en direct.", link: "#/", tag: "trial" });
  trialClock(game, ctx);
  fire(game, ctx, "accused");
}

/**
 * Saut dans le temps de l’audience : l’horloge passe à 9:00 au premier SMS de l’avocat
 * (déclencheur « accused », délai 1 s), puis file à 2 minutes de fiction par seconde pour
 * que 9:52 tombe sur le dernier SMS. La fin (endGame) la ramène au pas normal, à 10:00.
 */
function trialClock(game: GameState, ctx: EngineCtx) {
  jumpClock(game, ctx.now + 1000, TRIAL_CLOCK.min, TRIAL_CLOCK.rate);
}

function giveHint(game: GameState, ctx: EngineCtx, by: string): { ok: boolean; text: string } {
  const cur = currentPuzzle(game);
  if (!cur) return { ok: false, text: LAWYER.hintNone };
  if (!cur.ready) return { ok: false, text: LAWYER.hintWait };
  const given = game.hints[cur.id] ?? 0;
  if (given >= 3) return { ok: false, text: `Je vous ai tout dit : ${PUZZLES[cur.id].hints[2]}` };
  game.hints[cur.id] = given + 1;
  const text = PUZZLES[cur.id].hints[given];
  addJournal(game, ctx.now, { kind: "hint", by, text: `a demandé une aide à l’avocat (${given + 1}/3) : « ${text} »` });
  return { ok: true, text };
}

const HINT_RE = /^\s*(aide|aidez|indice|help|je bloque|on bloque|bloqu|un indice|💡|\?+\s*$)/i;

function openEnvelope(game: GameState, ctx: EngineCtx, n: number, by: string | null) {
  if (game.envelopes[n]) return;
  game.envelopes[n] = { by, at: ctx.now };
  addJournal(game, ctx.now, {
    kind: "envelope",
    by,
    text: by ? `a permis à l’avocat d’obtenir ${ENVELOPE_GOT[n]} (étape ${n} sur 6)` : `L’avocat a obtenu ${ENVELOPE_GOT[n]} (étape ${n} sur 6)`,
  });
  ctx.push({ title: "L’Afterwork", body: `L’avocat a obtenu ${ENVELOPE_GOT[n]}`, link: "#/messages/t-avocat", tag: `env-${n}` });
  fire(game, ctx, `env:${n}`);
}

function applyEffects(game: GameState, ctx: EngineCtx, effects: Effect[], by: string | null = null) {
  for (const e of effects) {
    if ("deliver" in e) deliver(game, ctx, e.deliver, !!e.silent, !!e.quiet);
    else if ("openEnvelope" in e) openEnvelope(game, ctx, e.openEnvelope, by);
    else if ("flag" in e) setFlag(game, ctx, e.flag);
    else if ("notify" in e) addNotif(game, ctx.now, e.notify);
    else if ("incomingCall" in e) startIncomingCall(game, ctx, e.incomingCall);
    else if ("end" in e) endGame(game, ctx);
  }
}

function endGame(game: GameState, ctx: EngineCtx) {
  if (game.status === "ended") return;
  game.status = "ended";
  game.endedAt = ctx.now;
  jumpClock(game, ctx.now, Math.max(END_CLOCK_MIN, fictionMinutes(game.startedAt, game.clock, ctx.now)));
  addJournal(game, ctx.now, { kind: "ending", text: "Max est libéré. Fin de l’enquête." });
  ctx.push({ title: "L’Afterwork", body: "Verdict : Max est libre ! 🎉", link: "#/", tag: "end" });
}

/** Avance l’horloge : événements programmés, sonneries, décrocheur perdu. Idempotent. */
export function processDue(game: GameState, ctx: EngineCtx): boolean {
  let changed = false;
  for (let guard = 0; guard < 50; guard++) {
    const due = game.scheduled.filter((s) => s.at <= ctx.now).sort((a, b) => a.at - b.at);
    if (!due.length) break;
    const s = due[0];
    game.scheduled = game.scheduled.filter((x) => x.id !== s.id);
    if (s.trigger === "__ask0") {
      if (!game.deposition.solved) askQuestion(game, ctx, 0);
      changed = true;
      continue;
    }
    if (s.trigger === "__after" && s.after) {
      applyAfter(game, ctx, s.after);
      changed = true;
      continue;
    }
    if (s.trigger === "__vm" && s.dyn) {
      deliverVoicemail(game, ctx, s.dyn);
      changed = true;
      continue;
    }
    if (s.dyn) {
      deliverDyn(game, ctx, s);
      changed = true;
      continue;
    }
    const step = TRIGGERS[s.trigger]?.[s.step];
    if (step) applyEffects(game, ctx, step.effects);
    changed = true;
  }

  const call = game.call;
  if (call) {
    if (call.state === "ringing" && ctx.now - call.startedAt > RING_TIMEOUT) {
      call.state = "ended";
      call.endedAt = ctx.now;
      call.endedReason = "missed";
      game.callLog.push({ id: call.id, contact: call.contact, contactName: CONTACT_NAMES[call.contact] ?? call.contact, direction: "in", missed: true, t: ctx.now });
      addJournal(game, ctx.now, { kind: "call", text: `Appel manqué de ${CONTACT_NAMES[call.contact]}. On peut rappeler depuis Téléphone.`, link: "#/telephone" });
      unanswered(game, ctx, call.contact, "missed");
      changed = true;
    }
    if (call.state === "active" && call.leaderId && !ctx.isConnected(call.leaderId)) {
      if (!call.leaderLostSince) {
        call.leaderLostSince = ctx.now;
      } else if (ctx.now - call.leaderLostSince > LEADER_GRACE) {
        call.lines.push({ id: nextId(game, "l"), who: "sys", text: `${playerName(game, call.leaderId)} a perdu la connexion. Un autre joueur peut reprendre l’appel.`, t: ctx.now });
        call.leaderId = null;
        call.leaderLostSince = undefined;
        changed = true;
      }
    } else if (call.leaderLostSince) {
      call.leaderLostSince = undefined;
    }
    if (call.state === "ended" && call.endedAt && ctx.now - call.endedAt > CALL_LINGER) {
      game.call = null;
      changed = true;
    }
  }
  return changed;
}

// ————————————————————————————————— appels

function callCtx(game: GameState, direction: "in" | "out"): CallCtx {
  return { flags: game.flags, isOpen: (n) => !!game.envelopes[n], direction };
}

function applyDialogue(game: GameState, ctx: EngineCtx, call: CallState, r: DialogueResult, by: string | null) {
  // Appel sortant qui sonne encore (SYS-80) : les répliques datent du décroché.
  let t = Math.max(ctx.now, call.answeredAt ?? ctx.now);
  for (const l of r.lines) {
    call.lines.push({ id: nextId(game, "l"), who: l.who, text: l.text, t });
    t += 1;
  }
  if (r.attempt) {
    game.stats.codesTried++;
    if (!r.attempt.ok) game.stats.codesWrong++;
    addJournal(game, ctx.now, {
      kind: "code",
      by,
      text: `a donné « ${r.attempt.value} » à ${r.attempt.label}`,
      value: r.attempt.value,
      ok: r.attempt.ok,
    });
    if (r.attempt.ok) game.solved[r.attempt.puzzle] = { by: by ?? "", value: r.attempt.value, t: ctx.now };
  }
  if (r.effects) applyEffects(game, ctx, r.effects, by);
  if (r.options) call.options = r.options;
  if (r.input !== undefined) call.input = r.input;
  else if (r.options) call.input = null;
  if (r.end) finishCall(game, ctx, call, "done");
}

function finishCall(game: GameState, ctx: EngineCtx, call: CallState, reason: CallState["endedReason"]) {
  if (call.state === "ended") return;
  const wasActive = call.state === "active";
  call.state = "ended";
  // Messagerie ou refus pendant la sonnerie (SYS-80) : l’appel dure le temps de la sonnerie
  // et de l’annonce, puis se termine ; raccrocher reste immédiat.
  const answered = call.answeredAt ?? ctx.now;
  const talk = call.lines.filter((l) => l.t >= answered).reduce((a, l) => a + 900 + l.text.length * 45, 0);
  call.endedAt = reason === "done" && answered > ctx.now ? answered + Math.min(14_000, talk) + 1200 : ctx.now;
  call.endedReason = reason;
  call.options = [];
  call.input = null;
  const name = CONTACT_NAMES[call.contact] ?? call.contact;
  const secs = Math.round((call.endedAt - answered) / 1000);
  const dur = wasActive && secs > 0 ? (secs < 60 ? `${secs} s` : `${Math.round(secs / 60)} min`) : undefined;
  game.callLog.push({ id: call.id, contact: call.contact, contactName: name, direction: call.direction, missed: false, t: ctx.now, dur });
  if (wasActive) {
    const dur = Math.max(1, Math.round((ctx.now - (call.answeredAt ?? call.startedAt)) / 1000));
    const said = call.lines.filter((l) => l.who === "them").map((l) => l.text);
    addJournal(game, ctx.now, {
      kind: "call",
      by: call.leaderId,
      text: `a parlé avec ${name} au téléphone (${dur < 60 ? `${dur} s` : `${Math.round(dur / 60)} min`}). Dernière réplique : « ${short(said[said.length - 1], 90)} »`,
      link: "#/telephone",
    });
  }
}

function startIncomingCall(game: GameState, ctx: EngineCtx, contact: string) {
  // Le rappel de Jojo n’a plus d’objet une fois la photo défloutée.
  if (contact === "jojo" && game.flags.deblurred) return;
  // Ligne occupée, ou conversation qui vient de se finir (son écran « Appel terminé » est encore
  // affiché, `endedAt` peut même être un peu dans le futur) : on retente dans 30 s. Sans ce
  // délai, un rappel en attente sonnait aussitôt et sa bannière « Appel entrant » passait
  // par-dessus l’appel qu’on venait d’avoir (partie à l’aveugle, appel de Jojo).
  const prev = game.call;
  if (prev && (prev.state !== "ended" || (!!prev.answeredAt && ctx.now - (prev.endedAt ?? 0) < 8000))) {
    game.scheduled.push({ id: nextId(game, "s"), at: ctx.now + 30_000, trigger: `__call:${contact}`, step: 0 });
    return;
  }
  game.stats.calls++;
  game.call = {
    id: nextId(game, "c"),
    contact,
    direction: "in",
    state: "ringing",
    leaderId: null,
    startedAt: ctx.now,
    lines: [],
    options: [],
    turn: 0,
  };
  ctx.push({ title: `Appel de ${CONTACT_NAMES[contact]}`, body: "Toucher pour répondre (le premier qui décroche mène l’appel)", link: "#/call", tag: "call" });
}

/**
 * Appel refusé ou manqué : l’appelant tombe sur la messagerie (scenario/calls.ts, onUnanswered).
 * Le message vocal arrive quelques secondes plus tard dans Téléphone › Messagerie, puis le
 * message écrit ; un rappel éventuel passe par le pseudo-déclencheur « __call:<contact> ».
 */
function unanswered(game: GameState, ctx: EngineCtx, contact: string, reason: "declined" | "missed") {
  const u = onUnanswered(contact, callCtx(game, "in"), reason);
  if (!u) return;
  const id = nextId(game, "vm");
  const at = ctx.now + 6000;
  game.scheduled.push({
    id: nextId(game, "s"), at, trigger: "__vm", step: 0,
    dyn: { kind: "msg", id, thread: "voicemail", from: u.from, at: "", t: at, voice: { ...u.voicemail, offline: true } },
  });
  if (u.msg) scheduleReply(game, ctx, u.msg.thread, u.msg.from, u.msg.text, 9000);
  if (u.recall) {
    if (contact === "jojo") game.flags.jojoRecall = ctx.now;
    game.scheduled.push({ id: nextId(game, "s"), at: ctx.now + u.recall * 1000 * TIME_SCALE, trigger: `__call:${contact}`, step: 0 });
  }
}

function deliverVoicemail(game: GameState, ctx: EngineCtx, m: MsgItem) {
  game.dynItems[m.id] = { ...m, t: ctx.now };
  addNotif(game, ctx.now, { app: "telephone", title: "Nouveau message vocal", body: `${m.from} · ${m.voice?.duration ?? ""}`, link: "#/telephone/messagerie" });
}

/** On a parlé à ce contact : ses rappels en attente (manqué, ligne occupée) n’ont plus d’objet. */
function dropRecalls(game: GameState, contact: string) {
  game.scheduled = game.scheduled.filter((s) => s.trigger !== `__call:${contact}`);
}

// Les rappels « ligne occupée » passent par un pseudo-déclencheur.
for (const c of Object.keys(CONTACT_NAMES)) TRIGGERS[`__call:${c}`] = [{ delay: 0, effects: [{ incomingCall: c }] }];

// ————————————————————————————————— codes

function check(p: PuzzleDef, raw: string): boolean {
  const v = p.normalizer === "address" ? normalizeAddress(raw) : p.normalizer === "time" ? normalizeTime(raw) : normalizeCode(raw);
  return p.answers.includes(v);
}

const PUZZLE_OPENS: Record<string, number> = { env2: 2, env3: 3, env4: 4, env5: 5 };

function throttled(game: GameState, playerId: string, now: number): boolean {
  const k = `${game.code}:${playerId}`;
  const last = lastAttempt.get(k) ?? 0;
  if (now - last < ATTEMPT_COOLDOWN) return true;
  lastAttempt.set(k, now);
  return false;
}

// ————————————————————————————————— aides

function currentPuzzle(game: GameState): { id: string; ready: boolean } | null {
  if (!game.phoneUnlocked) return { id: "phone", ready: true };
  if (!game.solved.env2) return { id: "env2", ready: !!game.delivered["req-env2"] };
  if (!game.solved.env3) return { id: "env3", ready: !!game.delivered["req-env3"] };
  if (!game.flags.videoHacked) return { id: "video", ready: !!game.envelopes[3] };
  if (!game.solved.env4) return { id: "env4", ready: !!game.delivered["req-env4"] };
  if (!game.solved.env5) return { id: "env5", ready: !!game.delivered["req-env5"] };
  if (!game.flags.deblurred) return { id: "env6", ready: !!game.envelopes[5] };
  return null;
}

export function hintsView(game: GameState) {
  const cur = currentPuzzle(game);
  if (!cur || !cur.ready) return null;
  const p = PUZZLES[cur.id];
  const given = game.hints[cur.id] ?? 0;
  return { puzzle: cur.id, label: p.label, given, max: 3, messages: p.hints.slice(0, given) };
}

// ————————————————————————————————— profils et recherche

export function profileAvailable(game: GameState, p: ProfileDef): boolean {
  if (!p.requires) return true;
  if (game.flags[p.requires]) return true;
  if (p.handle === "enzo.vanderbeck" && game.envelopes[4]) return true;
  return false;
}

// [Social 2] Recherches du Navigateur, d’Instagrim et de Mapz : server/social-search.ts.
function search(game: GameState, app: string, q: string): SearchResult[] {
  return socialSearch(game, app, q, (p) => profileAvailable(game, p));
}

// ————————————————————————————————— découvertes notables (journal)

const NOTABLE: Record<string, string> = {
  "story-parking": "la story du parking (0 h 28)",
  "story-depart": "la story du départ (0 h 30)",
  gps: "l’historique GPS de la nuit",
  wifi: "les réseaux Wi-Fi captés",
  "fb-gerard": "le post « Voisins vigilants »",
  "art-rodeo": "l’article sur les rodéos de SUV jaunes",
  "vid-cam": "la vidéo de la DingDong Cam",
  "vid-dance": "la vidéo « Boney M »",
  "place:burger": "le Burger Titan dans Mapz",
  "profile:labestia": "le compte @labestia",
  "profile:enzo.vanderbeck": "le compte d’Enzo Vanderbeck",
  "ph-radar-flou": "la photo du radar",
  "ph-radar-net": "la photo du radar défloutée",
  "vid-rec22": "l’enregistrement de 22 h",
};

function pieceTitle(ref: string): string | null {
  for (const e of ENVELOPES) for (const p of e.pieces) if (p.ref === ref) return p.title.charAt(0).toLowerCase() + p.title.slice(1);
  return null;
}

// ————————————————————————————————— actions

function err(error: string, message: string): ActionResult {
  return { ok: false, error, message };
}

export function applyAction(game: GameState, ctx: EngineCtx, playerId: string, action: ClientAction): ActionResult {
  const me = game.players.find((p) => p.id === playerId && !p.left);
  if (!me) return err("not-player", "Tu ne fais pas partie de cette partie.");
  me.lastSeen = ctx.now;
  processDue(game, ctx);

  const playing = game.status === "playing" || game.status === "trial" || game.status === "ended";

  switch (action.type) {
    case "rename": {
      if (game.status !== "lobby") return err("started", "La partie a commencé.");
      const name = clampText(action.name, 18);
      if (!name) return err("name", "Choisis un pseudo.");
      if (activePlayers(game).some((p) => p.id !== me.id && p.name.toLowerCase() === name.toLowerCase())) return err("name-taken", "Ce pseudo est déjà pris.");
      me.name = name;
      me.color = Math.max(0, Math.min(3, action.color | 0));
      return { ok: true };
    }

    case "start": {
      if (game.status !== "lobby") return { ok: true };
      game.status = "playing";
      game.startedAt = ctx.now;
      addJournal(game, ctx.now, { kind: "start", by: me.id, text: "a lancé la partie. 7 h 02, commissariat central de Valmont." });
      addJournal(game, ctx.now, { kind: "lawyer", text: "Sur l’écran de verrouillage, un message d’un numéro inconnu : l’avocat demande de confirmer votre identité.", link: "#/" });
      ctx.push({ title: "L’Afterwork", body: `${me.name} a lancé la partie. Rejoins la cellule !`, link: "#/", tag: "start", exclude: me.id });
      return { ok: true };
    }

    case "unlock": {
      if (!playing) return err("not-started", "La partie n’a pas commencé.");
      if (game.phoneUnlocked) return { ok: true, data: { already: true } };
      const raw = clampText(action.code, 12);
      if (!/^\d{1,12}$/.test(raw)) return err("format", "Le code est fait de chiffres.");
      if (throttled(game, me.id, ctx.now)) return err("slow", "Doucement…");
      const ok = check(PUZZLES.phone, raw);
      game.stats.codesTried++;
      if (!ok) game.stats.codesWrong++;
      addJournal(game, ctx.now, { kind: "code", by: me.id, text: "a tenté le code du téléphone", value: raw, ok });
      if (!ok) return err("wrong", "Ce n’est pas le bon code.");
      game.phoneUnlocked = true;
      game.unlockedBy = me.id;
      game.unlockedAt = ctx.now;
      game.solved.phone = { by: me.id, value: raw, t: ctx.now };
      addJournal(game, ctx.now, { kind: "system", by: me.id, text: "a déverrouillé le téléphone du héros, pour tout le groupe." });
      fire(game, ctx, "unlock");
      processDue(game, ctx);
      return { ok: true };
    }

    case "answer": {
      const def = ITEM_BY_ID.get(action.request);
      if (!def || def.kind !== "request" || !game.delivered[def.id]) return err("unknown", "Cette demande n’existe pas.");
      if (game.solved[def.puzzle]) return { ok: true, data: { already: true } };
      const raw = clampText(action.value, 60);
      if (!raw) return err("empty", "Écris une réponse.");
      if (throttled(game, me.id, ctx.now)) return err("slow", "Doucement…");
      const ok = check(PUZZLES[def.puzzle], raw);
      game.stats.codesTried++;
      if (!ok) game.stats.codesWrong++;
      addJournal(game, ctx.now, { kind: "code", by: me.id, text: "a répondu à l’avocat", value: raw, ok, link: `#/messages/${def.thread}` });
      if (!ok) return err("wrong", "Ce n’est pas le bon code.");
      game.solved[def.puzzle] = { by: me.id, value: raw, t: ctx.now };
      const n = PUZZLE_OPENS[def.puzzle];
      if (n) openEnvelope(game, ctx, n, me.id);
      processDue(game, ctx);
      return { ok: true };
    }

    case "say": {
      if (!game.phoneUnlocked) return err("locked", "Le téléphone est verrouillé.");
      const th = THREADS.find((t) => t.id === action.thread);
      if (!th || !Object.values(game.delivered).length) return err("unknown", "Conversation inconnue.");
      const text = clampText(action.text ?? "", 200);
      if (!text && !action.choice) return err("empty", "Message vide.");
      if (throttled(game, me.id, ctx.now)) return err("slow", "Doucement…");

      if (th.id !== "t-avocat") {
        meSays(game, ctx, th.id, text, me.id);
        const ar = AUTOREPLY[th.id];
        if (ar && ctx.now - (game.lastAutoReply[th.id] ?? 0) > 20_000) {
          game.lastAutoReply[th.id] = ctx.now;
          const line = ar.lines[Math.floor(Math.random() * ar.lines.length)];
          scheduleReply(game, ctx, th.id, ar.from, line, 2500 + Math.random() * 2500);
        }
        return { ok: true };
      }

      // — Déposition : les choix viennent des réponses suggérées.
      const d = game.deposition;
      if (game.flags.depositionReady && !d.solved && d.step >= 0 && action.choice && action.choice !== "hint") {
        const q = DEPOSITION.questions[d.step];
        const opt = q.options.find((o) => o.id === action.choice);
        if (!opt) return err("option", "Ce choix n’est plus proposé.");
        meSays(game, ctx, th.id, opt.label, me.id);
        d.draft[q.id] = opt.id;
        if (d.step < DEPOSITION.questions.length - 1) {
          askQuestion(game, ctx, d.step + 1);
          return { ok: true };
        }
        d.attempts++;
        const ok = DEPOSITION.questions.every((x) => DEPOSITION.answers[x.id] === d.draft[x.id]);
        const summary = DEPOSITION.questions.map((x) => x.options.find((o) => o.id === d.draft[x.id])?.label).join(" · ");
        addJournal(game, ctx.now, { kind: "code", by: me.id, text: "a déposé devant le juge", value: summary, ok });
        d.step = -2;
        if (ok) {
          scheduleReply(game, ctx, th.id, LAWYER_NAME, "C’est limpide. Je file au tribunal. Restez près de votre téléphone : je vous raconte tout en direct.", 1600, {}, { trial: true });
          return { ok: true, data: { verdict: "ok" } };
        }
        const fe = DEPOSITION.falseEndings[d.draft.volant];
        const verdictText = fe ?? DEPOSITION.reject;
        d.lastVerdict = { t: ctx.now, kind: fe ? "fausse-fin" : "rejet", text: verdictText, by: me.id };
        d.draft = {};
        scheduleReply(game, ctx, th.id, LAWYER_NAME, fe ? `Imaginons que je plaide cela… ${fe}` : verdictText, 1800);
        game.scheduled.push({ id: nextId(game, "s"), at: ctx.now + 2600, trigger: "__ask0", step: 0 });
        return { ok: true, data: { verdict: fe ? "fausse-fin" : "rejet", text: verdictText } };
      }

      // — Indice demandé (réponse suggérée ou mots-clés).
      if (action.choice === "hint" || HINT_RE.test(text)) {
        meSays(game, ctx, th.id, text || LAWYER.hintAsk, me.id);
        const h = giveHint(game, ctx, me.id);
        scheduleReply(game, ctx, th.id, LAWYER_NAME, h.ok ? `Un indice, puisque vous me le demandez : ${h.text}` : h.text, 1500, h.ok ? { tag: "hint" } : {});
        return { ok: true };
      }

      meSays(game, ctx, th.id, text, me.id);
      // — Réponse à la demande en cours.
      const pending = Object.keys(game.delivered)
        .map((id) => ITEM_BY_ID.get(id))
        .filter((x): x is Extract<ItemDef, { kind: "request" }> => !!x && x.kind === "request" && x.thread === th.id && !game.solved[x.puzzle])
        .sort((a, b) => game.delivered[a.id] - game.delivered[b.id])[0];
      if (!pending) {
        if (ctx.now - (game.lastAutoReply[th.id] ?? 0) > 15_000) {
          game.lastAutoReply[th.id] = ctx.now;
          scheduleReply(game, ctx, th.id, LAWYER_NAME, LAWYER.idle[Math.floor(Math.random() * LAWYER.idle.length)], 2200);
        }
        return { ok: true };
      }
      // Demande chiffrée et message sans aucun chiffre (« Oui c’est moi ») : ce n’est pas un essai.
      if (pending.input.kind === "digits" && !/[0-9]/.test(text)) {
        if (ctx.now - (game.lastAutoReply[th.id] ?? 0) > 15_000) {
          game.lastAutoReply[th.id] = ctx.now;
          scheduleReply(game, ctx, th.id, LAWYER_NAME, `J’ai besoin de ${pending.input.length} chiffres, Monsieur Duroc. Rien d’autre.`, 1800);
        }
        return { ok: true };
      }
      const ok = check(PUZZLES[pending.puzzle], text);
      game.stats.codesTried++;
      if (!ok) game.stats.codesWrong++;
      addJournal(game, ctx.now, { kind: "code", by: me.id, text: "a répondu à l’avocat", value: text, ok, link: "#/messages/t-avocat" });
      if (!ok) {
        scheduleReply(game, ctx, th.id, LAWYER_NAME, LAWYER.wrong[game.stats.codesWrong % LAWYER.wrong.length], 1600);
        return { ok: true, data: { correct: false } };
      }
      game.solved[pending.puzzle] = { by: me.id, value: text, t: ctx.now };
      const n = PUZZLE_OPENS[pending.puzzle];
      scheduleReply(game, ctx, th.id, LAWYER_NAME, LAWYER.ack[pending.puzzle] ?? "Parfait.", 1400, {}, n ? { open: n, by: me.id } : undefined);
      return { ok: true, data: { correct: true } };
    }

    case "view": {
      const ref = clampText(action.ref, 80);
      const def = ITEM_BY_ID.get(ref);
      const known =
        (def && game.delivered[ref]) ||
        (ref.startsWith("thread:") && THREADS.some((t) => `thread:${t.id}` === ref)) ||
        (ref.startsWith("profile:") && game.profilesSeen.includes(ref.slice(8))) ||
        (ref.startsWith("place:") && PLACES.some((p) => `place:${p.id}` === ref));
      if (!known) return { ok: true };
      const viewers = (game.views[ref] ??= []);
      const first = viewers.length === 0;
      if (!viewers.includes(me.id)) viewers.push(me.id);
      if (first) {
        const title = pieceTitle(ref) ?? NOTABLE[ref];
        if (title) addJournal(game, ctx.now, { kind: "discovery", by: me.id, text: `a découvert ${title}`, link: ref.startsWith("thread:") ? undefined : `#/view/${ref}` });
      }
      return { ok: true };
    }

    case "chat": {
      const text = clampText(action.text, 400);
      if (!text) return err("empty", "Message vide.");
      game.chat.push({ id: nextId(game, "m"), t: ctx.now, by: me.id, text });
      if (game.chat.length > 400) game.chat.splice(0, game.chat.length - 400);
      ctx.push({ title: `${me.name} (équipe)`, body: short(text, 120), link: "#/equipe/messages", tag: "chat", exclude: me.id });
      return { ok: true };
    }

    case "react": {
      const msg = game.chat.find((m) => m.id === action.entry);
      if (msg && ["👍", "😂", "😱", "🤔", "🔥"].includes(action.emoji)) msg.react = msg.react === action.emoji ? undefined : action.emoji;
      return { ok: true };
    }

    case "hint": {
      const cur = currentPuzzle(game);
      if (!cur) return err("none", "Vous avez tout ce qu’il faut. Préparez la déposition.");
      if (!cur.ready) return err("wait", "L’avocat travaille encore. Il vous écrira bientôt.");
      const given = game.hints[cur.id] ?? 0;
      if (given >= 3) return err("max", "L’avocat vous a déjà tout dit.");
      game.hints[cur.id] = given + 1;
      const text = PUZZLES[cur.id].hints[given];
      if (cur.id !== "phone") {
        const id = `hint-${cur.id}-${given + 1}`;
        game.dynItems[id] = { kind: "msg", id, thread: "t-avocat", from: "Maître Lacombe-Fontaine", at: "", text: `Un indice, puisque vous me le demandez : ${text}`, tag: "hint", t: ctx.now };
      }
      addJournal(game, ctx.now, { kind: "hint", by: me.id, text: `a demandé une aide à l’avocat (${given + 1}/3) : « ${text} »` });
      return { ok: true, data: { text } };
    }

    case "call": {
      if (!game.phoneUnlocked) return err("locked", "Le téléphone est verrouillé.");
      if (!CONTACT_NAMES[action.contact]) return err("unknown", "Contact inconnu.");
      if (game.call && game.call.state !== "ended") return err("busy", "Un appel est déjà en cours.");
      game.stats.calls++;
      const call: CallState = {
        id: nextId(game, "c"),
        contact: action.contact,
        direction: "out",
        state: "active",
        leaderId: me.id,
        startedAt: ctx.now,
        // Ça sonne avant que le correspondant (ou sa messagerie) décroche (SYS-80).
        answeredAt: ctx.now + ringMs(action.contact, callCtx(game, "out")),
        lines: [],
        options: [],
        turn: 0,
      };
      game.call = call;
      dropRecalls(game, action.contact);
      addJournal(game, ctx.now, { kind: "call", by: me.id, text: `appelle ${CONTACT_NAMES[action.contact]}. Les autres peuvent suivre l’appel.`, link: "#/call" });
      applyDialogue(game, ctx, call, onConnect(action.contact, callCtx(game, "out")), me.id);
      return { ok: true };
    }

    case "call-answer": {
      const call = game.call;
      if (!call || call.state !== "ringing") return err("gone", "L’appel est terminé.");
      call.state = "active";
      call.leaderId = me.id;
      call.answeredAt = ctx.now;
      dropRecalls(game, call.contact);
      addJournal(game, ctx.now, { kind: "call", by: me.id, text: `a décroché : appel de ${CONTACT_NAMES[call.contact]}.`, link: "#/call" });
      applyDialogue(game, ctx, call, onConnect(call.contact, callCtx(game, "in")), me.id);
      return { ok: true };
    }

    case "call-decline": {
      const call = game.call;
      if (!call || call.state !== "ringing") return { ok: true };
      call.state = "ended";
      call.endedAt = ctx.now;
      call.endedReason = "declined";
      game.callLog.push({ id: call.id, contact: call.contact, contactName: CONTACT_NAMES[call.contact], direction: "in", missed: true, t: ctx.now, label: "refusé" });
      addJournal(game, ctx.now, { kind: "call", by: me.id, text: `a refusé l’appel de ${CONTACT_NAMES[call.contact]}. On peut rappeler depuis Téléphone.` });
      unanswered(game, ctx, call.contact, "declined");
      return { ok: true };
    }

    case "call-choose":
    case "call-input": {
      const call = game.call;
      if (!call || call.state !== "active") return err("gone", "L’appel est terminé.");
      if (call.leaderId !== me.id) return err("not-leader", `C’est ${playerName(game, call.leaderId)} qui mène l’appel.`);
      if (action.type === "call-choose") {
        if (!call.options.some((o) => o.id === action.option)) return err("option", "Ce choix n’est plus disponible.");
        call.turn++;
        applyDialogue(game, ctx, call, onChoose(call.contact, action.option, callCtx(game, call.direction), call.turn), me.id);
      } else {
        if (!call.input) return err("no-input", "Rien à dire pour l’instant.");
        const v = clampText(action.value, 60);
        if (!v) return err("empty", "Écris quelque chose.");
        if (throttled(game, me.id, ctx.now)) return err("slow", "Doucement…");
        applyDialogue(game, ctx, call, onInput(call.contact, v, callCtx(game, call.direction)), me.id);
      }
      processDue(game, ctx);
      return { ok: true };
    }

    case "call-hangup": {
      const call = game.call;
      if (!call || call.state === "ended") return { ok: true };
      if (call.leaderId && call.leaderId !== me.id) return err("not-leader", `C’est ${playerName(game, call.leaderId)} qui mène l’appel.`);
      finishCall(game, ctx, call, "hangup");
      return { ok: true };
    }

    case "call-takeover": {
      const call = game.call;
      if (!call || call.state !== "active") return err("gone", "L’appel est terminé.");
      if (call.leaderId && call.leaderId !== me.id) return err("not-leader", `C’est ${playerName(game, call.leaderId)} qui mène l’appel.`);
      call.leaderId = me.id;
      call.lines.push({ id: nextId(game, "l"), who: "sys", text: `${me.name} reprend l’appel.`, t: ctx.now });
      return { ok: true };
    }

    case "accuse": {
      if (!game.flags.depositionReady) return err("not-ready", "L’avocat n’a pas encore demandé la déposition.");
      if (game.deposition.solved) return { ok: true };
      const a = action.answers ?? {};
      const qs = DEPOSITION.questions;
      if (!qs.every((q) => q.options.some((o) => o.id === a[q.id]))) return err("incomplete", "Réponds aux quatre questions.");
      game.deposition.attempts++;
      const ok = qs.every((q) => DEPOSITION.answers[q.id] === a[q.id]);
      const summary = qs.map((q) => q.options.find((o) => o.id === a[q.id])?.label).join(" · ");
      addJournal(game, ctx.now, { kind: "code", by: me.id, text: "a déposé devant le juge", value: summary, ok });
      if (ok) {
        game.deposition.solved = true;
        game.status = "trial";
        addJournal(game, ctx.now, { kind: "ending", by: me.id, text: "L’audience commence. L’avocat commente en direct." });
        ctx.push({ title: "L’Afterwork", body: "L’audience commence ! Suis-la en direct.", link: "#/", tag: "trial" });
        trialClock(game, ctx);
        fire(game, ctx, "accused");
        processDue(game, ctx);
        return { ok: true, data: { verdict: "ok" } };
      }
      const fe = DEPOSITION.falseEndings[a.volant];
      const verdict = fe
        ? { t: ctx.now, kind: "fausse-fin" as const, text: fe, by: me.id }
        : { t: ctx.now, kind: "rejet" as const, text: DEPOSITION.reject, by: me.id };
      game.deposition.lastVerdict = verdict;
      return { ok: true, data: { verdict: verdict.kind, text: verdict.text } };
    }

    case "search": {
      if (!game.phoneUnlocked) return err("locked", "Le téléphone est verrouillé.");
      const q = clampText(action.q, 60);
      return { ok: true, data: search(game, action.app, q) };
    }

    case "open": {
      // [Social 2] Le Navigateur ouvre une page trouvée par la recherche : livrée en silence.
      if (!game.phoneUnlocked) return err("locked", "Le téléphone est verrouillé.");
      const id = clampText(action.id, 60);
      if (!webOpenable(game, id)) return err("not-found", "Page introuvable.");
      deliver(game, ctx, [id], true);
      return { ok: true };
    }

    case "profile": {
      if (!game.phoneUnlocked) return err("locked", "Le téléphone est verrouillé.");
      const p = PROFILES.find((x) => x.handle === action.handle);
      if (!p || !profileAvailable(game, p)) return err("not-found", "Ce compte n’existe pas ou est privé.");
      if (!game.profilesSeen.includes(p.handle)) game.profilesSeen.push(p.handle);
      if (p.handle === "labestia") setFlag(game, ctx, "labestiaSeen");
      const ref = `profile:${p.handle}`;
      const viewers = (game.views[ref] ??= []);
      if (!viewers.length && NOTABLE[ref]) addJournal(game, ctx.now, { kind: "discovery", by: me.id, text: `a découvert ${NOTABLE[ref]}`, link: `#/instagrim/profile/${p.handle}` });
      if (!viewers.includes(me.id)) viewers.push(me.id);
      const { requires: _r, ...pub } = p;
      void _r;
      return { ok: true, data: { ...pub, following: p.following.filter((h) => { const f = PROFILES.find((x) => x.handle === h); return !f || profileAvailable(game, f) || h === "enzo.vanderbeck"; }) } };
    }

    case "leave": {
      me.left = true;
      addJournal(game, ctx.now, { kind: "join", by: me.id, text: "a quitté la partie. Sa place est libre." });
      if (game.call?.leaderId === me.id) game.call.leaderId = null;
      return { ok: true };
    }
  }
  return err("unknown-action", "Action inconnue.");
}

export function allowedMedia(game: GameState): Set<string> {
  const out = new Set<string>();
  const ids = [...Object.keys(game.delivered)];
  for (const id of ids) {
    const d = ITEM_BY_ID.get(id);
    if (!d) continue;
    if (d.kind === "photo") out.add(d.media);
    if (d.kind === "video") { out.add(d.poster); d.frames.forEach((f) => out.add(f.media)); }
    if (d.kind === "story") d.frames.forEach((f) => f.media && out.add(f.media));
    if (d.kind === "post") {
      if (d.media) out.add(d.media);
      if (d.avatar) out.add(d.avatar);
      if (d.share?.media) out.add(d.share.media);
      d.slides?.forEach((s) => s.media && out.add(s.media));
    }
    if (d.kind === "article" && d.media) out.add(d.media);
    if (d.kind === "article") d.blocks?.forEach((b) => b.k === "img" && out.add(b.media));
    if ((d.kind === "msg" || d.kind === "mail") && d.att) for (const a of d.att) if (a.type === "image") out.add(a.media);
    if (d.kind === "msg" && d.link?.media) out.add(d.link.media);
    if (d.kind === "mail" && d.blocks) for (const b of d.blocks) if ((b.k === "hero" || b.k === "card") && b.media) out.add(b.media);
  }
  // Photos de contact de l’annuaire : publiques, servies une fois le téléphone ouvert.
  if (game.phoneUnlocked) for (const c of CONTACTS) if (c.avatar) out.add(c.avatar);
  // [Social 2] Avatars : ceux des comptes publics dès l’ouverture du téléphone, ceux des
  // comptes verrouillés (@labestia, Enzo…) seulement une fois le compte disponible.
  if (game.phoneUnlocked) {
    for (const a of PUBLIC_AVATARS) out.add(a);
    for (const p of PROFILES) if (p.avatar && profileAvailable(game, p)) out.add(p.avatar);
  }
  for (const h of game.profilesSeen) {
    const p = PROFILES.find((x) => x.handle === h);
    p?.posts.forEach((x) => out.add(x.media));
    p?.stories.forEach((x) => out.add(x.media));
  }
  return out;
}

export function placeById(id: string) {
  return PLACES.find((p) => p.id === id);
}
