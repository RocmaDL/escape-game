"use client";

// [Social 2] Navigateur, façon Safari d’iOS (audit 04 §7) : barre d’adresse en bas, onglets
// par appareil (six au départ, dont l’article des rodéos du document), page de démarrage
// (favoris, fréquents, rapport de confidentialité, liste de lecture), signets et historique
// par jour, « Activité Cherchetout » (recherches d’AUTRES nuits, jamais celle du 27 au 28),
// moteur Cherchetout et pages web habillées par site.
//
// Verrous (audit 04 §3) : la recherche ne livre rien. Une page s’ouvre par l’action « open »,
// que le serveur refuse hors du pool trouvable. Les constantes de ce fichier (historique,
// favoris, publicités) ne contiennent aucun nom ni aucune adresse de l’enquête. Pas de
// « Vouliez-vous dire » : une correction trahirait une réponse.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ArticleItem, SearchResult, WebBlock, WebSkin } from "@/shared/types";
import { useGame, useView } from "../game";
import { back, go } from "../router";
import { StatusBar } from "../ui/common";
import { actionSheet, hud, sysAlert } from "../ui/alert";
import { fmtCount, hashOf, SafeImg, SIco, T, useLocal, whenKey } from "./social-ui";
import "./navigateur.css";
import { Sym } from "../ui/sym";

// ————————————————————————————————— modèle

type Entry =
  | { k: "start" }
  | { k: "page"; id: string }
  | { k: "serp"; q: string }
  | { k: "site"; site: string }
  | { k: "down"; url: string; title: string; why?: "network" | "offline" | "missing" }
  | { k: "activity" };

interface Tab { id: string; stack: Entry[]; pos: number }
interface Nav { tabs: Tab[]; cur: number; seq: number }
interface Visit { label: string; e: Entry }
interface ReadItem { title: string; site: string; e: Entry }

const tab = (id: string, e: Entry): Tab => ({ id, stack: [e], pos: 0 });

/** Onglets laissés ouverts par Max (le dernier est l’onglet affiché : l’article des rodéos). */
const START_TABS: Tab[] = [
  tab("t1", { k: "page", id: "web-intranet" }),
  tab("t2", { k: "serp", q: "peut-on mourir de 47 cafés" }),
  tab("t3", { k: "page", id: "web-demission" }),
  tab("t4", { k: "page", id: "web-disco" }),
  tab("t5", { k: "page", id: "web-forum" }),
  tab("t6", { k: "page", id: "art-rodeo" }),
];
const START: Nav = { tabs: START_TABS, cur: 5, seq: 7 };

/** Historique de Max, par jour et sans heure (bible §8 : rien d’horodaté entre 0:30 et 7:00). */
const HISTORY: { day: string; items: string[] }[] = [
  {
    day: "Hier",
    items: [
      "est-ce qu’une fontaine à chocolat peut supporter un adulte",
      "paroles disco phonétique",
      "comment dire ses quatre vérités à son patron",
      "prud’hommes c’est quoi",
      "licenciement par mail un vendredi légal",
      "location lunettes disco valmont",
      "déguisement disco dernière minute",
      "météo valmont ce soir",
    ],
  },
  { day: "Jeudi 26 novembre", items: ["dentiste rue Pasteur avis", "cadeau anniversaire grand-mère 92 ans qui a déjà tout", "menu du self vendredi", "chat vomit sur pull que faire"] },
  { day: "Mercredi 25 novembre", items: ["lettre de démission modèle poli mais ferme", "peut-on mourir de 47 cafés", "horaires tram valmont", "vétérinaire de garde"] },
  { day: "Mardi 24 novembre", items: ["comment se faire virer avec dignité", "synergie transverse définition", "Facebouc"] },
  { day: "Plus ancien", items: ["suivi colis wizh lampe chat", "boulangerie ouverte dimanche", "reconversion boulanger à 32 ans", "gratin dauphinois sans ail c’est un crime"] },
];

/** « Activité Cherchetout » : les nuits blanches d’avant (jamais la nuit du 27 au 28). */
const NIGHTS: { day: string; items: [string, string][] }[] = [
  { day: "Jeudi 26 novembre", items: [["03:14", "imprimante de la direction est-ce qu’elle garde un historique"], ["03:12", "peut-on être viré pour des impressions couleur"]] },
  { day: "Mercredi 25 novembre", items: [["02:51", "lettre de démission modèle"], ["02:47", "synergie transverse c’est un vrai métier"]] },
  { day: "Mardi 24 novembre", items: [["03:31", "pourquoi le chat de ma copine me fixe la nuit"]] },
  { day: "Lundi 23 novembre", items: [["04:02", "reconversion boulanger à 32 ans"]] },
  { day: "Dimanche 22 novembre", items: [["01:55", "gratin dauphinois sans ail c’est un crime"]] },
];

type Fav = { label: string; color: string; glyph: string; e?: Entry; app?: string; search?: boolean };
const FAVS: Fav[] = [
  { label: "Cherchetout", color: "#2f6fde", glyph: "C", search: true },
  { label: "La Voix", color: "#b0181e", glyph: "V", e: { k: "site", site: "La Voix de Valmont" } },
  { label: "SynergiNet", color: "#0a3d91", glyph: "S", e: { k: "page", id: "web-intranet" } },
  { label: "Facebouc", color: "#1877f2", glyph: "f", app: "facebouc" },
  { label: "Wizh", color: "#2fb7ec", glyph: "W", e: { k: "page", id: "web-wizh" } },
  { label: "Bon Recoin", color: "#ec5a13", glyph: "R", e: { k: "page", id: "web-bonrecoin" } },
  { label: "Météo", color: "#3a8bd8", glyph: "☁", e: { k: "page", id: "art-meteo" } },
  { label: "Nord-Sourire", color: "#1f9d6b", glyph: "N", e: { k: "page", id: "web-mutuelle" } },
];
const FREQUENT: Fav[] = [
  { label: "La Voix de Valmont", color: "#b0181e", glyph: "V", e: { k: "site", site: "La Voix de Valmont" } },
  { label: "Le Self de la Tour", color: "#6b7280", glyph: "S", e: { k: "page", id: "art-self" } },
  { label: "Comment ça plante", color: "#334e7a", glyph: "?", e: { k: "page", id: "web-forum" } },
  { label: "Clinique des 4 pattes", color: "#2e9d57", glyph: "4", e: { k: "page", id: "art-veto" } },
];
const READING: ReadItem[] = [
  { title: "10 signes que votre chat vous méprise (le 7e va vous surprendre)", site: "chats-qui-jugent.fr", e: { k: "down", url: "chats-qui-jugent.fr/10-signes", title: "10 signes que votre chat vous méprise", why: "offline" } },
  { title: "Reconversion : ils ont tout quitté pour ouvrir une boulangerie", site: "lavoixdevalmont.fr", e: { k: "down", url: "lavoixdevalmont.fr/economie/reconversion-boulangers", title: "Reconversion : ils ont tout quitté", why: "offline" } },
];

