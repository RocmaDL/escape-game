"use client";

// Écran d’accueil d’un jPhone habité (audit 01, SYS-30 à SYS-39) : vue Aujourd’hui à gauche,
// trois pages rangées comme Max les a rangées (les applis de tous les jours devant, les
// résolutions abandonnées dans un dossier, une dernière page de restes), le dock, la
// Bibliothèque d’apps. Pastilles « vécues » au déverrouillage (state.initialBadges), appui
// long (menu contextuel, mode édition), dossiers, pilule « Rechercher ».
import "./home.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { APP_IDS, type AppId, type CalendarItem, type ClientState, type Item, type MsgItem, type PhotoItem, type WeatherItem } from "@/shared/types";
import { battery, fictionMin, useGame, useTicker } from "../game";
import { unreadIn } from "../apps/messages";
import { vibrate } from "../sound";
import { StatusBar } from "../ui/common";
import { AppIcon, APP_NAMES } from "../ui/icons";
import { reducedMotion, SearchField, Wallpaper } from "../ui/ios";
import { typo } from "../ui/typo";
import { useImage } from "./lock";
import { launch } from "./system";

// ————————————————————————————————— Rangement

type Cell =
  | { kind: "app"; id: AppId; at: string }
  | { kind: "folder"; name: string; apps: AppId[]; at: string }
  | { kind: "widget"; w: "meteo" | "agenda" | "suggestions" | "souvenirs" | "batteries"; at: string };

const app = (id: AppId, row: number, col: number): Cell => ({ kind: "app", id, at: `${row} / ${col}` });
const folder = (name: string, apps: AppId[], row: number, col: number): Cell => ({ kind: "folder", name, apps, at: `${row} / ${col}` });

/** Le dock : ce que Max touche cent fois par jour. */
const DOCK: AppId[] = ["telephone", "messages", "whatsup", "navigateur"];

/** Pages de l’accueil (grille 4 × 6). Les applis du jeu restent hors des dossiers. */
const PAGES: Cell[][] = [
  [
    { kind: "widget", w: "meteo", at: "1 / 1 / 3 / 3" },
    { kind: "widget", w: "agenda", at: "1 / 3 / 3 / 5" },
    app("gmaille", 3, 1), app("galerie", 3, 2), app("appareil", 3, 3), app("mapz", 3, 4),
    app("instagrim", 4, 1), app("facebouc", 4, 2), app("spotifaille", 4, 3), app("notes", 4, 4),
    { kind: "widget", w: "suggestions", at: "5 / 1 / 7 / 5" },
  ],
  [
    { kind: "widget", w: "souvenirs", at: "1 / 1 / 3 / 5" },
    app("calendrier", 3, 1), app("meteo", 3, 2), app("horloge", 3, 3), app("rappels", 3, 4),
    app("sante", 4, 1), app("wallette", 4, 2), app("creditnord", 4, 3), app("reglages", 4, 4),
    app("ubaireats", 5, 1), app("bonrecoin", 5, 2), app("jstore", 5, 3), app("candycrouche", 5, 4),
    // Noms de dossiers : ceux que Max a tapés (et « Utilitaires », que le jPhone propose tout seul).
    folder("Boulot 🙃", ["tchims", "linkedout", "fichiers"], 6, 1),
    folder("Résolutions", ["stravaille", "hiboulingo"], 6, 2),
    folder("Utilitaires", ["calculatrice", "boussole", "dictaphone", "outes"], 6, 3),
  ],
  [
    // Dernière page : les applis installées « pour une fois » et jamais rangées.
    { kind: "widget", w: "batteries", at: "1 / 1 / 3 / 3" },
    app("trains", 1, 3), app("lavoix", 1, 4), app("doctoliste", 2, 3),
  ],
];

/** Bibliothèque d’apps : catégories automatiques du jPhone. */
const LIBRARY: { name: string; apps: AppId[] }[] = [
  { name: "Suggestions", apps: ["messages", "whatsup", "telephone", "mapz"] },
  { name: "Ajouts récents", apps: ["lavoix", "trains", "doctoliste"] },
  { name: "Réseaux sociaux", apps: ["whatsup", "instagrim", "facebouc", "messages", "telephone", "linkedout"] },
  { name: "Utilitaires", apps: ["reglages", "navigateur", "calculatrice", "horloge", "boussole", "dictaphone", "fichiers", "outes", "jstore"] },
  { name: "Productivité et finance", apps: ["gmaille", "notes", "calendrier", "rappels", "creditnord", "wallette", "tchims"] },
  { name: "Photo et vidéo", apps: ["galerie", "appareil"] },
  { name: "Divertissement", apps: ["spotifaille"] },
  { name: "Santé et forme", apps: ["sante", "stravaille", "doctoliste"] },
  { name: "Voyages", apps: ["mapz", "trains"] },
  { name: "Shopping et cuisine", apps: ["ubaireats", "bonrecoin"] },
  { name: "Éducation", apps: ["hiboulingo"] },
  { name: "Infos et lecture", apps: ["lavoix", "meteo", "navigateur"] },
  { name: "Jeux", apps: ["candycrouche"] },
];

