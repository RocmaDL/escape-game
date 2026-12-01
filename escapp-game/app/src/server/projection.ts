import "server-only";
import type { CallLogEntry, ClientState, Item, PublicPlayer } from "@/shared/types";
import { fictionClock, hintsView, TIME_SCALE } from "./engine";
import { CONTACT_NAMES } from "./scenario/calls";
import { ITEM_BY_ID } from "./scenario/content";
import { INITIAL_BADGES, NIGHT_NOTIFS } from "./scenario/extra";
import { CONTACTS, DEPOSITION, ENVELOPES, LAWYER, LOCK_NOTIFS, PUZZLES, THREADS } from "./scenario/world";
import { activePlayers, type GameState } from "./state";

// Journal d’appels d’avant la partie (une seule liste, servie par le serveur ; le client
// n’a plus de « décor » à lui). Dates au format de shared/fiction-date.ts.
const STATIC_CALLS: CallLogEntry[] = [
  { id: "sc-jos", contact: "josette", contactName: "Mamie Josette", direction: "in", missed: true, t: 0, at: "Dim. 11:20" },
  { id: "sc-jos-2", contact: "josette", contactName: "Mamie Josette", direction: "out", missed: false, t: 0, at: "Dim. 14:05" },
  { id: "sc-dent", contact: "dentiste", contactName: "Dr El Yazidi", direction: "in", missed: true, t: 0, at: "Mar. 9:04" },
  { id: "sc-dent-2", contact: "dentiste", contactName: "Dr El Yazidi", direction: "in", missed: true, t: 0, at: "Mar. 10:05" },
  { id: "sc-synd", contact: "gardien", contactName: "Gardien Beffroi (M. Ferreira)", direction: "out", missed: false, t: 0, at: "Lun. 12:40" },
  { id: "sc-luca", contact: "yannick", contactName: "Yannick · Proxi d’en bas", direction: "in", missed: false, t: 0, at: "Hier 18:12" },
  { id: "sc-syn", contact: "synergex", contactName: "Synergex – Standard", direction: "in", missed: true, t: 0, at: "Hier 18:52" },
  { id: "sc-jojo-0", contact: "jojo", contactName: "Jojo le Boss", direction: "out", missed: false, t: 0, at: "Hier 19:14" },
  { id: "sc-1", contact: "maman", contactName: "Maman 🙏", direction: "in", missed: true, t: 0, at: "6:58", count: 14 },
  { id: "sc-2", contact: "jojo", contactName: "Jojo le Boss", direction: "in", missed: true, t: 0, at: "6:41" },
  { id: "sc-3", contact: "camille", contactName: "❤️ Camille", direction: "in", missed: true, t: 0, at: "2:14" },
];

function suggestionsFor(game: GameState): ClientState["suggestions"] {
  const out: ClientState["suggestions"] = {};
  if (!game.phoneUnlocked) return out;
  const d = game.deposition;
  if (game.flags.depositionReady && !d.solved && d.step >= 0) {
    const q = DEPOSITION.questions[d.step];
    // Le choix n’est proposé qu’une fois la question affichée.
    const asked = Object.values(game.dynItems).some((m) => m.tag === "question" && m.text?.includes(q.q));
    if (asked) out["t-avocat"] = q.options;
    return out;
  }
  if (hintsView(game) && game.status === "playing") out["t-avocat"] = [{ id: "hint", label: LAWYER.hintAsk }];
  return out;
}