/** Apparence des sites : couleur d’accent, initiale de l’icône, habillage. */
const SITES: Record<string, { color: string; glyph: string; skin: WebSkin }> = {
  "La Voix de Valmont": { color: "#b0181e", glyph: "V", skin: "voix" },
  "Santé Magazine Plus": { color: "#2e9d6b", glyph: "S+", skin: "sante" },
  "Tuto Senior": { color: "#f2c200", glyph: "T", skin: "tuto" },
  "Valmont Mobilité": { color: "#1d4ed8", glyph: "M", skin: "gouv" },
  "Au Levain de Valmont": { color: "#8a5a1e", glyph: "L", skin: "resto" },
  "Météo Valmont": { color: "#3a8bd8", glyph: "☁", skin: "plain" },
  "Le Self de la Tour": { color: "#6b7280", glyph: "S", skin: "plain" },
  "Clinique des 4 pattes": { color: "#2e9d57", glyph: "4", skin: "sante" },
  "Comment ça plante": { color: "#334e7a", glyph: "?", skin: "forum" },
  "Disco & Paillettes": { color: "#c2407a", glyph: "D", skin: "shop" },
  "Modèles-Lettres.fr": { color: "#4b5563", glyph: "M", skin: "plain" },
  "Valmontpédia": { color: "#3f3f46", glyph: "W", skin: "wiki" },
  SynergiNet: { color: "#0a3d91", glyph: "S", skin: "intranet" },
  "Synergex Carrières": { color: "#0a6cff", glyph: "S", skin: "jobs" },
  "Vos Droits Facile": { color: "#1e3a8a", glyph: "D", skin: "gouv" },
  "Burger Titan": { color: "#d9480f", glyph: "B", skin: "resto" },
  Wizh: { color: "#2fb7ec", glyph: "W", skin: "shop" },
  "Le Bon Recoin": { color: "#ec5a13", glyph: "R", skin: "shop" },
  "Mutuelle Nord-Sourire": { color: "#1f9d6b", glyph: "N", skin: "sante" },
};
const look = (site: string) => SITES[site] ?? { color: "#5b6472", glyph: site.charAt(0).toUpperCase() || "•", skin: "plain" as WebSkin };
const domainOf = (url: string) => url.replace(/^https?:\/\//, "").split("/")[0];

/** Publicités de Cherchetout (une par page de résultats). */
const ADS = [
  { site: "avocat-express-valmont.fr", title: "Avocat Express Valmont — un avocat en 3 minutes", text: "Hors week-end, hors jours fériés. Premier appel offert, le deuxième aussi si vous pleurez." },
  { site: "wizh.com", title: "Wizh — tout à −90 % (livraison sous 7 à 70 jours)", text: "Lampes en forme de chat, chaussettes à LED, montres qui donnent presque l’heure." },
  { site: "boulanger-en-8-mois.fr", title: "Devenez boulanger en 8 mois — formation finançable", text: "Vous aussi, quittez tout pour le levain. Réunion d’information jeudi à 19 h." },
  { site: "nord-sourire.fr", title: "Mutuelle Nord-Sourire — votre sourire, notre métier", text: "Forfait optique jusqu’à 150 €. Il vous attend. Il est patient." },
];

const APP_ROUTE: Record<string, string> = { "app:facebouc": "#/facebouc", "app:instagrim": "#/instagrim", "app:mapz": "#/mapz", "app:whatsup": "#/whatsup", "app:gmaille": "#/gmaille", "app:linkedout": "#/linkedout" };

// ————————————————————————————————— état par appareil

function useNav() {
  const { identity } = useGame();
  const k = `${identity.code}:${identity.playerId}`;
  const [nav, setNav] = useLocal<Nav>(`afw:nav:tabs:${k}`, START);
  const [visits, setVisits] = useLocal<Visit[]>(`afw:nav:visits:${k}`, []);
  const [reading, setReading] = useLocal<ReadItem[]>(`afw:nav:read:${k}`, []);
  const [cookies, setCookies] = useLocal<Record<string, boolean>>(`afw:nav:ck:${k}`, {});
  const [zoom, setZoom] = useLocal<number>(`afw:nav:zoom:${k}`, 100);
  const safe: Nav = nav.tabs.length ? { ...nav, cur: Math.min(Math.max(0, nav.cur), nav.tabs.length - 1) } : { tabs: [tab("t0", { k: "start" })], cur: 0, seq: nav.seq + 1 };
  const current = safe.tabs[safe.cur];
  const entry = current.stack[current.pos] ?? { k: "start" as const };
  /** Ouvre une entrée dans l’onglet courant (l’avant est oublié, comme dans Safari). */
  const open = (e: Entry, label?: string) => {
    setNav((n0) => {
      const n = n0.tabs.length ? n0 : safe;
      const cur = Math.min(Math.max(0, n.cur), n.tabs.length - 1);
      const t = n.tabs[cur];
      const stack = [...t.stack.slice(0, t.pos + 1), e];
      const tabs = n.tabs.map((x, i) => (i === cur ? { ...x, stack, pos: stack.length - 1 } : x));
      return { ...n, tabs, cur };
    });
    if (label) setVisits((v) => [{ label, e }, ...v.filter((x) => x.label !== label)].slice(0, 30));
  };
  const step = (d: -1 | 1) => setNav((n) => ({ ...n, tabs: n.tabs.map((x, i) => (i === n.cur ? { ...x, pos: Math.min(x.stack.length - 1, Math.max(0, x.pos + d)) } : x)) }));
  const newTab = (e: Entry = { k: "start" }) => setNav((n) => ({ tabs: [...n.tabs, tab(`t${n.seq}`, e)], cur: n.tabs.length, seq: n.seq + 1 }));
  const closeTab = (i: number) => setNav((n) => {
    const tabs = n.tabs.filter((_, j) => j !== i);
    return { ...n, tabs, cur: Math.min(n.cur > i ? n.cur - 1 : n.cur, Math.max(0, tabs.length - 1)) };
  });
  const select = (i: number) => setNav((n) => ({ ...n, cur: i }));
  return { nav: safe, current, entry, open, step, newTab, closeTab, select, visits, reading, setReading, cookies, setCookies, zoom, setZoom };
}
type NavApi = ReturnType<typeof useNav>;

// ————————————————————————————————— appli

export function NavigateurApp({ id }: { id?: string }) {
  const { markSeen, state } = useGame();
  const api = useNav();
  const [view, setView] = useState<"browse" | "tabs" | "books">("browse");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(0);
  const nArticles = Object.values(state.items).filter((i) => i.kind === "article").length;
  useEffect(() => markSeen("navigateur"), [markSeen, nArticles]);

  // Lien venu d’une autre appli (#/navigateur/<page>) : on l’ouvre dans un onglet, puis on rend
  // l’adresse à « #/navigateur » (le retour système revient toujours à l’appli d’origine).
  useEffect(() => {
    if (!id) return;
    const at = api.nav.tabs.findIndex((t) => { const e = t.stack[t.pos]; return e.k === "page" && e.id === id; });
    if (at >= 0) api.select(at);
    else api.newTab({ k: "page", id });
    setView("browse");
    back("#/navigateur");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const go2 = (e: Entry, label?: string) => {
    setEditing(false);
    setView("browse");
    setLoading((n) => n + 1);
    api.open(e, label);
  };
  const search = (q: string) => { const t = q.trim(); if (t) go2({ k: "serp", q: t }, t); };

  if (view === "tabs") return <TabsView api={api} onDone={() => setView("browse")} />;
  if (view === "books") return <BooksView api={api} onClose={() => setView("browse")} onOpen={go2} onSearch={search} />;

  const e = api.entry;
  const cur = api.current;
  // Barre d’état sur fond de page (comme Safari) : claire pour les pages web, sombre sinon.
  const pg = e.k === "page" ? (state.items[e.id] as ArticleItem | undefined) : undefined;
  const lightTop = e.k === "serp" || e.k === "site" || e.k === "activity" || (e.k === "page" && !!pg && (pg.skin ?? look(pg.site).skin) !== "intranet");
  return (
    <div className={`screen nv-app${lightTop ? " web" : ""}`}>
      <StatusBar light={lightTop} />
      <div className="nv-view" key={`${cur.id}:${cur.pos}:${e.k}`} style={{ fontSize: `${api.zoom}%` }}>
        {e.k === "start" && <StartPage api={api} onOpen={go2} onSearch={() => setEditing(true)} />}
        {e.k === "page" && <WebPage id={e.id} api={api} onOpen={go2} />}
        {e.k === "serp" && <Serp q={e.q} onOpen={go2} onSearch={search} />}
        {e.k === "site" && <SiteHome site={e.site} onOpen={go2} />}
        {e.k === "down" && <DownPage url={e.url} why={e.why} onRetry={() => setLoading((n) => n + 1)} />}
        {e.k === "activity" && <Activity onSearch={search} />}
      </div>
      {editing ? (
        <AddressEditor initial={e.k === "serp" ? e.q : ""} onCancel={() => setEditing(false)} onSearch={search} visits={api.visits} />
      ) : (
        <Toolbar api={api} loading={loading} onAddress={() => setEditing(true)} onTabs={() => setView("tabs")} onBooks={() => setView("books")} onReload={() => setLoading((n) => n + 1)} />
      )}
    </div>
  );
}

// ————————————————————————————————— barre du bas

function entryUrl(e: Entry, items: Record<string, unknown>): string {
  if (e.k === "page") return (items[e.id] as ArticleItem | undefined)?.url ?? "";
  if (e.k === "serp") return `cherchetout.fr/recherche?q=${e.q}`;
  if (e.k === "site") return "lavoixdevalmont.fr";
  if (e.k === "down") return e.url;
  if (e.k === "activity") return "monactivite.cherchetout.fr";
  return "";
}
function entryTitle(e: Entry, items: Record<string, unknown>): string {
  if (e.k === "page") return (items[e.id] as ArticleItem | undefined)?.title ?? "Page";
  if (e.k === "serp") return `${e.q} — Cherchetout`;
  if (e.k === "site") return e.site;
  if (e.k === "down") return e.title;
  if (e.k === "activity") return "Activité Cherchetout";
  return "Page de démarrage";
}

function Toolbar({ api, loading, onAddress, onTabs, onBooks, onReload }: { api: NavApi; loading: number; onAddress: () => void; onTabs: () => void; onBooks: () => void; onReload: () => void }) {
  const { state } = useGame();
  const e = api.entry;
  const url = entryUrl(e, state.items);
  const shown = e.k === "start" ? "" : e.k === "serp" ? e.q : domainOf(url);
  const secure = e.k === "page" || e.k === "serp" || e.k === "site" || e.k === "activity";
  const share = async () => {
    const r = await actionSheet({
      title: entryTitle(e, state.items),
      actions: [{ id: "copy", label: "Copier le lien" }, { id: "read", label: "Ajouter à la liste de lecture", disabled: e.k === "start" }],
    });
    if (r === "copy") { void navigator.clipboard?.writeText(`https://${url || "cherchetout.fr"}`).catch(() => {}); hud({ icon: "copy", text: "Copié" }); }
    if (r === "read") { api.setReading((x) => [{ title: entryTitle(e, state.items), site: domainOf(url), e }, ...x.filter((y) => y.title !== entryTitle(e, state.items))].slice(0, 10)); hud({ icon: "check", text: "Ajouté à la liste de lecture" }); }
  };
  const textSize = async () => {
    const r = await actionSheet({ title: `Taille du texte : ${api.zoom} %`, actions: [{ id: "up", label: "Agrandir le texte" }, { id: "down", label: "Réduire le texte" }, { id: "reset", label: "Taille par défaut" }] });
    const z = r === "up" ? Math.min(150, api.zoom + 10) : r === "down" ? Math.max(80, api.zoom - 10) : r === "reset" ? 100 : api.zoom;
    if (r) { api.setZoom(z); hud({ text: `${z} %`, icon: "info" }); }
  };
  return (
    <div className="nv-bar">
      <div className="nv-addr">
        <button className="nv-aa" aria-label="Réglages de la page" onClick={() => void textSize()}><SIco name="aa" size={22} /></button>
        <button className="nv-url" onClick={onAddress} aria-label={shown ? `Adresse : ${shown}. Toucher pour rechercher` : "Rechercher ou saisir un nom de site"}>
          {secure && shown && <SIco name="lock" size={12} stroke={2.2} />}
          <span>{shown || "Rechercher ou saisir un nom"}</span>
        </button>
        <button className="nv-aa" aria-label="Actualiser" onClick={onReload}><SIco name="reload" size={18} stroke={2.1} /></button>
        <i className="nv-prog" key={loading} aria-hidden />
      </div>
      <nav className="nv-tools" aria-label="Navigation">
        <button aria-label="Page précédente" disabled={api.current.pos === 0} onClick={() => api.step(-1)}><SIco name="chev-l" size={24} /></button>
        <button aria-label="Page suivante" disabled={api.current.pos >= api.current.stack.length - 1} onClick={() => api.step(1)}><SIco name="chev-r" size={24} /></button>
        <button aria-label="Partager" onClick={() => void share()}><SIco name="share" size={24} /></button>
        <button aria-label="Signets et historique" onClick={onBooks}><SIco name="book" size={24} /></button>
        <button aria-label={`Onglets, ${api.nav.tabs.length} ouverts`} onClick={onTabs}><SIco name="tabs" size={24} /></button>
      </nav>
    </div>
  );
}

function AddressEditor({ initial, onCancel, onSearch, visits }: { initial: string; onCancel: () => void; onSearch: (q: string) => void; visits: Visit[] }) {
  const [q, setQ] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const all = [...new Set([...visits.filter((v) => v.e.k === "serp").map((v) => v.label), ...HISTORY.flatMap((d) => d.items)])];
  const sugg = q.trim().length >= 1 ? all.filter((h) => fold(h).includes(fold(q.trim()))).slice(0, 6) : [];
  return (
    <>
      <div className="nv-dim" onClick={onCancel} aria-hidden />
      <div className="nv-edit">
        {q.trim() && (
          <div className="nv-sugg" role="listbox" aria-label="Suggestions">
            <p className="nv-sugg-h">Cherchetout</p>
            <button role="option" aria-selected={false} onClick={() => onSearch(q)}><SIco name="search" size={17} /><span>{q}</span></button>
            {sugg.filter((s) => s !== q.trim()).map((s) => <button key={s} role="option" aria-selected={false} onClick={() => onSearch(s)}><SIco name="clock" size={17} /><span>{s}</span></button>)}
          </div>
        )}
        <form className="nv-edit-row" onSubmit={(e) => { e.preventDefault(); onSearch(q); }} role="search">
          <label className="nv-field">
            <SIco name="search" size={17} />
            <input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher ou saisir un nom de site" aria-label="Rechercher ou saisir un nom de site" enterKeyHint="go" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={60} />
            {q && <button type="button" className="nv-clear" aria-label="Effacer" onClick={() => setQ("")}><SIco name="x" size={12} stroke={3} /></button>}
          </label>
          <button type="button" className="nv-cancel" onClick={onCancel}>Annuler</button>
        </form>
      </div>
    </>
  );
}

// ————————————————————————————————— page de démarrage

function Tile({ f, onOpen, onSearch, big }: { f: Fav; onOpen: (e: Entry, label?: string) => void; onSearch: () => void; big?: boolean }) {
  return (
    <button className={`nv-tile${big ? " big" : ""}`} onClick={() => (f.search ? onSearch() : f.app ? go(`#/${f.app}`) : f.e && onOpen(f.e, f.label))}>
      <span style={{ background: f.color }}>{f.glyph}</span>
      <small>{f.label}</small>
    </button>
  );
}

function StartPage({ api, onOpen, onSearch }: { api: NavApi; onOpen: (e: Entry, label?: string) => void; onSearch: () => void }) {
  const reading = [...api.reading, ...READING];
  return (
    <div className="scroll nv-start">
      <h2 className="nv-h">Favoris</h2>
      <div className="nv-tiles">{FAVS.map((f) => <Tile key={f.label} f={f} onOpen={onOpen} onSearch={onSearch} />)}</div>
      <h2 className="nv-h">Fréquemment consultés</h2>
      <div className="nv-tiles">{FREQUENT.map((f) => <Tile key={f.label} f={f} onOpen={onOpen} onSearch={onSearch} big />)}</div>
      <h2 className="nv-h">Rapport de confidentialité</h2>
      <div className="nv-card nv-privacy">
        <span className="shield" aria-hidden><svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 2.5l7.5 3v6c0 4.6-3.2 8.4-7.5 10-4.3-1.6-7.5-5.4-7.5-10v-6z" fill="currentColor" /></svg></span>
        <p><b>47</b> Ces 7 derniers jours, Navigateur a empêché 47 traqueurs de vous profiler.</p>
      </div>
      <h2 className="nv-h">Liste de lecture</h2>
      <div className="nv-card nv-list">
        {reading.map((r) => (
          <button key={r.title} className="nv-row" onClick={() => onOpen(r.e, r.title)}>
            <span className="glyph" aria-hidden><Sym name="glasses" size={20} /></span>
            <span className="grow"><b>{T(r.title)}</b><small>{r.site}</small></span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ————————————————————————————————— Cherchetout

function Serp({ q, onOpen, onSearch }: { q: string; onOpen: (e: Entry, label?: string) => void; onSearch: (q: string) => void }) {
  const { act } = useGame();
  const [res, setRes] = useState<SearchResult[] | null>(null);
  const [draft, setDraft] = useState(q);
  useEffect(() => {
    let live = true;
    setRes(null);
    setDraft(q);
    void act({ type: "search", app: "navigateur", q }).then((r) => { if (live) setRes(r.ok ? (r.data as SearchResult[]) : []); });
    return () => { live = false; };
  }, [q, act]);
  const h = hashOf(q);
  const count = 1000 + (h % 4_000_000);
  const secs = (0.18 + (h % 60) / 100).toFixed(2).replace(".", ",");
  const ad = ADS[h % ADS.length];
  const cap = q.charAt(0).toUpperCase() + q.slice(1);
  const generic = [
    { url: "comment-ca-plante.fr › forum › divers", title: `« ${q} » — Comment ça plante`, text: "J’ai le même problème depuis 2019, quelqu’un a trouvé ? · 14 réponses · Dernier message il y a 3 ans" },
    { url: "valmontpedia.org › wiki", title: `${cap} — Valmontpédia`, text: "Cette page n’existe pas encore. Vous pouvez la créer, ou chercher « Valmont-sur-Deûle »." },
    { url: "lebonrecoin.fr › annonces › valmont", title: `${cap} à Valmont — Le Bon Recoin`, text: "0 annonce près de chez vous. Élargissez votre recherche à Roubaix." },
  ];
  const pages = (res ?? []).filter((r) => r.kind !== "app");
  const apps = (res ?? []).filter((r) => r.kind === "app");
  const openResult = (r: SearchResult) => onOpen({ k: "page", id: r.id }, r.title);
  return (
    <div className="scroll nv-web nv-serp">
      <header className="nv-serp-hd">
        <b className="nv-logo" aria-label="Cherchetout"><i>C</i><i>h</i><i>e</i><i>r</i><i>c</i><i>h</i><i>e</i><i>t</i><i>o</i><i>u</i><i>t</i></b>
        <form className="nv-serp-q" onSubmit={(e) => { e.preventDefault(); onSearch(draft); }} role="search">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Recherche Cherchetout" enterKeyHint="search" maxLength={60} />
          {draft && <button type="button" aria-label="Effacer" onClick={() => setDraft("")}><SIco name="x" size={16} /></button>}
          <button type="submit" aria-label="Rechercher"><SIco name="search" size={18} /></button>
        </form>
        <nav className="nv-serp-tabs" aria-label="Type de résultats"><b>Tous</b><span>Actualités</span><span>Images</span><span>Vidéos</span><span>Cartes</span></nav>
      </header>
      {!res && <p className="nv-serp-meta">Recherche…</p>}
      {res && (
        <>
          <p className="nv-serp-meta">Environ {fmtCount(count)} résultats ({secs} seconde)</p>
          <article className="nv-res ad">
            <p className="u"><b>Sponsorisé</b> · {ad.site}</p>
            <button className="t" onClick={() => onOpen({ k: "down", url: ad.site, title: ad.title, why: "network" }, ad.title)}>{T(ad.title)}</button>
            <p className="s">{T(ad.text)}</p>
          </article>
          {apps.map((a) => (
            <article key={a.id} className="nv-res app">
              <p className="u">{a.subtitle}</p>
              <button className="t" onClick={() => go(APP_ROUTE[a.id] ?? "#/")}>{a.title}</button>
              <p className="s">{a.snippet}</p>
              <button className="nv-openapp" onClick={() => go(APP_ROUTE[a.id] ?? "#/")}>Ouvrir</button>
            </article>
          ))}
          {pages.map((r) => {
            const [site, url] = (r.subtitle ?? "").split(" · ");
            const l = look(site ?? "");
            return (
              <article key={r.id} className="nv-res">
                <p className="u"><span className="fav" style={{ background: l.color }}>{l.glyph}</span><span><b>{site}</b><small>{(url ?? "").replace(/\//g, " › ")}</small></span></p>
                <button className="t" onClick={() => openResult(r)}>{T(r.title)}</button>
                {r.snippet && <p className="s">{T(r.snippet)}</p>}
              </article>
            );
          })}
          {generic.map((g) => (
            <article key={g.url} className="nv-res">
              <p className="u"><span className="fav" style={{ background: "#9aa0a6" }}>{g.title.includes("Valmontpédia") ? "W" : g.title.includes("Recoin") ? "R" : "?"}</span><span><small>{g.url}</small></span></p>
              <button className="t" onClick={() => onOpen({ k: "down", url: g.url.replace(/ › /g, "/"), title: g.title, why: "network" }, g.title)}>{T(g.title)}</button>
              <p className="s">{T(g.text)}</p>
            </article>
          ))}
          <section className="nv-related" aria-label="Recherches associées">
            <h3>Recherches associées</h3>
            <div>{[`${q} avis`, `${q} forum`, `${q} valmont`, `${q} gratuit`].map((x) => <button key={x} onClick={() => onSearch(x)}><SIco name="search" size={14} />{x}</button>)}</div>
          </section>
          <p className="nv-serp-foot">Valmont-sur-Deûle · d’après votre adresse IP · Cherchetout</p>
        </>
      )}
    </div>
  );
}

function DownPage({ url, why = "network", onRetry }: { url: string; why?: "network" | "offline" | "missing"; onRetry: () => void }) {
  const [busy, setBusy] = useState(false);
  const retry = () => { setBusy(true); onRetry(); setTimeout(() => setBusy(false), 1400); };
  return (
    <div className="scroll nv-down">
      <h1>Navigateur ne peut pas ouvrir la page</h1>
      <p>
        {why === "offline"
          ? "Cette page n’a pas été enregistrée pour la lecture hors connexion, et le réseau est trop faible pour la charger (une barre)."
          : why === "missing"
            ? "L’adresse est introuvable. Vérifiez qu’elle est bien saisie."
            : `Le serveur « ${domainOf(url)} » ne répond pas : le réseau est trop faible (une barre).`}
      </p>
      <button className="nv-retry" onClick={retry} disabled={busy}>{busy ? "Chargement…" : "Réessayer"}</button>
    </div>
  );
}

function Activity({ onSearch }: { onSearch: (q: string) => void }) {
  return (
    <div className="scroll nv-web nv-act">
      <header className="nv-act-hd"><b className="nv-logo small"><i>C</i><i>h</i><i>e</i><i>r</i><i>c</i><i>h</i><i>e</i><i>t</i><i>o</i><i>u</i><i>t</i></b><h1>Mon activité</h1><p>Compte : max.duroc@gmaille.fr</p></header>
      {NIGHTS.map((d) => (
        <section key={d.day}>
          <h2>{d.day}</h2>
          {d.items.map(([t, q]) => (
            <button key={t + q} className="nv-act-row" onClick={() => onSearch(q)}>
              <SIco name="search" size={16} />
              <span><b>A recherché « {T(q)} »</b><small>{t} · Cherchetout · Navigateur</small></span>
            </button>
          ))}
        </section>
      ))}
      <p className="nv-act-foot">Certaines activités peuvent ne pas apparaître : appareil hors connexion, ou batterie trop faible pour synchroniser.</p>
    </div>
  );
}

// ————————————————————————————————— pages web

function SiteHome({ site, onOpen }: { site: string; onOpen: (e: Entry, label?: string) => void }) {
  const { state, media } = useGame();
  const list = Object.values(state.items)
    .filter((i): i is ArticleItem => i.kind === "article" && i.site === site)
    .sort((a, b) => whenKey(b.date) - whenKey(a.date) || b.t - a.t);
  const l = look(site);
  const [top, ...rest] = list;
  return (
    <div className={`scroll nv-web sk-${l.skin}`} style={{ ["--acc" as string]: l.color }}>
      <SiteHeader site={site} />
      <p className="nv-date">Samedi 28 novembre 2026 · Édition de Valmont</p>
      {top && (
        <button className="nv-une" onClick={() => onOpen({ k: "page", id: top.id }, top.title)}>
          {top.media && <SafeImg src={media(top.media)} alt="" className="nv-une-img" />}
          <small>{top.section}</small>
          <b>{T(top.title)}</b>
          {top.lead && <span>{T(top.lead)}</span>}
        </button>
      )}
      <div className="nv-une-list">
        {rest.map((a) => (
          <button key={a.id} onClick={() => onOpen({ k: "page", id: a.id }, a.title)}>
            <small>{a.section} · {a.date}</small>
            <b>{T(a.title)}</b>
          </button>
        ))}
      </div>
      <SiteFooter site={site} />
    </div>
  );
}

function SiteHeader({ site, onMenu }: { site: string; onMenu?: () => void }) {
  const l = look(site);
  return (
    <header className="nv-sitehd">
      <button className="burger" aria-label="Menu du site" onClick={onMenu ?? (() => hud({ icon: "info", text: "Menu indisponible hors connexion" }))}><SIco name="menu" size={22} /></button>
      <b className="logo">{l.skin === "voix" ? <>La Voix <em>de Valmont</em></> : site}</b>
      {l.skin === "voix" ? <button className="sub" onClick={() => void sysAlert({ title: "S’abonner", message: "1 € le premier mois, puis 14,90 € par mois. Paiement indisponible : réseau trop faible." })}>S’abonner 1 €</button> : <span className="sp" />}
    </header>
  );
}

function SiteFooter({ site }: { site: string }) {
  return <footer className="nv-sitefoot">© 2026 {site} · Mentions légales · Gérer les cookies · Plan du site</footer>;
}

function WebPage({ id, api, onOpen }: { id: string; api: NavApi; onOpen: (e: Entry, label?: string) => void }) {
  const { state, act, media } = useGame();
  const a = state.items[id] as ArticleItem | undefined;
  const [missing, setMissing] = useState(false);
  const [big, setBig] = useState(false);
  const [news, setNews] = useState(false);
  useView(a ? id : null);
  useEffect(() => {
    if (a) return;
    let live = true;
    void act({ type: "open", app: "navigateur", id }).then((r) => { if (live && !r.ok) setMissing(true); });
    return () => { live = false; };
  }, [a, id, act]);
  const l = look(a?.site ?? "");
  const skin = a?.skin ?? l.skin;
  const others = useMemo(
    () => Object.values(state.items).filter((i): i is ArticleItem => i.kind === "article" && !!a && i.id !== a.id && i.site === a.site).sort((x, y) => y.t - x.t),
    [state.items, a],
  );
  useEffect(() => {
    if (skin !== "sante" || !a) return;
    const t = setTimeout(() => setNews(true), 1600);
    return () => clearTimeout(t);
  }, [skin, a]);
  if (!a) return missing ? <DownPage url={id} why="missing" onRetry={() => {}} /> : <div className="nv-blank" aria-label="Chargement" />;
  const ck = (skin === "voix" || skin === "sante") && !api.cookies[a.site];
  return (
    <div className={`scroll nv-web sk-${skin}${big ? " big" : ""}`} style={{ ["--acc" as string]: l.color }}>
      <SiteHeader site={a.site} onMenu={skin === "voix" ? () => onOpen({ k: "site", site: a.site }, a.site) : undefined} />
      {skin === "voix" && <nav className="nv-rub" aria-label="Rubriques"><b>{a.section}</b><span>Économie</span><span>Sports</span><span>Sortir</span><span>Horoscope</span></nav>}
      <article className="nv-art">
        <p className="kicker">{a.section}{a.date ? ` · ${a.date}` : ""}</p>
        <h1>{T(a.title)}</h1>
        {a.byline && <p className="by">{a.byline}</p>}
        {skin === "tuto" && <button className="nv-bigtext" onClick={() => setBig((b) => !b)}>{big ? "Texte normal" : "Agrandir le texte"}</button>}
        {a.lead && <p className="lead">{T(a.lead)}</p>}
        {a.media && (
          <figure>
            <SafeImg src={media(a.media)} alt={a.mediaCaption ?? a.title} />
            {a.mediaCaption && <figcaption>{T(a.mediaCaption)}</figcaption>}
          </figure>
        )}
        {a.blocks?.length ? a.blocks.map((b, i) => <Block key={i} b={b} />) : a.body.map((p, i) => <p key={i}>{T(p)}</p>)}
      </article>
      {a.comments && a.comments.length > 0 && (
        <section className="nv-cmts" aria-label="Commentaires">
          <h2>{a.comments.length} commentaire{a.comments.length > 1 ? "s" : ""}</h2>
          {a.comments.map((c, i) => (
            <div key={i} className="nv-cmt">
              <span className="av" style={{ background: look(c.who).color }} aria-hidden>{c.who.charAt(0).toUpperCase()}</span>
              <div><p className="who"><b>{c.who}</b>{c.at && <small> · {c.at}</small>}</p><p>{T(c.text)}</p>{c.likes ? <small className="lk">👍 {c.likes}</small> : null}</div>
            </div>
          ))}
        </section>
      )}
      {skin === "voix" && others.length > 0 && (
        <aside className="nv-most" aria-label="Les plus lus">
          <h2>Les plus lus</h2>
          <ol>{others.slice(0, 5).map((o) => <li key={o.id}><button onClick={() => onOpen({ k: "page", id: o.id }, o.title)}>{T(o.title)}</button></li>)}</ol>
        </aside>
      )}
      {skin !== "voix" && others.length > 0 && (
        <aside className="nv-also" aria-label="À lire aussi">
          <h2>À lire aussi</h2>
          {others.slice(0, 3).map((o) => <button key={o.id} onClick={() => onOpen({ k: "page", id: o.id }, o.title)}><b>{T(o.title)}</b><small>{o.section} · {o.date}</small></button>)}
        </aside>
      )}
      <SiteFooter site={a.site} />
      {ck && (
        <div className="nv-cookie" role="dialog" aria-label="Cookies">
          <p><b>{a.site}</b> et ses 847 partenaires respectent votre vie privée. Nous utilisons des cookies pour mesurer l’audience, personnaliser les publicités et savoir que vous êtes là.</p>
          <div>
            <button className="pri" onClick={() => api.setCookies((c) => ({ ...c, [a.site]: true }))}>Tout accepter</button>
            <button onClick={() => api.setCookies((c) => ({ ...c, [a.site]: true }))}>Continuer sans accepter →</button>
          </div>
        </div>
      )}
      {news && !ck && (
        <div className="nv-modal" role="dialog" aria-label="Lettre d’information">
          <div>
            <button className="x" aria-label="Fermer" onClick={() => setNews(false)}><SIco name="x" size={16} /></button>
            <b>Ne manquez plus aucun conseil santé</b>
            <p>Inscrivez-vous à notre lettre d’information : un conseil par jour, dont trois sur le café.</p>
            <input placeholder="Votre adresse e-mail" aria-label="Adresse e-mail" readOnly />
            <button className="pri" onClick={() => setNews(false)}>Non merci, je préfère rester mal informé</button>
          </div>
        </div>
      )}
    </div>
  );
}

const STAR = (n: number) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);

/** Bloc d’une page web structurée (aussi utilisé par ArticleView, ui/media.tsx). */
export function Block({ b }: { b: WebBlock }): ReactNode {
  const { media } = useGame();
  switch (b.k) {
    case "h": return <h2 className="nv-bh">{T(b.text)}</h2>;
    case "p": return <p>{T(b.text)}</p>;
    case "post":
      return (
        <div className={`nv-post${b.op ? " op" : ""}`}>
          <div className="hd"><span className="av" style={{ background: look(b.who).color }} aria-hidden>{b.who.charAt(0).toUpperCase()}</span><span><b>{b.who}</b>{b.badge && <small>{b.badge}</small>}</span><time>{b.at}</time></div>
          <p>{T(b.text)}</p>
          {b.op && <small className="op-tag">Auteur du sujet</small>}
        </div>
      );
    case "kv": return <table className="nv-kv"><tbody>{b.rows.map(([k, v]) => <tr key={k}><th>{k}</th><td>{T(v)}</td></tr>)}</tbody></table>;
    case "list": return b.ordered ? <ol className="nv-ul">{b.items.map((x) => <li key={x}>{T(x)}</li>)}</ol> : <ul className="nv-ul">{b.items.map((x) => <li key={x}>{T(x)}</li>)}</ul>;
    case "notice": return <p className={`nv-notice ${b.tone ?? "info"}`} role="note">{T(b.text)}</p>;
    case "ad": return <aside className="nv-ad"><small>Publicité</small><b>{T(b.title)}</b><span>{T(b.text)}</span>{b.cta && <button onClick={() => void sysAlert({ title: "Impossible d’ouvrir la page", message: "Le réseau est trop faible (une barre)." })}>{b.cta}</button>}</aside>;
    case "review": return <div className="nv-review"><p><span className="st" aria-label={`${b.stars} étoiles sur 5`}>{STAR(b.stars)}</span> <b>{b.who}</b>{b.at && <small> · {b.at}</small>}</p><p>{T(b.text)}</p></div>;
    case "field": return <label className="nv-fieldrow"><span>{b.label}</span><input readOnly value={b.value} type={b.secure ? "password" : "text"} aria-label={b.label} /></label>;
    case "btn": return <button className="nv-btn" onClick={() => (b.go ? go(b.go) : b.alert && void sysAlert({ title: b.alert[0], message: b.alert[1] }))}>{b.label}</button>;
    case "img": return <figure><SafeImg src={media(b.media)} alt={b.caption ?? ""} />{b.caption && <figcaption>{T(b.caption)}</figcaption>}</figure>;
    case "price": return <div className="nv-price"><span><b>{T(b.label)}</b>{b.note && <small>{T(b.note)}</small>}</span><strong>{b.price}</strong></div>;
  }
}

// ————————————————————————————————— onglets

function TabsView({ api, onDone }: { api: NavApi; onDone: () => void }) {
  const { state } = useGame();
  const [priv, setPriv] = useState(false);
  const unlock = () => void sysAlert({ title: "Face ID non reconnu", message: "Réessayez, ou utilisez le code de l’appareil depuis l’écran verrouillé.", actions: [{ id: "ok", label: "Annuler", style: "cancel" }] });
  return (
    <div className="screen nv-app nv-tabs-screen">
      <StatusBar />
      <div className="scroll nv-tabs">
        {priv ? (
          <div className="nv-priv">
            <SIco name="lock" size={44} />
            <b>2 onglets de navigation privée</b>
            <p>Utilisez Face ID pour afficher les onglets de navigation privée.</p>
            <button className="nv-btn" onClick={unlock}>Déverrouiller</button>
          </div>
        ) : (
          <div className="nv-grid">
            {api.nav.tabs.map((t, i) => {
              const e = t.stack[t.pos];
              const title = entryTitle(e, state.items);
              const site = e.k === "page" ? (state.items[e.id] as ArticleItem | undefined)?.site ?? "" : e.k === "site" ? e.site : e.k === "serp" ? "Cherchetout" : "";
              const l = e.k === "serp" ? { color: "#2f6fde", glyph: "C" } : e.k === "start" ? { color: "#3a3a3c", glyph: "★" } : look(site);
              return (
                <div key={t.id} className={`nv-tcard${i === api.nav.cur ? " on" : ""}`}>
                  <button className="prev" onClick={() => { api.select(i); onDone(); }} aria-label={`Onglet : ${title}`}>
                    <span className="band" style={{ background: l.color }} />
                    <span className="ptitle">{T(title)}</span>
                    <i /><i /><i className="s" /><i />
                  </button>
                  <div className="cap"><span className="fav" style={{ background: l.color }}>{l.glyph}</span><span className="ct">{T(title)}</span></div>
                  <button className="x" aria-label={`Fermer l’onglet ${title}`} onClick={() => api.closeTab(i)}><SIco name="x" size={11} stroke={3} /></button>
                </div>
              );
            })}
            {api.nav.tabs.length === 0 && <p className="nv-hint">Aucun onglet ouvert.</p>}
          </div>
        )}
      </div>
      <div className="nv-tabs-bar">
        <button aria-label="Nouvel onglet" onClick={() => { api.newTab(); onDone(); }}><SIco name="plus" size={24} /></button>
        <div className="seg" role="tablist" aria-label="Groupes d’onglets">
          <button role="tab" aria-selected={priv} onClick={() => setPriv(true)}>Privée</button>
          <button role="tab" aria-selected={!priv} onClick={() => setPriv(false)}>{api.nav.tabs.length} onglet{api.nav.tabs.length > 1 ? "s" : ""}</button>
        </div>
        <button className="ok" onClick={onDone}>OK</button>
      </div>
    </div>
  );
}

// ————————————————————————————————— signets, liste de lecture, historique

function BooksView({ api, onClose, onOpen, onSearch }: { api: NavApi; onClose: () => void; onOpen: (e: Entry, label?: string) => void; onSearch: (q: string) => void }) {
  const [seg, setSeg] = useState<"book" | "read" | "hist">("hist");
  const [q, setQ] = useState("");
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const match = (s: string) => !q.trim() || fold(s).includes(fold(q.trim()));
  const today = api.visits.filter((v) => match(v.label));
  return (
    <div className="screen nv-app nv-books">
      <StatusBar />
      <header className="nv-books-hd">
        <div className="seg" role="tablist" aria-label="Signets">
          <button role="tab" aria-selected={seg === "book"} aria-label="Signets" onClick={() => setSeg("book")}><SIco name="book" size={20} /></button>
          <button role="tab" aria-selected={seg === "read"} aria-label="Liste de lecture" onClick={() => setSeg("read")}><Sym name="glasses" size={20} /></button>
          <button role="tab" aria-selected={seg === "hist"} aria-label="Historique" onClick={() => setSeg("hist")}><SIco name="clock" size={20} /></button>
        </div>
        <button className="ok" onClick={onClose}>OK</button>
      </header>
      <div className="scroll nv-books-in">
        {seg === "book" && (
          <>
            <h1>Signets</h1>
            <div className="nv-card nv-list">
              <div className="nv-row folder"><span className="glyph" aria-hidden><Sym name="star" size={20} /></span><span className="grow"><b>Favoris</b></span><small>{FAVS.length}</small></div>
              {FAVS.map((f) => (
                <button key={f.label} className="nv-row sub" onClick={() => (f.search ? onOpen({ k: "start" }) : f.app ? go(`#/${f.app}`) : f.e && onOpen(f.e, f.label))}>
                  <span className="fav" style={{ background: f.color }}>{f.glyph}</span><span className="grow"><b>{f.label}</b></span>
                </button>
              ))}
              <button className="nv-row" onClick={() => onOpen({ k: "page", id: "web-carrieres" }, "Synergex Carrières")}><span className="glyph" aria-hidden><Sym name="folder" size={20} /></span><span className="grow"><b>Synergex — à garder</b><small>1 signet</small></span></button>
            </div>
          </>
        )}
        {seg === "read" && (
          <>
            <h1>Liste de lecture</h1>
            <div className="nv-card nv-list">
              {[...api.reading, ...READING].map((r) => (
                <button key={r.title} className="nv-row" onClick={() => onOpen(r.e, r.title)}><span className="glyph" aria-hidden><Sym name="glasses" size={20} /></span><span className="grow"><b>{T(r.title)}</b><small>{r.site}</small></span></button>
              ))}
            </div>
          </>
        )}
        {seg === "hist" && (
          <>
            <h1>Historique</h1>
            <label className="nv-hsearch"><SIco name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher dans l’historique" aria-label="Rechercher dans l’historique" /></label>
            <div className="nv-card nv-list">
              <button className="nv-row" onClick={() => onOpen({ k: "activity" }, "Activité Cherchetout")}><span className="fav" style={{ background: "#2f6fde" }}>C</span><span className="grow"><b>Activité Cherchetout</b><small>Recherches enregistrées sur votre compte</small></span></button>
            </div>
            {today.length > 0 && (
              <section>
                <h2 className="nv-hday">Aujourd’hui</h2>
                <div className="nv-card nv-list">{today.map((v) => <button key={v.label} className="nv-row" onClick={() => onOpen(v.e, v.label)}><SIco name={v.e.k === "serp" ? "search" : "globe"} size={17} /><span className="grow"><b>{T(v.label)}</b></span></button>)}</div>
              </section>
            )}
            {HISTORY.map((d) => {
              const items = d.items.filter(match);
              if (!items.length) return null;
              return (
                <section key={d.day}>
                  <h2 className="nv-hday">{d.day}</h2>
                  <div className="nv-card nv-list">{items.map((h) => <button key={h} className="nv-row" onClick={() => onSearch(h)}><SIco name={h === "Facebouc" ? "globe" : "search"} size={17} /><span className="grow"><b>{T(h)}</b><small>cherchetout.fr</small></span></button>)}</div>
                </section>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