/**
 * Pastilles des applis de décor, cohérentes avec leur écran (jStore : 9 mises à jour…).
 * `state.initialBadges` (serveur) prime sur ces valeurs.
 */
/** « Demain », « sam. 5 déc. » : date d’un évènement de l’agenda (AAAA-MM-JJ). */
function evDay(date: string): string {
  if (date === "2026-11-29") return "Demain";
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const wd = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."][dt.getUTCDay()];
  const mo = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][m - 1];
  return `${wd} ${d} ${mo}`;
}

const DECOR_BADGES: Partial<Record<AppId, number>> = { jstore: 9, hiboulingo: 1, linkedout: 3 };

// ————————————————————————————————— Pastilles

export function useBadges(): Record<AppId, number> {
  const { state, seen } = useGame();
  return useMemo(() => computeBadges(state, seen), [state, seen]);
}

const openedKey = (id: AppId) => `ouvert:${id}`;

function computeBadges(state: ClientState, seen: Record<string, number>): Record<AppId, number> {
  const base = (state.unlockedAt ?? 0) + 1500;
  const items = Object.values(state.items);
  const newer = (pred: (i: Item) => boolean, key: string) => items.filter((i) => pred(i) && i.t > Math.max(base, seen[key] ?? 0)).length;
  const sumThreads = (a: "messages" | "whatsup") => state.threads.filter((t) => t.app === a).reduce((n, t) => n + unreadIn(state.items, t.id, seen[t.id] ?? 0, base), 0);
  const zero = Object.fromEntries(APP_IDS.map((id) => [id, 0])) as Record<AppId, number>;
  const live: Record<AppId, number> = {
    ...zero,
    messages: sumThreads("messages"),
    whatsup: sumThreads("whatsup"),
    gmaille: items.filter((i) => i.kind === "mail" && i.t > base && !seen[`mail:${i.id}`]).length,
    instagrim: items.filter((i) => i.kind === "story" && i.t > base && !seen[`story:${i.id}`]).length,
    facebouc: newer((i) => i.kind === "post", "facebouc"),
    navigateur: newer((i) => i.kind === "article", "navigateur"),
    galerie: newer((i) => i.kind === "photo" || i.kind === "video", "galerie"),
    telephone: state.callLog.filter((c) => c.missed && c.t > (seen.telephone ?? 0)).length,
    // La mise à jour de jOS en attente, si le serveur ne donne pas de pastille à Réglages.
    reglages: state.initialBadges?.reglages !== undefined || seen["reglages:maj"] ? 0 : 1,
  };
  // Pastilles « vécues » de la nuit : elles s’ajoutent au compte en direct jusqu’à ce qu’on ouvre l’appli.
  const lived = { ...DECOR_BADGES, ...(state.initialBadges ?? {}) };
  for (const id of APP_IDS) {
    const n = lived[id];
    if (n && !seen[openedKey(id)]) live[id] += n;
  }
  return live;
}

// ————————————————————————————————— Icônes

interface IconProps {
  id: AppId;
  badge: number;
  dock?: boolean;
  /** Sans nom ni pastille (tuiles de la Bibliothèque). */
  bare?: boolean;
  onLaunch: (id: AppId, el: HTMLElement | null, hash?: string) => void;
  onMenu?: (id: AppId, el: HTMLElement) => void;
}

/** Appui long de 450 ms (menu contextuel) ; le toucher qui suit ne lance pas l’appli. */
function useLongPress(onLong: (el: HTMLElement) => void) {
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const clear = () => {
    if (t.current) clearTimeout(t.current);
    t.current = null;
  };
  return {
    fired,
    handlers: {
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        fired.current = false;
        origin.current = { x: e.clientX, y: e.clientY };
        const el = e.currentTarget;
        clear();
        t.current = setTimeout(() => {
          fired.current = true;
          vibrate(12);
          onLong(el);
        }, 450);
      },
      onPointerMove: (e: React.PointerEvent) => {
        const o = origin.current;
        if (o && Math.hypot(e.clientX - o.x, e.clientY - o.y) > 8) clear();
      },
      onPointerUp: clear,
      onPointerCancel: clear,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
  };
}

