import "server-only";
import type { SearchResult } from "@/shared/types";
import { ITEM_BY_ID } from "./scenario/content";
import { ALWAYS_SEARCHABLE_ARTICLES, ARTICLE_KEYWORDS, PLACES, PROFILES, type ProfileDef } from "./scenario/world";
import type { GameState } from "./state";

// [Social 2] Recherches côté serveur des applis Navigateur, Instagrim et Mapz (audit 04 §5.1,
// §7.1, §8.1). Rien n’est livré par une recherche : le Navigateur ouvre une page par l’action
// « open » (engine.ts), Instagrim par l’action « profile ».
//
// Verrous respectés (audit 04 §3) : @labestia, Enzo, Marzetti et Chicha Royale restent derrière
// leurs drapeaux (profileAvailable) ; l’adresse du Burger Titan ne sort que de la recherche Mapz ;
// aucun mot-clé ne relie le Burger Titan à un radar avant l’article de Maman (art-burger, env. 4).

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Mots vides : ils ne comptent jamais (« de », « la »… faisaient remonter n’importe quoi). */
const STOP = new Set(
  ("a au aux avec c ca ce ces cet cette comment d dans de des du elle en est et etre faire il ils j je l la le les leur lui m ma mais me mes moi mon n ne nous on ou par pas peut plus pour pourquoi qu quand que quel quelle quels quelles qui s sa se ses si son sur t ta te tes toi ton tu un une vos votre vous y " +
    "rue boulevard bd avenue av allee chemin place route impasse quai valmont sur deule")
    .split(" "),
);
/** « valmont », « sur » et « deûle » restent cherchables dans le Navigateur (Valmontpédia). */
const WEB_KEEP = new Set(["valmont", "deule"]);

function tokens(q: string, keep?: Set<string>): string[] {
  return fold(q)
    .split(/[^a-z0-9-]+/)
    .flatMap((t) => (t.includes("-") ? [t, ...t.split("-")] : [t]))
    .filter((t) => t.length >= 2 && (!STOP.has(t) || keep?.has(t)));
}

/** Correspondance d’un mot de la requête avec un mot-clé : exact, ou préfixe d’au moins 4 lettres. */
function hit(t: string, k: string): boolean {
  if (t === k) return true;
  if (t.length >= 4 && k.startsWith(t)) return true;
  if (k.length >= 4 && t.startsWith(k)) return true;
  return false;
}

// ————————————————————————————————— Navigateur

const APP_SHORTCUTS: Record<string, { title: string; url: string }> = {
  facebouc: { title: "Facebouc — Connexion ou inscription", url: "facebouc.com" },
  instagrim: { title: "Instagrim", url: "instagrim.com" },
  mapz: { title: "Mapz — Plans et itinéraires", url: "mapz.app" },
  whatsup: { title: "WhatsUp Web", url: "web.whatsup.com" },
  gmaille: { title: "Gmaille — Boîte de réception", url: "mail.gmaille.fr" },
  linkedout: { title: "LinkedOut : se connecter", url: "linkedout.com" },
};

function webPool(game: GameState): string[] {
  const delivered = Object.keys(game.delivered).filter((id) => ITEM_BY_ID.get(id)?.kind === "article");
  return [...new Set([...ALWAYS_SEARCHABLE_ARTICLES, ...delivered])];
}

/** Une page peut-elle être ouverte depuis la recherche ou les favoris ? */
export function webOpenable(game: GameState, id: string): boolean {
  return ITEM_BY_ID.get(id)?.kind === "article" && webPool(game).includes(id);
}

function snippet(id: string): string {
  const d = ITEM_BY_ID.get(id);
  if (!d || d.kind !== "article") return "";
  const src = d.lead ?? d.body[0] ?? d.blocks?.find((b) => b.k === "p" || b.k === "post")?.text ?? "";
  return src.length > 170 ? `${src.slice(0, 168).replace(/\s+\S*$/, "")}…` : src;
}