/** Ce que l’appareil d’un joueur a le droit de voir. Rien de verrouillé n’en sort. */
export function project(game: GameState, playerId: string, isConnected: (id: string) => boolean, now: number): ClientState {
  const me = game.players.find((p) => p.id === playerId)!;
  const players: PublicPlayer[] = activePlayers(game).map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    initial: p.name.charAt(0).toUpperCase(),
    connected: isConnected(p.id),
    joinedAt: p.joinedAt,
  }));

  const items: Record<string, Item> = {};
  if (game.phoneUnlocked) {
    for (const [id, t] of Object.entries(game.delivered)) {
      const def = ITEM_BY_ID.get(id);
      if (!def) continue;
      const { notify: _n, link: _l, ...rest } = def as typeof def & { notify?: unknown; link?: unknown };
      void _n; void _l;
      const item = { ...rest, t } as Item;
      if ("at" in item && item.at === "") (item as { at: string }).at = fictionClock(game, t);
      // Commentaires sans heure (« at: "" ») : heure de jeu de la livraison, comme leur publication.
      if (item.kind === "post" || item.kind === "comments") {
        const clock = fictionClock(game, t);
        item.comments = item.comments.map((c) => (c.at === "" ? { ...c, at: clock } : c));
      }
      if (item.kind === "request" && game.solved[item.puzzle]) {
        const s = game.solved[item.puzzle];
        item.solved = { by: s.by, value: s.value, t: s.t };
      }
      items[id] = item;
    }
    for (const [id, m] of Object.entries(game.dynItems)) items[id] = { ...m, at: fictionClock(game, m.t) };
  }

  const threadIds = new Set(Object.values(items).filter((i) => i.kind === "msg" || i.kind === "request").map((i) => (i as { thread: string }).thread));

  const envelopes = ENVELOPES.map((e) => {
    const o = game.envelopes[e.n];
    if (!o) return { n: e.n, open: false };
    return {
      n: e.n,
      open: true,
      title: e.title,
      subtitle: e.subtitle,
      openedBy: o.by,
      openedAt: o.at,
      pieces: e.pieces
        .filter((p) => p.ref.startsWith("thread:") || p.ref.startsWith("profile:") || items[p.ref])
        .map((p) => ({ ...p, viewers: game.views[p.ref] ?? [] })),
    };
  });

  const call = game.call
    ? {
        id: game.call.id,
        contact: game.call.contact,
        contactName: CONTACT_NAMES[game.call.contact] ?? game.call.contact,
        direction: game.call.direction,
        state: game.call.state,
        leaderId: game.call.leaderId,
        startedAt: game.call.startedAt,
        answeredAt: game.call.answeredAt,
        endedAt: game.call.endedAt,
        endedReason: game.call.endedReason,
        lines: game.call.lines,
        options: game.call.options,
        input: game.call.input ?? undefined,
      }
    : null;

  const phoneHints = game.phoneUnlocked ? [] : PUZZLES.phone.hints.slice(0, game.hints.phone ?? 0);

  const discoveries = Object.keys(game.views).length;
  const ending =
    game.status === "ended"
      ? {
          summary: DEPOSITION.summary,
          epilogue: DEPOSITION.epilogue,
          stats: {
            durationMin: Math.max(1, Math.round(((game.endedAt ?? now) - (game.startedAt ?? now)) / 60000)),
            codesTried: game.stats.codesTried,
            codesWrong: game.stats.codesWrong,
            hintsUsed: Object.values(game.hints).reduce((a, b) => a + b, 0),
            calls: game.stats.calls,
            players: players.length,
            discoveries,
          },
        }
      : null;

  return {
    code: game.code,
    version: game.version,
    serverNow: now,
    status: game.status,
    you: { id: me.id, name: me.name, color: me.color, initial: me.name.charAt(0).toUpperCase() },
    players,
    startedAt: game.startedAt,
    endedAt: game.endedAt,
    clock: game.clock ?? [],
    timeScale: TIME_SCALE,
    phoneUnlocked: game.phoneUnlocked,
    unlockedBy: game.unlockedBy,
    unlockedAt: game.unlockedAt,
    lockScreen: { notifications: game.status === "lobby" ? [] : LOCK_NOTIFS, hints: phoneHints },
    envelopes,
    deposition: {
      available: !!game.flags.depositionReady,
      questions: game.flags.depositionReady ? DEPOSITION.questions : [],
      attempts: game.deposition.attempts,
      solved: game.deposition.solved,
      lastVerdict: game.deposition.lastVerdict,
    },
    items,
    threads: THREADS.filter((t) => threadIds.has(t.id)),
    journal: game.journal,
    chat: game.chat,
    call,
    callLog: game.phoneUnlocked ? [...STATIC_CALLS, ...game.callLog.map((l) => ({ ...l, at: fictionClock(game, l.t) }))] : [],
    contacts: CONTACTS,
    notifications: game.phoneUnlocked ? game.notifications : [],
    hints: hintsView(game),
    ending,
    pushEnabled: (game.push[playerId]?.length ?? 0) > 0,
    typing: Object.entries(game.typing).filter(([, until]) => until > now).map(([t]) => t),
    suggestions: suggestionsFor(game),
    initialBadges: game.phoneUnlocked ? INITIAL_BADGES : {},
    nightNotifs: game.status === "lobby" ? [] : NIGHT_NOTIFS,
  };
}