function Icon({ id, badge, dock, bare, onLaunch, onMenu }: IconProps) {
  const lp = useLongPress((el) => onMenu?.(id, el));
  return (
    <button
      className={`app-ico${bare ? " sm" : ""}`}
      {...(onMenu ? lp.handlers : {})}
      onClick={(e) => {
        if (lp.fired.current) return;
        onLaunch(id, (e.currentTarget as HTMLElement).querySelector(".ico"));
      }}
      aria-label={`${APP_NAMES[id]}${badge ? `, ${badge} nouveau${badge > 1 ? "x" : ""}` : ""}`}
    >
      <span className="ico"><AppIcon id={id} /></span>
      {!dock && !bare && <span className="lbl">{APP_NAMES[id]}</span>}
      {badge > 0 && !bare && <span className="app-badge num">{badge}</span>}
    </button>
  );
}

function FolderIcon({ name, apps, badges, onOpen }: { name: string; apps: AppId[]; badges: Record<AppId, number>; onOpen: (el: HTMLElement) => void }) {
  const n = apps.reduce((s, a) => s + (badges[a] ?? 0), 0);
  return (
    <button className="app-ico hm-folder" onClick={(e) => onOpen(e.currentTarget.querySelector(".ico") as HTMLElement)} aria-label={`Dossier ${name}, ${apps.length} apps${n ? `, ${n} nouveau${n > 1 ? "x" : ""}` : ""}`}>
      <span className="ico hmf-tile" aria-hidden>
        {apps.slice(0, 9).map((a) => <span key={a}><AppIcon id={a} /></span>)}
      </span>
      <span className="lbl">{name}</span>
      {n > 0 && <span className="app-badge num">{n}</span>}
    </button>
  );
}

// ————————————————————————————————— Écran d’accueil

const HOME_WALLPAPER = "/system/home-biscotte.webp";