function searchWeb(game: GameState, q: string): SearchResult[] {
  const toks = tokens(q, WEB_KEEP);
  const out: SearchResult[] = [];
  for (const t of toks) {
    const app = APP_SHORTCUTS[t];
    if (app && !out.some((r) => r.id === `app:${t}`)) out.push({ id: `app:${t}`, title: app.title, subtitle: app.url, kind: "app", snippet: "Ouvrir l’app sur ce jPhone." });
  }
  if (!toks.length) return out;
  const scored: { id: string; score: number }[] = [];
  for (const id of webPool(game)) {
    const def = ITEM_BY_ID.get(id);
    if (!def || def.kind !== "article") continue;
    const kw = ARTICLE_KEYWORDS[id] ?? [];
    const title = tokens(def.title, WEB_KEEP);
    let score = 0;
    for (const t of toks) {
      if (kw.some((k) => hit(t, k))) score += 3;
      else if (title.some((k) => hit(t, k))) score += 2;
    }
    // Un seul mot en commun ne suffit que si c’est un mot-clé.
    if (score >= 3) scored.push({ id, score });
  }
  scored.sort((a, b) => b.score - a.score);
  for (const { id } of scored.slice(0, 6)) {
    const def = ITEM_BY_ID.get(id)!;
    if (def.kind !== "article") continue;
    out.push({ id, title: def.title, subtitle: `${def.site} · ${def.url}`, snippet: snippet(id), kind: "page" });
  }
  return out;
}

// ————————————————————————————————— Instagrim

function searchInsta(game: GameState, q: string, available: (p: ProfileDef) => boolean): SearchResult[] {
  const needle = fold(q).replace(/^@/, "").replace(/[\s]+/g, "");
  if (needle.length < 2) return [];
  const loose = needle.replace(/[._]/g, "");
  const me = PROFILES.find((p) => p.handle === "le_maxou");
  const followed = new Set(me?.following ?? []);
  return PROFILES.filter((p) => available(p))
    .map((p) => {
      const h = fold(p.handle);
      const n = fold(p.name ?? "").replace(/\s+/g, "");
      const hl = h.replace(/[._]/g, "");
      let score = 0;
      if (h.startsWith(needle) || hl.startsWith(loose)) score = 4;
      else if (n.startsWith(loose)) score = 3;
      else if (hl.includes(loose) || n.includes(loose)) score = 2;
      if (score && followed.has(p.handle)) score += 1;
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.p.followers - a.p.followers)
    .slice(0, 10)
    .map(({ p }) => ({
      id: p.handle,
      title: p.handle,
      subtitle: [p.name ?? "", followed.has(p.handle) ? "Abonné(e)" : ""].filter(Boolean).join(" · "),
      extra: { color: p.color, ...(p.avatar ? { avatar: p.avatar } : {}), ...(p.verified ? { verified: "1" } : {}) },
    }));
}

// ————————————————————————————————— Mapz

function searchPlaces(q: string): SearchResult[] {
  const toks = tokens(q);
  if (!toks.length) return [];
  return PLACES.map((p) => {
    const name = tokens(p.name);
    const addr = tokens(p.address);
    let score = 0;
    for (const t of toks) {
      if (p.keywords.some((k) => hit(t, k))) score += 3;
      else if (name.some((k) => hit(t, k))) score += 2;
      else if (addr.some((k) => k === t)) score += 1;
    }
    return { p, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ p }) => ({ id: p.id, title: p.name, subtitle: p.category, extra: { address: p.address, x: String(p.x), y: String(p.y) }, place: p.detail }));
}

export function socialSearch(game: GameState, app: string, q: string, available: (p: ProfileDef) => boolean): SearchResult[] {
  if (app === "navigateur") return searchWeb(game, q);
  if (app === "instagrim") return searchInsta(game, q, available);
  if (app === "mapz") return searchPlaces(q);
  return [];
}