export function PhoneHome({ entering = false }: { entering?: boolean }) {
  const { state, markSeen } = useGame();
  const badges = useBadges();
  useTicker(20000);
  const pagesRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  // Index des panneaux : 0 = Aujourd’hui, 1 à 3 = pages, 4 = Bibliothèque d’apps.
  const NPANELS = PAGES.length + 2;
  const [panel, setPanel] = useState(1);
  const [moving, setMoving] = useState(false);
  const [edit, setEdit] = useState(false);
  const [menu, setMenu] = useState<{ id: AppId; rect: DOMRect } | null>(null);
  const [openFolder, setOpenFolder] = useState<{ name: string; apps: AppId[]; rect: DOMRect } | null>(null);
  const wpOk = useImage(HOME_WALLPAPER);
  const moveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onLaunch = useCallback(
    (id: AppId, el: HTMLElement | null, hash?: string) => {
      if (edit) return;
      markSeen(openedKey(id));
      launch(id, el, hash);
    },
    [edit, markSeen],
  );
  const onMenu = useCallback((id: AppId, el: HTMLElement) => {
    if (edit) return;
    const ico = (el.querySelector(".ico") as HTMLElement | null) ?? el;
    setMenu({ id, rect: ico.getBoundingClientRect() });
  }, [edit]);

  // On arrive sur la page 1 (la vue Aujourd’hui est à gauche).
  useLayoutEffect(() => {
    const el = pagesRef.current;
    if (el) el.scrollLeft = el.clientWidth;
  }, []);

  // Barre d’accueil, geste ou sélecteur : retour à la page 1, en glissant si l’accueil est déjà
  // à l’écran, d’un coup sinon (il était caché sous l’appli). Dossier et mode édition se ferment.
  useEffect(() => {
    const h = () => {
      const el = pagesRef.current;
      if (!el) return;
      const visible = !window.location.hash || window.location.hash === "#/";
      setOpenFolder(null);
      setEdit(false);
      setMenu(null);
      el.scrollTo({ left: el.clientWidth, behavior: visible && !reducedMotion() ? "smooth" : "auto" });
    };
    window.addEventListener("afw:home", h);
    return () => window.removeEventListener("afw:home", h);
  }, []);

  const onScroll = () => {
    const el = pagesRef.current;
    if (!el) return;
    setPanel(Math.round(el.scrollLeft / el.clientWidth));
    setMoving(true);
    if (moveTimer.current) clearTimeout(moveTimer.current);
    moveTimer.current = setTimeout(() => setMoving(false), 900);
  };
  const goPanel = (p: number, smooth = true) => {
    const el = pagesRef.current;
    if (!el) return;
    el.scrollTo({ left: p * el.clientWidth, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
  };

  // Glisser à la souris (sur écran tactile, le défilement natif s’en charge).
  const md = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  useEffect(() => {
    const el = pagesRef.current;
    if (!el) return;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if ((e.target as HTMLElement).closest("input, .lib-in .lib-list")) return;
      md.current = { x: e.clientX, left: el.scrollLeft, moved: false };
    };
    const move = (e: PointerEvent) => {
      const d = md.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 6) {
        d.moved = true;
        el.style.scrollSnapType = "none";
        el.scrollLeft = d.left - dx;
      }
    };
    const up = (e: PointerEvent) => {
      const d = md.current;
      md.current = null;
      if (!d || !d.moved) return;
      const dx = e.clientX - d.x;
      const cur = Math.round(d.left / el.clientWidth);
      const target = Math.max(0, Math.min(NPANELS - 1, Math.abs(dx) > 50 ? cur + (dx < 0 ? 1 : -1) : cur));
      el.style.scrollSnapType = "";
      el.scrollTo({ left: target * el.clientWidth, behavior: "smooth" });
      const stop = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      el.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 50);
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [NPANELS]);

  // Pilule « Rechercher » : la recherche système (Spotlight) si la couche système l’écoute,
  // sinon la recherche de la Bibliothèque d’apps.
  const openSearch = () => {
    const ev = new CustomEvent("afw:spotlight", { cancelable: true });
    window.dispatchEvent(ev);
    if (ev.defaultPrevented) return;
    goPanel(NPANELS - 1);
    setTimeout(() => searchRef.current?.focus(), reducedMotion() ? 0 : 420);
  };

  const onLib = panel === NPANELS - 1;
  const onToday = panel === 0;
  const renderCell = (c: Cell, i: number) => {
    const style: CSSProperties = { gridArea: c.at };
    if (c.kind === "app") {
      return (
        <div key={c.id} className="hm-cell" style={style}>
          <Icon id={c.id} badge={badges[c.id]} onLaunch={onLaunch} onMenu={onMenu} />
        </div>
      );
    }
    if (c.kind === "folder") {
      return (
        <div key={c.name} className="hm-cell" style={style}>
          <FolderIcon name={c.name} apps={c.apps} badges={badges} onOpen={(el) => !edit && setOpenFolder({ name: c.name, apps: c.apps, rect: el.getBoundingClientRect() })} />
        </div>
      );
    }
    return <HomeWidget key={`${c.w}-${i}`} kind={c.w} style={style} onLaunch={onLaunch} />;
  };

  return (
    <div className={`screen hm${entering ? " hm-enter" : ""}${edit ? " hm-edit" : ""}`} onClick={edit ? (e) => { if (!(e.target as HTMLElement).closest(".app-ico, .hm-w")) setEdit(false); } : undefined}>
      <div className="hm-wp" aria-hidden>
        {wpOk === true ? <img src={HOME_WALLPAPER} alt="" draggable={false} /> : <Wallpaper variant="home" />}
        <i className="hm-wp-dim" style={{ opacity: onLib || onToday ? 1 : 0 }} />
      </div>
      <StatusBar />
      {edit && <button className="hm-done" onClick={() => setEdit(false)}>OK</button>}
      <div className="hm-pages" ref={pagesRef} onScroll={onScroll}>
        <section className="hm-page hm-today" aria-label="Aujourd’hui">
          <TodayView onLaunch={onLaunch} />
        </section>
        {PAGES.map((cells, p) => (
          <section key={p} className="hm-page" aria-label={`Écran d’accueil, page ${p + 1}`}>
            <div className="hm-grid">{cells.map(renderCell)}</div>
          </section>
        ))}
        <section className="hm-page lib" aria-label="Bibliothèque d’apps">
          <AppLibrary badges={badges} onLaunch={onLaunch} inputRef={searchRef} />
        </section>
      </div>

      <div className={`hm-dots${moving || onLib || onToday ? " show" : ""}`}>
        <button className="hm-search" onClick={openSearch} aria-label="Rechercher" tabIndex={moving ? -1 : 0}>
          <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M15.5 15.5l5 5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" /></svg>
          Rechercher
        </button>
        <div className="hm-pdots" role="tablist" aria-label="Pages">
          {Array.from({ length: PAGES.length }).map((_, i) => (
            <button key={i} role="tab" aria-selected={panel === i + 1} aria-label={`Page ${i + 1}`} onClick={() => goPanel(i + 1)}><i /></button>
          ))}
        </div>
      </div>
      <div className={`hm-dock${onToday ? " dim" : ""}`}>
        {DOCK.map((id) => <Icon key={id} id={id} badge={badges[id]} dock onLaunch={onLaunch} onMenu={onMenu} />)}
      </div>
      <div className="hm-homerow" aria-hidden><i /></div>

      {openFolder && (
        <FolderView folder={openFolder} badges={badges} onClose={() => setOpenFolder(null)} onLaunch={(id, el) => { setOpenFolder(null); onLaunch(id, el); }} onMenu={onMenu} />
      )}
      {menu && (
        <IconMenu
          id={menu.id}
          rect={menu.rect}
          badge={badges[menu.id]}
          state={state}
          onClose={() => setMenu(null)}
          onEdit={() => { setMenu(null); setOpenFolder(null); setEdit(true); }}
          onGo={(hash) => { const id = menu.id; setMenu(null); onLaunch(id, null, hash); }}
        />
      )}
    </div>
  );
}

// ————————————————————————————————— Dossier ouvert

function FolderView({ folder: f, badges, onClose, onLaunch, onMenu }: { folder: { name: string; apps: AppId[]; rect: DOMRect }; badges: Record<AppId, number>; onClose: () => void; onLaunch: (id: AppId, el: HTMLElement | null) => void; onMenu: (id: AppId, el: HTMLElement) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // Le dossier s’ouvre depuis sa vignette (zoom), comme sur iOS.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    const r = el.getBoundingClientRect();
    const sx = f.rect.width / r.width;
    const dx = f.rect.left + f.rect.width / 2 - (r.left + r.width / 2);
    const dy = f.rect.top + f.rect.height / 2 - (r.top + r.height / 2);
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${sx})`, opacity: 0.6, borderRadius: "40px" }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.32,.72,0,1)" });
  }, [f.rect]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="hmf-bg" role="dialog" aria-label={`Dossier ${f.name}`} onClick={onClose}>
      <h3>{f.name}</h3>
      <div className="hmf-panel" ref={ref} onClick={(e) => e.stopPropagation()}>
        {f.apps.map((a) => <Icon key={a} id={a} badge={badges[a]} onLaunch={onLaunch} onMenu={onMenu} />)}
      </div>
    </div>
  );
}

// ————————————————————————————————— Menu contextuel (appui long)

function IconMenu({ id, rect, badge, state, onClose, onEdit, onGo }: { id: AppId; rect: DOMRect; badge: number; state: ClientState; onClose: () => void; onEdit: () => void; onGo: (hash?: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    const scr = box.current?.parentElement?.getBoundingClientRect();
    if (scr) setHost(scr);
  }, []);
  const thread = (tid: string) => state.threads.find((t) => t.id === tid);
  const quick: { label: string; hash?: string; icon: ReactNode }[] = [];
  const person = <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12 4a4 4 0 110 8 4 4 0 010-8zm-7 16c.6-3.6 3.5-6 7-6s6.4 2.4 7 6z" /></svg>;
  const bubble = <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12 4c-4.7 0-8.5 3-8.5 6.8 0 2.1 1.2 4 3 5.2L5.8 20l4.1-2c.7.1 1.4.2 2.1.2 4.7 0 8.5-3 8.5-6.8S16.7 4 12 4z" /></svg>;
  if (id === "messages" && thread("t-avocat")) quick.push({ label: thread("t-avocat")!.title, hash: "#/messages/t-avocat", icon: person });
  if (id === "messages") quick.push({ label: "Nouveau message", hash: "#/messages", icon: bubble });
  if (id === "whatsup") {
    for (const tid of ["w-camille", "w-jojo"]) if (thread(tid)) quick.push({ label: thread(tid)!.title, hash: `#/whatsup/${tid}`, icon: person });
  }
  if (id === "galerie") quick.push({ label: "Souvenirs", hash: "#/galerie/souvenirs", icon: <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M6 16l4-4 3 3 2-2 3 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg> });
  if (id === "appareil") quick.push({ label: "Prendre un selfie", icon: <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M4 7h3l1.5-2h7L17 7h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1zm8 3a3.5 3.5 0 100 7 3.5 3.5 0 000-7z" /></svg> });
  if (id === "telephone") quick.push({ label: "Afficher les récents", icon: <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M12 3.5a8.5 8.5 0 110 17 8.5 8.5 0 010-17zm-1 3.5v6l4.5 2.7 1-1.7-3.5-2V7z" /></svg> });
  const below = rect.top < (host ? host.top + host.height * 0.55 : 420);
  const style: CSSProperties = host
    ? {
        left: Math.min(Math.max(12, rect.left - host.left - 8), host.width - 286),
        ...(below ? { top: rect.bottom - host.top + 14 } : { bottom: host.bottom - rect.top + 14 }),
      }
    : {};
  return (
    <div className="hmm-bg" ref={box} onClick={onClose} role="dialog" aria-label={`Actions pour ${APP_NAMES[id]}`}>
      {host && (
        <span className="hmm-ico" style={{ left: rect.left - host.left, top: rect.top - host.top, width: rect.width, height: rect.height }} aria-hidden>
          <AppIcon id={id} />
          {badge > 0 && <span className="app-badge num">{badge}</span>}
        </span>
      )}
      <div className={`hmm-menu${below ? "" : " up"}`} style={style} onClick={(e) => e.stopPropagation()} role="menu">
        {quick.map((q) => (
          <button key={q.label} role="menuitem" onClick={() => onGo(q.hash)}><span>{typo(q.label)}</span>{q.icon}</button>
        ))}
        {quick.length > 0 && <i className="hmm-sep" aria-hidden />}
        <button role="menuitem" onClick={onEdit}>
          <span>Modifier l’écran d’accueil</span>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><rect x="5" y="2.5" width="14" height="19" rx="3" fill="none" stroke="currentColor" strokeWidth="1.9" /><path d="M9 8h2v2H9zm4 0h2v2h-2zm-4 4h2v2H9zm4 0h2v2h-2z" fill="currentColor" /></svg>
        </button>
      </div>
    </div>
  );
}

// ————————————————————————————————— Widgets

function HomeWidget({ kind, style, onLaunch }: { kind: "meteo" | "agenda" | "suggestions" | "souvenirs" | "batteries"; style: CSSProperties; onLaunch: (id: AppId, el: HTMLElement | null, hash?: string) => void }) {
  switch (kind) {
    case "meteo":
      return <WeatherWidget style={style} onLaunch={onLaunch} />;
    case "agenda":
      return <AgendaWidget style={style} onLaunch={onLaunch} />;
    case "suggestions":
      return <SuggestionsWidget style={style} onLaunch={onLaunch} />;
    case "souvenirs":
      return <MemoriesWidget style={style} onLaunch={onLaunch} />;
    case "batteries":
      return <BatteryWidget style={style} />;
  }
}

function WeatherWidget({ style, onLaunch }: { style: CSSProperties; onLaunch: IconProps["onLaunch"] }) {
  const { state } = useGame();
  const w = state.items.weather as WeatherItem | undefined;
  return (
    <button className="hm-w s meteo" style={style} onClick={(e) => onLaunch("meteo", e.currentTarget)} aria-label={`Météo : ${w?.sky ?? "Pluie"}, ${w?.now ?? 9} degrés`}>
      <span className="wm-city">{w?.city ?? "Valmont-sur-Deûle"} <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden><path d="M9.5.5L.8 4.3l3.8.9.9 3.8z" fill="currentColor" /></svg></span>
      <span className="wm-t num">{w?.now ?? 9}°</span>
      <span className="wm-rain" aria-hidden><RainIcon /></span>
      <span className="wm-sky">{w?.sky ?? "Pluie"}</span>
      <span className="wm-mm num">Max. {w?.max ?? 11}° Min. {w?.min ?? 6}°</span>
    </button>
  );
}

function AgendaWidget({ style, onLaunch }: { style: CSSProperties; onLaunch: IconProps["onLaunch"] }) {
  const { state } = useGame();
  const cal = state.items.calendar as CalendarItem | undefined;
  const next = cal?.events.filter((e) => e.date >= "2026-11-29" && !e.status).sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")))[0];
  return (
    <button className="hm-w s cal" style={style} onClick={(e) => onLaunch("calendrier", e.currentTarget)} aria-label="Calendrier">
      <span className="wc-day">SAMEDI</span>
      <span className="wc-n num">28</span>
      {next ? (
        <span className="wc-ev">
          <i style={{ background: next.color ?? "#ff9f0a" }} />
          <span><small className="wc-when">{evDay(next.date).toUpperCase()}</small><b>{next.title}</b><small>{next.time ?? "Toute la journée"}</small></span>
        </span>
      ) : (
        <span className="wc-none">Aucun évènement aujourd’hui</span>
      )}
    </button>
  );
}

/** Suggestions Siri : la dernière conversation, et quatre applis. */
function SuggestionsWidget({ style, onLaunch }: { style: CSSProperties; onLaunch: IconProps["onLaunch"] }) {
  const { state, now } = useGame();
  const th = state.threads.find((t) => t.id === "t-avocat");
  const msgs = Object.values(state.items).filter((i): i is MsgItem => i.kind === "msg" && i.thread === "t-avocat" && i.from !== "me" && !!i.text).sort((a, b) => b.t - a.t);
  const last = msgs[0];
  const pending = Object.values(state.items).some((i) => i.kind === "request" && !i.solved);
  const ago = last ? Math.max(0, fictionMin(state, now()) - fictionMin(state, last.t)) : 0;
  const when = !last ? "" : ago < 1 ? "maintenant" : ago < 60 ? `il y a ${ago} min` : `il y a ${Math.floor(ago / 60)} h`;
  return (
    <div className="hm-w m siri" style={style}>
      <span className="sw-h">Suggestions Siri</span>
      <button className="sw-row" onClick={(e) => onLaunch("messages", e.currentTarget, "#/messages/t-avocat")} aria-label={`${th?.title ?? "Maître Lacombe-Fontaine"}${pending ? ", attend votre réponse" : ""}`}>
        <span className="sw-av" style={th?.color ? { background: th.color } : undefined}>{th?.initials ?? "HL"}</span>
        <span className="sw-tx">
          <b>{th?.title ?? "Maître Lacombe-Fontaine"}</b>
          <span>{last?.text ? typo(last.text) : "Messages"}</span>
          {last && <small>Messages · {when}</small>}
        </span>
        {pending && <span className="app-badge inline">1</span>}
      </button>
      <span className="sw-apps">
        {(["messages", "telephone", "whatsup", "mapz"] as AppId[]).map((a) => (
          <button key={a} className="sw-ic" onClick={(e) => onLaunch(a, e.currentTarget)} aria-label={APP_NAMES[a]}><AppIcon id={a} /></button>
        ))}
      </span>
    </div>
  );
}

/** Souvenirs : trois photos qui tournent (fondu toutes les 8 s), seulement parmi celles déjà livrées. */
const MEMORIES: { id: string; title: string; sub: string }[] = [
  { id: "ph-biscotte-1", title: "Biscotte au fil des jours", sub: "SOUVENIR" },
  { id: "ph-mamie", title: "Les 91 ans de Mamie", sub: "NOVEMBRE 2025" },
  { id: "ph-biscotte-2", title: "Elle a choisi son carton", sub: "SOUVENIR" },
];
function MemoriesWidget({ style, onLaunch }: { style: CSSProperties; onLaunch: IconProps["onLaunch"] }) {
  const { state, media } = useGame();
  const list = MEMORIES.filter((m) => state.items[m.id]?.kind === "photo");
  const [i, setI] = useState(0);
  useEffect(() => {
    if (list.length < 2 || reducedMotion()) return;
    const t = setInterval(() => setI((n) => n + 1), 8000);
    return () => clearInterval(t);
  }, [list.length]);
  const cur = list.length ? list[i % list.length] : null;
  return (
    <button className="hm-w m photos" style={style} onClick={(e) => onLaunch("galerie", e.currentTarget, "#/galerie/souvenirs")} aria-label={`Photos : ${cur?.title ?? "Souvenirs"}`}>
      {list.map((m, k) => (
        <img key={m.id} src={media((state.items[m.id] as PhotoItem).media)} alt="" className={cur?.id === m.id ? "on" : ""} style={{ animationDelay: `${-k * 3}s` }} />
      ))}
      <span className="ph-cap"><small>{cur?.sub ?? "SOUVENIRS"}</small><b>{cur?.title ?? "Photos"}</b></span>
    </button>
  );
}

function BatteryWidget({ style }: { style: CSSProperties }) {
  const { state, now } = useGame();
  const lvl = battery(state, now());
  return (
    <div className="hm-w s batt" style={style} role="img" aria-label={`Batterie du jPhone : ${lvl} %, en charge`}>
      <span className="bw-ring" style={{ ["--p" as string]: `${Math.max(2, lvl)}%` }}>
        <i />
        <svg width="20" height="30" viewBox="0 0 20 30" aria-hidden><rect x="1.5" y="1.5" width="17" height="27" rx="4" fill="none" stroke="#fff" strokeWidth="2.2" /><path d="M11.2 8L6.5 15.6h3.4l-.9 6.4 4.6-7.7h-3.3z" fill="#30d158" /></svg>
      </span>
      <span className="bw-l"><b className="num">{lvl} %</b></span>
    </div>
  );
}

// ————————————————————————————————— Vue Aujourd’hui (à gauche de la page 1)

function TodayView({ onLaunch }: { onLaunch: IconProps["onLaunch"] }) {
  const { state } = useGame();
  const w = state.items.weather as WeatherItem | undefined;
  const cal = state.items.calendar as CalendarItem | undefined;
  const upcoming = (cal?.events ?? []).filter((e) => e.date >= "2026-11-29" && !e.status).sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? ""))).slice(0, 2);
  const glyph = (s: string) => (s === "lune" ? "☾" : s === "nuage" ? "☁︎" : s === "orage" ? "ϟ" : "☂︎");
  return (
    <div className="td-in">
      <div className="td-date"><b>samedi</b> 28 novembre</div>
      <button className="hm-w td-w td-meteo" onClick={(e) => onLaunch("meteo", e.currentTarget)} aria-label="Météo heure par heure">
        <span className="td-mh">
          <span><b>{w?.city ?? "Valmont-sur-Deûle"}</b><span className="num">{w?.now ?? 9}°</span></span>
          <span className="td-sky">{w?.sky ?? "Pluie"}<small className="num">Max. {w?.max ?? 11}° Min. {w?.min ?? 6}°</small></span>
        </span>
        <span className="td-hours">
          {(w?.hours ?? []).slice(0, 6).map((h) => (
            <span key={h.h}><small>{h.h}</small><i aria-hidden>{glyph(h.sky)}</i><b className="num">{h.t}°</b></span>
          ))}
        </span>
      </button>
      <button className="hm-w td-w td-cal" onClick={(e) => onLaunch("calendrier", e.currentTarget)} aria-label="Agenda à venir">
        <small className="td-h">À VENIR</small>
        {upcoming.length ? upcoming.map((e) => (
          <span key={e.id} className="td-ev"><i style={{ background: e.color ?? "#ff9f0a" }} /><span><b>{e.title}</b><small>{evDay(e.date)}{e.time ? ` · ${e.time}` : ""}{e.place ? ` · ${e.place}` : ""}</small></span></span>
        )) : <span className="td-none">Aucun évènement à venir</span>}
      </button>
      <div className="hm-w td-w td-screen" role="img" aria-label="Temps d’écran : moyenne quotidienne 6 heures 42 cette semaine">
        <small className="td-h">TEMPS D’ÉCRAN</small>
        <span className="td-st"><b className="num">6 h 42</b><small>Moyenne quotidienne, cette semaine</small></span>
        <span className="td-bars" aria-hidden>
          {[["L", 62], ["M", 70], ["M", 88], ["J", 54], ["V", 96], ["S", 4], ["D", 0]].map(([d, v], k) => (
            <span key={k}><i style={{ height: `${v}%` }} /><small>{d}</small></span>
          ))}
        </span>
        <span className="td-apps"><span><i style={{ background: "#c8318a" }} />Instagrim · 1 h 58</span><span><i style={{ background: "#27b84d" }} />WhatsUp · 1 h 21</span><span><i style={{ background: "#2ebd59" }} />Spotifaille · 52 min</span></span>
      </div>
    </div>
  );
}

// ————————————————————————————————— Bibliothèque d’apps

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ALPHA = [...APP_IDS].sort((a, b) => norm(APP_NAMES[a]).localeCompare(norm(APP_NAMES[b]), "fr"));

function AppLibrary({ badges, onLaunch, inputRef }: { badges: Record<AppId, number>; onLaunch: IconProps["onLaunch"]; inputRef: React.RefObject<HTMLInputElement | null> }) {
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    inputRef.current = wrap.current?.querySelector("input") ?? null;
  });
  const listing = focused || q.trim() ? ALPHA.filter((a) => !q.trim() || norm(APP_NAMES[a]).includes(norm(q.trim()))) : null;
  const cat = LIBRARY.find((c) => c.name === open);
  let letter = "";
  return (
    <div className="lib-in" ref={wrap}>
      <div className="lib-top">
        <SearchField value={q} onChange={setQ} placeholder="Bibliothèque d’apps" label="Rechercher dans la Bibliothèque d’apps" onFocus={() => setFocused(true)} />
        {listing && <button className="lib-cancel" onClick={() => { setQ(""); setFocused(false); }}>Annuler</button>}
      </div>
      {listing ? (
        <div className="lib-list">
          {listing.length === 0 && <p className="lib-empty">Aucun résultat</p>}
          {listing.map((a) => {
            const l = norm(APP_NAMES[a]).charAt(0).toUpperCase();
            const head = l !== letter;
            letter = l;
            return (
              <div key={a}>
                {head && !q.trim() && <h4 className="lib-letter">{l}</h4>}
                <button className="lib-row" onClick={(e) => onLaunch(a, (e.currentTarget as HTMLElement).querySelector(".lib-ri"))}>
                  <span className="lib-ri"><AppIcon id={a} /></span>
                  <span>{APP_NAMES[a]}</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="lib-grid">
          {LIBRARY.map((c) => (
            <div key={c.name} className="lib-cat">
              <div className="lib-tile">
                {c.apps.slice(0, c.apps.length > 4 ? 3 : 4).map((a) => (
                  <Icon key={a} id={a} badge={0} dock onLaunch={onLaunch} />
                ))}
                {c.apps.length > 4 && (
                  <button className="lib-mini" aria-label={`Afficher toutes les apps de ${c.name}`} onClick={() => setOpen(c.name)}>
                    {c.apps.slice(3, 7).map((a) => <span key={a}><AppIcon id={a} /></span>)}
                  </button>
                )}
              </div>
              <span className="lib-name">{c.name}</span>
            </div>
          ))}
        </div>
      )}
      {cat && (
        <div className="lib-folder" role="dialog" aria-label={cat.name} onClick={() => setOpen(null)}>
          <h3>{cat.name}</h3>
          <div className="lib-fgrid" onClick={(e) => e.stopPropagation()}>
            {cat.apps.map((a) => <Icon key={a} id={a} badge={badges[a]} onLaunch={(id, el) => { setOpen(null); onLaunch(id, el); }} />)}
          </div>
        </div>
      )}
    </div>
  );
}

const RainIcon = () => (
  <svg width="26" height="24" viewBox="0 0 24 22" aria-hidden>
    <path d="M7 12a4.5 4.5 0 01.6-8.9A6 6 0 0118.7 6 3.5 3.5 0 0118 13H7z" fill="#fff" />
    <path d="M8 16l-1.5 3M12.5 16L11 19M17 16l-1.5 3" stroke="#7fc6ff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);
