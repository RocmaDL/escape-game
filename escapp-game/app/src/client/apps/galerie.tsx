"use client";

// Galerie (parodie de Photos) : Bibliothèque (Années, Mois, Tous), Pour vous (souvenirs),
// Albums (personnels, partagés, personnes et animaux, lieux, types de médias, masquées,
// supprimées), Rechercher ; visionneuse plein écran (galerie-viewer.tsx).
// Tout le contenu vient du serveur : photos (`mem-*` de la bible §7), souvenirs, albums,
// personnes et lieux (item « library », server/scenario/extra/perso.ts). Les milliers
// d’anciennes photos restées dans Nuage+ (stockage saturé, Wi-Fi non connecté) sont dessinées
// en CSS à partir des totaux par année : aucune image, aucune information.
import "./sysapps.css";
import "./galerie.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { fmtTime, MONTHS, toLocalDate, WEEKDAYS } from "@/shared/fiction-date";
import type { PhotoItem, VideoItem } from "@/shared/types";
import type { LibraryItem, Memory } from "@/shared/perso";
import { fictionMin, useGame } from "../game";
import { back, go } from "../router";
import { actionSheet, hud, sysAlert } from "../ui/alert";
import { StatusBar } from "../ui/common";
import { IosPage, reducedMotion, SearchField, Segmented, TabBar } from "../ui/ios";
import { currentMusic, playMusic, stopMusic } from "../sound";
import { FRANCE, GalerieViewer, type Slide, type ViewerMeta } from "./galerie-viewer";
import { askCode, fmtInt, persoItem, plural, Thumb, tint, updateLocal, useLocal, type LocalShot } from "./perso-kit";
import { Sym } from "../ui/sym";

type M = PhotoItem | VideoItem;
const LAWYER = "Pièces de l’avocat";
const SHARED_JOJO = "Jojo & Max 🤙";
const SUBS = new Set(["bibliotheque", "souvenirs", "albums", "album", "recherche", "souvenir", "personne", "lieu", "lieux", "nuage"]);
const TAB_ROUTE = { lib: "bibliotheque", mem: "souvenirs", alb: "albums", search: "recherche" } as const;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Date de prise de vue (shared/fiction-date.ts). Sans date lisible : samedi 28 novembre 2026, midi. */
export function shotDate(it: M): { d: Date; time?: string } {
  const d = toLocalDate(it.at);
  return { d: d ?? new Date(2026, 10, 28, 12, 0), time: fmtTime(it.at) || undefined };
}

const dayLabel = (d: Date) => `${cap(WEEKDAYS[d.getDay()])} ${d.getDate() === 1 ? "1er" : d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
const monthLabel = (y: number, m: number) => `${cap(MONTHS[m])} ${y}`;
const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

// ————————————————————————————————— entrées de la pellicule

interface Entry {
  key: string;
  d: Date;
  /** Élément servi par le serveur. */
  it?: M;
  /** Vignette Nuage+ (fond CSS). */
  cloud?: string;
  video?: string;
  /** Photo prise pendant la partie (Appareil photo). */
  shot?: LocalShot;
}

/** Petit générateur pseudo-aléatoire stable. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) >>> 0;
    s ^= s >>> 13;
    return (s >>> 0) / 4294967296;
  };
}

// Teintes par mois : hiver gris-bleu, printemps vert, été sable et bleu, automne roux, décembre rouge et or.
const HUES: [number, number][] = [[215, 30], [210, 40], [120, 90], [95, 140], [80, 190], [40, 200], [35, 195], [30, 200], [45, 25], [25, 15], [20, 220], [0, 45]];
const WEIGHTS = [3, 3, 3, 4, 5, 6, 9, 8, 5, 4, 4, 8];

function cloudBg(r: () => number, month: number, evening: boolean): string {
  const [h1, h2] = HUES[month];
  const a = evening ? 270 + r() * 40 : h1 + (r() - 0.5) * 30;
  const b = evening ? 220 + r() * 40 : h2 + (r() - 0.5) * 40;
  const l1 = evening ? 22 + r() * 10 : 38 + r() * 22;
  const l2 = evening ? 10 + r() * 8 : 24 + r() * 20;
  return `radial-gradient(circle at ${Math.round(r() * 100)}% ${Math.round(r() * 100)}%, hsl(${Math.round(a)} ${Math.round(18 + r() * 30)}% ${Math.round(l1 + 14)}% / .9), transparent 62%), linear-gradient(${Math.round(r() * 360)}deg, hsl(${Math.round(a)} ${Math.round(14 + r() * 24)}% ${Math.round(l1)}%), hsl(${Math.round(b)} ${Math.round(12 + r() * 20)}% ${Math.round(l2)}%))`;
}

/** Vignettes Nuage+ : le total annoncé par année, moins les photos réelles de cette année. */
function buildCloud(lib: LibraryItem | undefined, real: M[]): Entry[] {
  if (!lib) return [];
  const realP = new Map<number, number>();
  const realV = new Map<number, number>();
  for (const it of real) {
    const y = shotDate(it).d.getFullYear();
    const m = it.kind === "video" ? realV : realP;
    m.set(y, (m.get(y) ?? 0) + 1);
  }
  const out: Entry[] = [];
  for (const [ys, total] of Object.entries(lib.years)) {
    const y = Number(ys);
    const photos = Math.max(0, total - (realP.get(y) ?? 0));
    const videos = Math.max(0, (lib.videoYears[ys] ?? 0) - (realV.get(y) ?? 0));
    // 2013 : à partir de septembre (premier jPhone) ; 2026 : les derniers mois sont sur le téléphone.
    const months = Array.from({ length: 12 }, (_, i) => i).filter((m) => (y === 2013 ? m >= 8 : y === 2026 ? m <= 8 : true));
    const wsum = months.reduce((a, m) => a + WEIGHTS[m], 0);
    const n = photos + videos;
    let given = 0;
    months.forEach((m, idx) => {
      const count = idx === months.length - 1 ? n - given : Math.round((n * WEIGHTS[m]) / wsum);
      given += count;
      const r = rng(y * 100 + m + 7);
      const days = new Date(y, m + 1, 0).getDate();
      for (let i = 0; i < count; i++) {
        const day = 1 + Math.floor(r() * days);
        const hour = 9 + Math.floor(r() * 14);
        const min = Math.floor(r() * 60);
        const isVideo = r() < videos / Math.max(1, n);
        const secs = 4 + Math.floor(r() * 86);
        out.push({
          key: `c${y}${m}-${i}`,
          d: new Date(y, m, day, hour, min),
          cloud: cloudBg(r, m, hour >= 20),
          video: isVideo ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : undefined,
        });
      }
    });
  }
  return out;
}

// ————————————————————————————————— métadonnées

function metaOf(it: M, lib?: LibraryItem): ViewerMeta {
  const { d, time } = shotDate(it);
  const day = dayLabel(d);
  if (it.album === LAWYER) return { day, lines: ["Reçue de Maître Lacombe-Fontaine", "Métadonnées retirées par l’expéditeur"] };
  if (it.album === SHARED_JOJO) return { day, time, lines: ["Album partagé · ajoutée par Jojo le Boss", "jPhone 15 Pro · 4032 × 3024"] };
  const photo = it.kind === "photo" ? it : undefined;
  const lines = photo?.exif ?? (it.kind === "video" ? ["jPhone 12 · Vidéo", `1080p · 30 i/s · ${it.duration}`] : ["jPhone 12 · Appareil photo arrière"]);
  const place = it.place;
  const pl = place ? lib?.places.find((p) => p.name === place) : undefined;
  const people = (it.people ?? []).map((k) => lib?.people.find((p) => p.key === k)?.name).filter((x): x is string => !!x);
  return { day, time, lines, file: photo?.file, place, pin: pl ? { x: pl.x, y: pl.y } : undefined, people };
}

// ————————————————————————————————— appli

let lastTab: "lib" | "mem" | "alb" | "search" = "lib";

export function GalerieApp({ sub, arg }: { sub?: string; arg?: string }) {
  const { state, media, markSeen, now } = useGame();
  const loc = useLocal();
  const lib = persoItem(state, "library", "library");

  const allMedia = useMemo(
    () => Object.values(state.items).filter((i): i is M => i.kind === "photo" || i.kind === "video").sort((a, b) => shotDate(a).d.getTime() - shotDate(b).d.getTime() || a.t - b.t),
    [state.items],
  );
  const isDeleted = useCallback((it: M) => {
    const l = loc.deleted[it.id];
    if (l === -1) return false;
    return l !== undefined || (it.kind === "photo" && it.deletedDaysLeft !== undefined);
  }, [loc.deleted]);
  /** La pellicule : ni masquées, ni supprimées, ni l’album partagé de Jojo. */
  const roll = useMemo(() => allMedia.filter((it) => !(it.kind === "photo" && it.hidden) && !isDeleted(it) && it.album !== SHARED_JOJO), [allMedia, isDeleted]);
  const cloud = useMemo(() => buildCloud(lib, allMedia.filter((it) => it.album !== SHARED_JOJO)), [lib, allMedia]);
  const shots: Entry[] = useMemo(() => loc.shots.map((s) => ({ key: s.id, d: toLocalDate(s.at) ?? new Date(2026, 10, 28, 7, 30), shot: s })), [loc.shots]);
  const entries = useMemo(() => [...cloud, ...roll.map((it) => ({ key: it.id, d: shotDate(it).d, it })), ...shots].sort((a, b) => a.d.getTime() - b.d.getTime()), [cloud, roll, shots]);

  useEffect(() => markSeen("galerie"), [markSeen, allMedia.length]);
  // L’onglet suit l’URL (#/galerie/souvenirs…) ; « #/galerie » seul rouvre le dernier onglet, comme Photos.
  const routeTab = sub === "souvenirs" ? "mem" : sub === "albums" ? "alb" : sub === "recherche" ? "search" : sub === "bibliotheque" ? "lib" : undefined;
  const tab = routeTab ?? lastTab;
  useEffect(() => {
    lastTab = tab;
  }, [tab]);
  const setTab = (t: typeof lastTab) => {
    lastTab = t;
    window.location.replace(`#/galerie/${TAB_ROUTE[t]}`);
  };

  const src = useCallback((it: M) => media(it.kind === "photo" ? it.media : it.poster), [media]);
  const isFav = useCallback((id: string) => {
    const l = loc.favs[id];
    if (l !== undefined) return l;
    const it = state.items[id] as M | undefined;
    return !!it && (it.kind === "photo" || it.kind === "video") && !!it.fav;
  }, [loc.favs, state.items]);

  const ctx: Ctx = { roll, allMedia, entries, lib, src, isFav, isDeleted, shots: loc.shots, nowMin: fictionMin(state, now()) };

  // Visionneuse : #/galerie/<id>
  if (sub && !SUBS.has(sub)) return <ItemViewer id={sub} from={arg} ctx={ctx} />;
  if (sub === "nuage" && arg) return <ItemViewer id={arg} ctx={ctx} />;
  if (sub === "album" && arg) return <AlbumScreen name={arg} ctx={ctx} />;
  if (sub === "souvenir" && arg) return <MemoryShow k={arg} ctx={ctx} />;
  if (sub === "personne" && arg) return <PersonScreen k={arg} ctx={ctx} />;
  if (sub === "lieu" && arg) return <PlaceScreen name={arg} ctx={ctx} />;
  if (sub === "lieux") return <PlacesMap ctx={ctx} />;

  const tabs = [
    { id: "lib" as const, label: "Bibliothèque", icon: <TabIc d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /> },
    { id: "mem" as const, label: "Pour vous", icon: <TabIc d="M7 5h12a1 1 0 011 1v12a1 1 0 01-1 1H7a1 1 0 01-1-1V6a1 1 0 011-1zM3 8v11a2 2 0 002 2h11" stroke /> },
    { id: "alb" as const, label: "Albums", icon: <TabIc d="M5 5h11a2 2 0 012 2v11H7a2 2 0 01-2-2zM8 2h11a2 2 0 012 2v11" stroke /> },
    { id: "search" as const, label: "Rechercher", icon: <TabIc d="M10.5 4a6.5 6.5 0 110 13 6.5 6.5 0 010-13zM15.5 15.5L21 21" stroke /> },
  ];
  const bar = <TabBar tabs={tabs} value={tab} onChange={setTab} />;
  if (tab === "mem") return <ForYou ctx={ctx} tabbar={bar} />;
  if (tab === "alb") return <Albums ctx={ctx} tabbar={bar} />;
  if (tab === "search") return <SearchTab ctx={ctx} tabbar={bar} />;
  return <Library ctx={ctx} tabbar={bar} />;
}

interface Ctx {
  roll: M[];
  allMedia: M[];
  entries: Entry[];
  lib?: LibraryItem;
  src: (it: M) => string;
  isFav: (id: string) => boolean;
  isDeleted: (it: M) => boolean;
  shots: LocalShot[];
  nowMin: number;
}

function TabIc({ d, stroke }: { d: string; stroke?: boolean }) {
  return <svg viewBox="0 0 24 24" aria-hidden><path d={d} fill={stroke ? "none" : "currentColor"} stroke={stroke ? "currentColor" : "none"} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

export const SHOT_SRC = "/system/camera-cellule.webp";
export const shotStyle = (s: LocalShot) => ({ objectPosition: `${Math.round(s.x * 100)}% ${Math.round(s.y * 100)}%`, transform: `scale(${s.zoom})` });

// ————————————————————————————————— grilles

function Tile({ e, ctx, from }: { e: Entry; ctx: Ctx; from?: string }) {
  if (e.cloud) {
    return (
      <button className="ga-t ga-cloud" style={{ background: e.cloud }} onClick={() => go(`#/galerie/nuage/${e.key}`)} aria-label={`${e.video ? "Vidéo" : "Photo"} du ${dayLabel(e.d)}, dans Nuage+`}>
        {e.video && <span className="ga-dur num">{e.video}</span>}
        <CloudGlyph />
      </button>
    );
  }
  if (e.shot) {
    return (
      <button className="ga-t" onClick={() => go(`#/galerie/${e.key}`)} aria-label="Photo prise aujourd’hui">
        <Thumb src={SHOT_SRC} label="cellule" style={shotStyle(e.shot)} />
      </button>
    );
  }
  const it = e.it!;
  const fav = ctx.isFav(it.id);
  return (
    <button className="ga-t" onClick={() => go(`#/galerie/${it.id}${from ? `/${encodeURIComponent(from)}` : ""}`)} aria-label={`${it.title}${it.kind === "video" ? `, vidéo ${it.duration}` : ""}`}>
      <Thumb src={ctx.src(it)} label={it.id} />
      {it.kind === "video" && <span className="ga-dur num">{it.duration}</span>}
      {fav && <span className="ga-fav" aria-hidden>♥</span>}
    </button>
  );
}

function CloudGlyph() {
  return (
    <svg className="ga-cg" viewBox="0 0 24 16" width="14" height="10" aria-hidden>
      <path d="M6.5 15a5 5 0 01-.6-9.96A6.5 6.5 0 0118.4 6.2 4.4 4.4 0 0118 15z" fill="rgba(255,255,255,.82)" />
    </svg>
  );
}

function Grid({ list, ctx, from }: { list: Entry[]; ctx: Ctx; from?: string }) {
  return <div className="ga-grid">{list.map((e) => <Tile key={e.key} e={e} ctx={ctx} from={from} />)}</div>;
}

/** Bloc d’un mois, dessiné seulement quand il approche de l’écran. */
function MonthBlock({ k, list, ctx, root }: { k: string; list: Entry[]; ctx: Ctx; root: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    const io = new IntersectionObserver((es) => {
      if (es.some((x) => x.isIntersecting)) {
        setShown(true);
        io.disconnect();
      }
    }, { root: root.current, rootMargin: "900px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [shown, root]);
  const rows = Math.ceil(list.length / 3);
  return (
    <section ref={ref} data-month={k} className="ga-month" style={shown ? undefined : { aspectRatio: `3 / ${rows}` }}>
      {shown && <Grid list={list} ctx={ctx} />}
    </section>
  );
}

// ————————————————————————————————— Bibliothèque

let libMode: "y" | "m" | "all" = "all";

function Library({ ctx, tabbar }: { ctx: Ctx; tabbar: ReactNode }) {
  const [mode, setModeState] = useState(libMode);
  const setMode = (m: typeof libMode) => {
    libMode = m;
    setModeState(m);
  };
  const scroller = useRef<HTMLDivElement>(null);
  const target = useRef<string | null>(null);
  const [label, setLabel] = useState("");

  const months = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of ctx.entries) {
      const k = monthKey(e.d);
      const arr = m.get(k);
      if (arr) arr.push(e);
      else m.set(k, [e]);
    }
    return [...m.entries()];
  }, [ctx.entries]);
  const years = useMemo(() => {
    const m = new Map<number, Entry[]>();
    for (const e of ctx.entries) {
      const y = e.d.getFullYear();
      const arr = m.get(y);
      if (arr) arr.push(e);
      else m.set(y, [e]);
    }
    return [...m.entries()];
  }, [ctx.entries]);

  // Comme Photos : la vue s’ouvre en bas, sur le plus récent (ou sur le mois demandé).
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const t = target.current;
    target.current = null;
    if (t) {
      const sec = el.querySelector<HTMLElement>(`[data-month="${t}"], [data-year="${t}"]`);
      if (sec) {
        el.scrollTop = sec.offsetTop - 96;
        return;
      }
    }
    el.scrollTop = el.scrollHeight;
  }, [mode]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el || mode !== "all") return;
    const y = el.scrollTop + 110;
    let cur = "";
    for (const sec of el.querySelectorAll<HTMLElement>("[data-month]")) {
      if (sec.offsetTop <= y) cur = sec.dataset.month!;
      else break;
    }
    if (cur && cur !== label) setLabel(cur);
  };
  useEffect(onScroll);

  const total = ctx.lib ? Object.values(ctx.lib.years).reduce((a, b) => a + b, 0) : ctx.roll.filter((x) => x.kind === "photo").length;
  const totalV = ctx.lib ? Object.values(ctx.lib.videoYears).reduce((a, b) => a + b, 0) : ctx.roll.length - total;
  const cover = (list: Entry[]) => list.find((e) => e.it && ctx.isFav(e.it.id)) ?? [...list].reverse().find((e) => e.it) ?? list[list.length - 1];
  const placeOf = (list: Entry[]) => {
    const c = new Map<string, number>();
    for (const e of list) if (e.it?.place) c.set(e.it.place, (c.get(e.it.place) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const head = mode === "all" && label ? monthLabel(Number(label.slice(0, 4)), Number(label.slice(5)) - 1) : mode === "m" ? "Mois" : mode === "y" ? "Années" : "Bibliothèque";

  return (
    <div className="screen ga">
      <StatusBar />
      <header className="ga-head">
        <h1>{head}</h1>
      </header>
      <div className="scroll ga-scroll" ref={scroller} onScroll={onScroll}>
        {ctx.entries.length === 0 && <p className="empty">Aucune photo</p>}
        {mode === "all" && months.map(([k, list]) => <MonthBlock key={k} k={k} list={list} ctx={ctx} root={scroller} />)}
        {mode === "all" && ctx.entries.length > 0 && (
          <footer className="ga-foot">
            <b>{plural(total, "photo")}, {plural(totalV, "vidéo")}</b>
            {ctx.lib?.sync.map((l) => <small key={l}>{l}</small>)}
          </footer>
        )}
        {mode === "m" && (
          <div className="ga-cards">
            {months.map(([k, list]) => {
              const c = cover(list);
              const y = Number(k.slice(0, 4));
              const m = Number(k.slice(5)) - 1;
              const place = placeOf(list);
              return (
                <button key={k} data-month={k} className="ga-card" onClick={() => { target.current = k; setMode("all"); }}>
                  <CoverOf e={c} ctx={ctx} />
                  <span className="ga-card-t"><b>{monthLabel(y, m)}</b>{place && <small>{place}</small>}</span>
                  <span className="ga-card-n num">{fmtInt(list.length)}</span>
                </button>
              );
            })}
          </div>
        )}
        {mode === "y" && (
          <div className="ga-cards years">
            {years.map(([y, list]) => (
              <button key={y} data-year={y} className="ga-card year" onClick={() => { target.current = monthKey(list[0].d); setMode("m"); }}>
                <CoverOf e={cover(list)} ctx={ctx} />
                <span className="ga-card-t"><b className="num">{y}</b></span>
                <span className="ga-card-n num">{fmtInt(list.length)}</span>
              </button>
            ))}
          </div>
        )}
        <div style={{ height: 150 }} />
      </div>
      <div className="ga-seg">
        <Segmented label="Affichage de la bibliothèque" value={mode} onChange={setMode} items={[{ id: "y", label: "Années" }, { id: "m", label: "Mois" }, { id: "all", label: "Tous" }]} />
      </div>
      {tabbar}
    </div>
  );
}

function CoverOf({ e, ctx }: { e: Entry | undefined; ctx: Ctx }) {
  if (!e) return <span className="ga-cover" />;
  if (e.cloud) return <span className="ga-cover" style={{ background: e.cloud }} />;
  if (e.shot) return <Thumb src={SHOT_SRC} className="ga-cover" style={shotStyle(e.shot)} label="cellule" />;
  return <Thumb src={ctx.src(e.it!)} className="ga-cover" label={e.it!.id} />;
}

// ————————————————————————————————— Pour vous

function memItems(m: Memory, ctx: Ctx): M[] {
  return m.ids.map((id) => ctx.roll.find((x) => x.id === id)).filter((x): x is M => !!x);
}

function ForYou({ ctx, tabbar }: { ctx: Ctx; tabbar: ReactNode }) {
  const mems = (ctx.lib?.memories ?? []).map((m) => ({ m, items: memItems(m, ctx) })).filter((x) => x.items.length > 0);
  const featured = ctx.roll.filter((it) => ctx.isFav(it.id) && it.kind === "photo").slice(-6).reverse();
  return (
    <IosPage title="Pour vous" tabbar={tabbar} bg="#000">
      <h2 className="ga-sec">Souvenirs</h2>
      {mems.length === 0 && <p className="empty">Aucun souvenir</p>}
      <div className="ga-mems" role="list">
        {mems.map(({ m, items }) => {
          const c = items.find((x) => x.id === m.cover) ?? items[0];
          return (
            <button key={m.key} role="listitem" className="ga-mem" onClick={() => go(`#/galerie/souvenir/${m.key}`)}>
              <Thumb src={ctx.src(c)} label={c.id} />
              <span className="ga-mem-t"><small>{m.sub.toUpperCase()}</small><b>{m.title}</b></span>
            </button>
          );
        })}
      </div>
      {featured.length > 0 && (
        <>
          <h2 className="ga-sec">Photos à la une</h2>
          <div className="ga-feat">
            {featured.map((it) => (
              <button key={it.id} onClick={() => go(`#/galerie/${it.id}/Favoris`)} aria-label={it.title}>
                <Thumb src={ctx.src(it)} label={it.id} />
              </button>
            ))}
          </div>
        </>
      )}
      {ctx.lib && ctx.lib.shared.length > 0 && (
        <>
          <h2 className="ga-sec">Activité des albums partagés</h2>
          <div className="group">
            {ctx.lib.shared.map((s) => {
              const n = albumItems(s.name, ctx).length;
              return (
                <button key={s.name} className="cell chev" onClick={() => go(`#/galerie/album/${encodeURIComponent(s.name)}`)}>
                  <span className="grow"><span className="t">{s.name}</span><span className="s">{n ? `${s.owner} · ${plural(n, "élément")}` : `${s.owner} · aucun élément`}</span></span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </IosPage>
  );
}

function MemoryShow({ k, ctx }: { k: string; ctx: Ctx }) {
  const m = ctx.lib?.memories.find((x) => x.key === k);
  const items = m ? memItems(m, ctx) : [];
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [sound, setSoundState] = useState(false);
  const soundRef = useRef(false);
  const setSound = (v: boolean) => {
    soundRef.current = v;
    setSoundState(v);
  };
  const musicBefore = useRef<ReturnType<typeof currentMusic>>(null);
  useEffect(() => {
    if (!items.length || paused) return;
    const t = setTimeout(() => {
      setPrev(i);
      setI((n) => (n + 1) % items.length);
    }, i === 0 ? 4200 : 3400);
    return () => clearTimeout(t);
  }, [i, items.length, paused]);
  useEffect(() => () => {
    // On rend la main à l’ambiance d’avant en quittant le souvenir.
    if (!soundRef.current) return;
    stopMusic(0.6);
    const b = musicBefore.current;
    if (b === "cell" || b === "court") playMusic(b, { fade: 1.5 });
  }, []);
  if (!m || !items.length) return <div className="screen"><StatusBar /><p className="empty">Souvenir introuvable</p></div>;
  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!m.music) return;
    if (sound) {
      stopMusic(0.6);
      const b = musicBefore.current;
      if (b === "cell" || b === "court") playMusic(b, { fade: 1.5 });
      setSound(false);
    } else {
      musicBefore.current = currentMusic();
      playMusic(m.music, { loop: true, fade: 0.8 });
      setSound(true);
    }
  };
  const it = items[i];
  const kb = !reducedMotion();
  return (
    <div className="screen ga-show" onClick={() => setPaused((p) => !p)}>
      {prev !== null && prev !== i && <div key={`p${prev}-${i}`} className="ga-layer out"><Thumb src={ctx.src(items[prev])} label={items[prev].id} className={kb ? "ga-kb" : ""} /></div>}
      <div key={`c${i}`} className={`ga-layer in${paused ? " paused" : ""}`}><Thumb src={ctx.src(it)} alt={it.title} label={it.id} className={kb ? `ga-kb k${i % 3}` : ""} /></div>
      <div className="ga-show-top" onClick={(e) => e.stopPropagation()}>
        <div className="ga-bars" aria-hidden>{items.map((_, n) => <i key={`${n}-${n === i ? i : ""}`} className={n < i ? "done" : n === i ? (paused ? "on paused" : "on") : ""} style={n === i ? ({ ["--d" as string]: `${i === 0 ? 4.2 : 3.4}s` } as React.CSSProperties) : undefined} />)}</div>
        <div className="ga-show-btns">
          {m.music && <button className="ga-round" aria-label={sound ? "Couper le son" : "Activer le son"} aria-pressed={sound} onClick={toggleSound}>{sound ? "🔊" : "🔈"}</button>}
          <button className="ga-round" aria-label="Fermer le souvenir" onClick={(e) => { e.stopPropagation(); back("#/galerie/souvenirs"); }}>✕</button>
        </div>
      </div>
      {i === 0 && <div className="ga-show-title"><small>{m.sub.toUpperCase()}</small><b>{m.title}</b></div>}
      {paused && <div className="ga-paused" aria-live="polite"><span>Pause</span></div>}
    </div>
  );
}

// ————————————————————————————————— Albums

function albumItems(name: string, ctx: Ctx): M[] {
  const lib = ctx.lib;
  const shared = lib?.shared.find((s) => s.name === name);
  const own = lib?.albums.find((a) => a.name === name);
  const ids = new Set([...(shared?.ids ?? []), ...(own?.ids ?? [])]);
  const pool = name === SHARED_JOJO || shared ? ctx.allMedia.filter((x) => !ctx.isDeleted(x)) : ctx.roll;
  return pool.filter((it) => ids.has(it.id) || it.album === name);
}

const TYPES: { name: string; icon: string; test: (it: M) => boolean }[] = [
  { name: "Vidéos", icon: "▶︎", test: (it) => it.kind === "video" },
  { name: "Selfies", icon: "◎", test: (it) => it.kind === "photo" && it.cam === "front" },
  { name: "Live Photos", icon: "◉", test: (it) => it.kind === "photo" && !!it.exif?.[0]?.includes("Live") },
  { name: "Captures d’écran", icon: "▣", test: (it) => it.kind === "photo" && it.cam === "screenshot" },
  { name: "Enregistrées", icon: "↓", test: (it) => it.kind === "photo" && it.cam === "saved" },
];

function Albums({ ctx, tabbar }: { ctx: Ctx; tabbar: ReactNode }) {
  const lib = ctx.lib;
  const favs = ctx.roll.filter((it) => ctx.isFav(it.id));
  const lawyer = ctx.roll.filter((it) => it.album === LAWYER);
  const mine: [string, M[]][] = [
    ["Récentes", [...ctx.roll].reverse()],
    ["Favoris", [...favs].reverse()],
    ...(lib?.albums ?? []).map((a) => [a.name, albumItems(a.name, ctx)] as [string, M[]]),
    ...(lawyer.length ? [[LAWYER, lawyer] as [string, M[]]] : []),
  ];
  const total = ctx.lib ? Object.values(ctx.lib.years).reduce((a, b) => a + b, 0) : ctx.roll.length;
  const tile = (name: string, items: M[], count = items.length, to = name) => (
    <button
      key={name}
      className="ga-alb"
      onClick={() => {
        if (to === "Récentes") {
          libMode = "all";
          lastTab = "lib";
          window.location.replace("#/galerie/bibliotheque");
        } else go(`#/galerie/album/${encodeURIComponent(to)}`);
      }}
    >
      <span className="cv">{items[0] ? <Thumb src={ctx.src(items[0])} label={items[0].id} /> : <span className="ga-empty-cv" aria-hidden>{name === "Favoris" ? "♡" : "▢"}</span>}</span>
      <b>{name}</b>
      <small className="num">{fmtInt(count)}</small>
    </button>
  );
  const hiddenCount = ctx.allMedia.filter((it) => it.kind === "photo" && it.hidden).length;
  const deletedCount = ctx.allMedia.filter((it) => ctx.isDeleted(it)).length;
  return (
    <IosPage title="Albums" tabbar={tabbar} bg="#000">
      <h2 className="ga-sec">Mes albums</h2>
      <div className="ga-albs">{mine.map(([n, l]) => tile(n, l, n === "Récentes" ? total : l.length))}</div>
      {lib && (
        <>
          <h2 className="ga-sec">Albums partagés</h2>
          <div className="ga-albs">{lib.shared.map((s) => tile(s.name, albumItems(s.name, ctx)))}</div>
          <h2 className="ga-sec">Personnes et animaux</h2>
          <div className="ga-people">
            {lib.people.map((p) => {
              const c = ctx.roll.find((x) => x.id === p.cover);
              return (
                <button key={p.key} onClick={() => go(`#/galerie/personne/${p.key}`)}>
                  <span className="ga-face">{c ? <Thumb src={ctx.src(c)} label={p.key} style={{ objectPosition: p.pos }} /> : <span style={{ background: tint(p.key) }} />}</span>
                  <small>{p.name}</small>
                </button>
              );
            })}
          </div>
          <h2 className="ga-sec">Lieux</h2>
          <button className="ga-mapcard" onClick={() => go("#/galerie/lieux")} aria-label="Voir les lieux sur la carte">
            <PlacesSvg ctx={ctx} small />
            <span>{plural(lib.places.filter((p) => placeItems(p.name, ctx).length).length, "lieu")}</span>
          </button>
        </>
      )}
      <h2 className="ga-sec">Types de médias</h2>
      <div className="group">
        {TYPES.map((t) => {
          const n = ctx.roll.filter(t.test).length + (t.name === "Vidéos" && ctx.lib ? ctx.entries.filter((e) => e.video).length : 0);
          return (
            <button key={t.name} className="cell chev" onClick={() => go(`#/galerie/album/${encodeURIComponent(t.name)}`)}>
              <span className="ga-ti" aria-hidden>{t.icon}</span><span className="grow t">{t.name}</span><span className="muted num">{fmtInt(n)}</span>
            </button>
          );
        })}
      </div>
      <h2 className="ga-sec">Autres</h2>
      <div className="group">
        <button className="cell chev" onClick={() => go("#/galerie/album/Masquées")}><span className="ga-ti" aria-hidden>◌</span><span className="grow t">Masquées</span><span className="muted">{hiddenCount ? "🔒" : "0"}</span></button>
        <button className="cell chev" onClick={() => go("#/galerie/album/Supprimées récemment")}><span className="ga-ti" aria-hidden>⌫</span><span className="grow t">Supprimées récemment</span><span className="muted">{deletedCount ? "🔒" : "0"}</span></button>
      </div>
    </IosPage>
  );
}

const unlockedAlbums = new Set<string>();

function AlbumScreen({ name, ctx }: { name: string; ctx: Ctx }) {
  const { state } = useGame();
  const locked = name === "Masquées" || name === "Supprimées récemment";
  const [open, setOpen] = useState(!locked || unlockedAlbums.has(name));
  let list: Entry[];
  let empty = "Aucun élément";
  let note: string | null = null;
  const asEntries = (l: M[]) => l.map((it) => ({ key: it.id, d: shotDate(it).d, it }));
  const shared = ctx.lib?.shared.find((s) => s.name === name);
  if (name === "Récentes") list = ctx.entries;
  else if (name === "Favoris") {
    list = asEntries(ctx.roll.filter((it) => ctx.isFav(it.id)));
    empty = "Aucun favori";
    note = "Touchez ♡ sur une photo ou une vidéo pour l’ajouter à vos favoris.";
  } else if (name === "Masquées") list = asEntries(ctx.allMedia.filter((it) => it.kind === "photo" && it.hidden));
  else if (name === "Supprimées récemment") {
    list = asEntries(ctx.allMedia.filter((it) => ctx.isDeleted(it)));
    note = "Les photos et vidéos affichent le nombre de jours restants avant leur suppression définitive.";
  } else if (name === "Vidéos") list = [...asEntries(ctx.roll.filter((it) => it.kind === "video")), ...ctx.entries.filter((e) => e.video)].sort((a, b) => a.d.getTime() - b.d.getTime());
  else {
    const t = TYPES.find((x) => x.name === name);
    list = asEntries(t ? ctx.roll.filter(t.test) : albumItems(name, ctx));
    if (shared && !list.length) note = name === SHARED_JOJO ? "Les photos et vidéos de Jojo le Boss apparaîtront ici une fois synchronisées." : null;
  }
  const unlock = async () => {
    if (await askCode(state)) {
      unlockedAlbums.add(name);
      setOpen(true);
    }
  };
  return (
    <IosPage title={name} backTo="#/galerie/albums" backLabel="Albums" bg="#000">
      {shared && <p className="ga-shared">{shared.note}</p>}
      {!open ? (
        <div className="ga-lock">
          <Sym name="lock" size={40} />
          <b>Cet album est verrouillé</b>
          <p>Utilisez le code du jPhone pour afficher l’album.</p>
          <button className="ga-lockbtn" onClick={unlock}>Afficher l’album</button>
        </div>
      ) : (
        <>
          {note && <p className="ga-note">{note}</p>}
          {list.length === 0 ? <p className="empty">{empty}</p> : name === "Supprimées récemment" ? <DeletedGrid list={list} ctx={ctx} /> : <Grid list={list} ctx={ctx} from={name} />}
          {list.length > 0 && <p className="ga-count">{plural(list.filter((e) => !(e.it?.kind === "video" || e.video)).length, "photo")}{list.some((e) => e.it?.kind === "video" || e.video) ? `, ${plural(list.filter((e) => e.it?.kind === "video" || e.video).length, "vidéo")}` : ""}</p>}
        </>
      )}
    </IosPage>
  );
}

function DeletedGrid({ list, ctx }: { list: Entry[]; ctx: Ctx }) {
  const loc = useLocal();
  return (
    <div className="ga-grid">
      {list.map((e) => {
        const it = e.it!;
        const t = loc.deleted[it.id];
        const left = t !== undefined && t > 0 ? 30 : it.kind === "photo" ? it.deletedDaysLeft ?? 30 : 30;
        return (
          <button key={e.key} className="ga-t" onClick={() => go(`#/galerie/${it.id}/${encodeURIComponent("Supprimées récemment")}`)} aria-label={`${it.title}, ${left} jours restants`}>
            <Thumb src={ctx.src(it)} label={it.id} />
            <span className="ga-days num">{left} jours</span>
          </button>
        );
      })}
    </div>
  );
}

function PersonScreen({ k, ctx }: { k: string; ctx: Ctx }) {
  const p = ctx.lib?.people.find((x) => x.key === k);
  const list = (p?.ids ?? []).map((id) => ctx.roll.find((x) => x.id === id)).filter((x): x is M => !!x).sort((a, b) => shotDate(a).d.getTime() - shotDate(b).d.getTime());
  const c = ctx.roll.find((x) => x.id === p?.cover);
  return (
    <IosPage title={p?.name ?? "Personne"} backTo="#/galerie/albums" backLabel="Albums" bg="#000">
      {c && <div className="ga-person-h"><span className="ga-face big"><Thumb src={ctx.src(c)} label={k} style={{ objectPosition: p?.pos }} /></span></div>}
      {list.length === 0 ? <p className="empty">Aucun élément</p> : <Grid list={list.map((it) => ({ key: it.id, d: shotDate(it).d, it }))} ctx={ctx} from={`p:${k}`} />}
      {list.length > 0 && <p className="ga-count">{plural(list.length, "élément")}</p>}
    </IosPage>
  );
}

function placeItems(name: string, ctx: Ctx): M[] {
  const p = ctx.lib?.places.find((x) => x.name === name);
  const ids = new Set(p?.ids ?? []);
  return ctx.roll.filter((it) => ids.has(it.id) || it.place === name);
}

function PlaceScreen({ name, ctx }: { name: string; ctx: Ctx }) {
  const list = placeItems(name, ctx);
  const p = ctx.lib?.places.find((x) => x.name === name);
  return (
    <IosPage title={name} backTo="#/galerie/lieux" backLabel="Lieux" bg="#000">
      {p?.sub && <p className="ga-shared">{p.sub}</p>}
      {list.length === 0 ? <p className="empty">Aucun élément</p> : <Grid list={list.map((it) => ({ key: it.id, d: shotDate(it).d, it }))} ctx={ctx} from={`l:${name}`} />}
      {list.length > 0 && <p className="ga-count">{plural(list.length, "élément")}</p>}
    </IosPage>
  );
}

function PlacesSvg({ ctx, small }: { ctx: Ctx; small?: boolean }) {
  // Regroupe les lieux trop proches (la métropole lilloise) sous une seule épingle.
  const pins: { x: number; y: number; n: number; name: string; cover?: M }[] = [];
  for (const p of ctx.lib?.places ?? []) {
    const items = placeItems(p.name, ctx);
    if (!items.length) continue;
    const near = pins.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < 6);
    if (near) {
      near.n += items.length;
      if (items.length > near.n - items.length) near.name = p.name;
    } else pins.push({ x: p.x, y: p.y, n: items.length, name: p.name, cover: items[items.length - 1] });
  }
  return (
    <svg className={`ga-map${small ? " small" : ""}`} viewBox="-6 -4 112 106" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Carte des lieux">
      <rect x="-20" y="-20" width="160" height="160" fill="#16283a" />
      <path d={FRANCE} fill="#2b3a2c" stroke="#4f6150" strokeWidth=".5" />
      {pins.map((p) => (
        <g key={p.name} transform={`translate(${p.x} ${p.y})`}>
          <circle r={small ? 3.4 : 4.2} fill="#fff" />
          <circle r={small ? 2.6 : 3.4} fill="#ff9f0a" />
          {!small && <text y="1.3" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#fff">{p.n}</text>}
        </g>
      ))}
    </svg>
  );
}

function PlacesMap({ ctx }: { ctx: Ctx }) {
  const places = (ctx.lib?.places ?? []).map((p) => ({ p, items: placeItems(p.name, ctx) })).filter((x) => x.items.length).sort((a, b) => b.items.length - a.items.length);
  return (
    <IosPage title="Lieux" backTo="#/galerie/albums" backLabel="Albums" bg="#000">
      <div className="ga-mapwrap"><PlacesSvg ctx={ctx} /></div>
      <div className="group" style={{ marginTop: 16 }}>
        {places.map(({ p, items }) => (
          <button key={p.name} className="cell chev" onClick={() => go(`#/galerie/lieu/${encodeURIComponent(p.name)}`)}>
            <span className="ga-pthumb"><Thumb src={ctx.src(items[items.length - 1])} label={p.name} /></span>
            <span className="grow"><span className="t">{p.name}</span><span className="s">{p.sub}</span></span>
            <span className="muted num">{items.length}</span>
          </button>
        ))}
      </div>
    </IosPage>
  );
}

// ————————————————————————————————— Rechercher

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function SearchTab({ ctx, tabbar }: { ctx: Ctx; tabbar: ReactNode }) {
  const [q, setQ] = useState("");
  const n = norm(q.trim());
  const index = useMemo(() => ctx.roll.map((it) => {
    const d = shotDate(it).d;
    const people = (it.people ?? []).map((k) => ctx.lib?.people.find((p) => p.key === k)?.name ?? "").join(" ");
    return { it, text: norm(`${it.title} ${it.place ?? ""} ${people} ${(it.tags ?? []).join(" ")} ${MONTHS[d.getMonth()]} ${d.getFullYear()} ${it.album === "Récentes" ? "" : it.album ?? ""}`) };
  }), [ctx.roll, ctx.lib]);
  const found = n ? index.filter((x) => n.split(/\s+/).every((w) => x.text.includes(w))).map((x) => x.it) : [];
  const chips = ["Biscotte", "Noël", "Plage", "Gâteau", "Disco", "Mamie Josette", "Pluie", "Captures"];
  return (
    <IosPage title="Rechercher" tabbar={tabbar} bg="#000" below={<SearchField value={q} onChange={setQ} placeholder="Photos, personnes, lieux…" />}>
      {!n && (
        <>
          <div className="ga-chips">{chips.map((c) => <button key={c} onClick={() => setQ(c === "Captures" ? "capture" : c)}>{c}</button>)}</div>
          {ctx.lib && (
            <>
              <h2 className="ga-sec">Personnes et animaux</h2>
              <div className="ga-people">
                {ctx.lib.people.map((p) => {
                  const c = ctx.roll.find((x) => x.id === p.cover);
                  return (
                    <button key={p.key} onClick={() => go(`#/galerie/personne/${p.key}`)}>
                      <span className="ga-face">{c ? <Thumb src={ctx.src(c)} label={p.key} style={{ objectPosition: p.pos }} /> : <span style={{ background: tint(p.key) }} />}</span>
                      <small>{p.name}</small>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
      {n && found.length === 0 && <p className="empty">Aucun résultat pour « {q} »</p>}
      {found.length > 0 && <p className="ga-note">{plural(found.length, "résultat")}</p>}
      {found.length > 0 && <Grid list={found.map((it) => ({ key: it.id, d: shotDate(it).d, it }))} ctx={ctx} />}
    </IosPage>
  );
}

// ————————————————————————————————— Visionneuse

function slideOf(it: M, ctx: Ctx): Slide {
  return { id: it.id, src: ctx.src(it), alt: it.title, video: it.kind === "video" ? it : undefined, meta: metaOf(it, ctx.lib) };
}

function ItemViewer({ id, from, ctx }: { id: string; from?: string; ctx: Ctx }) {
  // Le fil parcouru : l’album d’où l’on vient, sinon la pellicule.
  const list: Slide[] = useMemo(() => {
    if (id.startsWith("c") && /^c\d{5,6}-\d+$/.test(id)) return [];
    let pool: M[];
    if (from === "Favoris") pool = ctx.roll.filter((it) => ctx.isFav(it.id));
    else if (from === "Supprimées récemment") pool = ctx.allMedia.filter((it) => ctx.isDeleted(it));
    else if (from === "Masquées") pool = ctx.allMedia.filter((it) => it.kind === "photo" && it.hidden);
    else if (from?.startsWith("p:")) {
      const p = ctx.lib?.people.find((x) => x.key === from.slice(2));
      pool = ctx.roll.filter((it) => p?.ids.includes(it.id));
    } else if (from?.startsWith("l:")) pool = placeItems(from.slice(2), ctx);
    else if (from && from !== "Récentes") {
      const t = TYPES.find((x) => x.name === from);
      pool = t ? ctx.roll.filter(t.test) : albumItems(from, ctx);
    } else pool = ctx.roll;
    const slides = pool.map((it) => slideOf(it, ctx));
    if (!from || from === "Récentes") {
      for (const s of ctx.shots) slides.push({ id: s.id, src: SHOT_SRC, alt: "Photo", imgStyle: shotStyle(s), meta: { day: dayLabel(toLocalDate(s.at) ?? new Date(2026, 10, 28)), time: fmtTime(s.at), lines: ["jPhone 12 · Appareil photo arrière", "Grand-angle 26 mm ƒ1,6 · 12 Mpx · 3024 × 4032", "ISO 1 600 · 1/30 s · 0 ev"], place: "Commissariat central de Valmont" } });
    }
    // Un élément ouvert par lien (pièce d’enveloppe, album partagé) qui n’est pas dans le fil.
    if (!slides.some((s) => s.id === id)) {
      const it = ctx.allMedia.find((x) => x.id === id);
      if (it) return [slideOf(it, ctx)];
    }
    return slides;
  }, [id, from, ctx]);
  const cloudEntry = useMemo(() => (/^c\d+-\d+$/.test(id) ? ctx.entries.find((e) => e.key === id) : undefined), [id, ctx.entries]);
  const close = () => back(from === "Favoris" || (from && !from.includes(":") && from !== "Récentes") ? `#/galerie/album/${encodeURIComponent(from)}` : from?.startsWith("p:") ? `#/galerie/personne/${from.slice(2)}` : from?.startsWith("l:") ? `#/galerie/lieu/${encodeURIComponent(from.slice(2))}` : "#/galerie");
  const onIndex = (i: number) => window.location.replace(`#/galerie/${list[i].id}${from ? `/${encodeURIComponent(from)}` : ""}`);

  if (cloudEntry) {
    const d = cloudEntry.d;
    return (
      <GalerieViewer
        slides={[{ id: cloudEntry.key, src: "", alt: "Élément Nuage+", cloud: cloudEntry.cloud, meta: { day: dayLabel(d), time: `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`, lines: ["Nuage+", "Original non téléchargé"] } }]}
        index={0}
        onIndex={() => {}}
        onClose={() => back("#/galerie")}
        onShare={() => {}}
        onDelete={() => void sysAlert({ title: "Impossible de supprimer", message: "Cet élément est stocké dans Nuage+. Réessayez une fois connecté au Wi-Fi." })}
      />
    );
  }
  const idx = list.findIndex((x) => x.id === id);
  if (idx < 0) {
    return (
      <div className="screen">
        <StatusBar />
        <p className="empty">Cet élément n’est pas dans la Galerie.</p>
      </div>
    );
  }
  const item = (x: string) => ctx.allMedia.find((m) => m.id === x);
  const toggleFav = (x: string) => updateLocal((s) => ({ ...s, favs: { ...s.favs, [x]: !ctx.isFav(x) } }));
  const share = async (x: string) => {
    const r = await actionSheet({
      title: item(x)?.title ?? "Photo",
      actions: [
        { id: "camille", label: "Envoyer à ❤️ Camille" },
        { id: "jojo", label: "Envoyer à Jojo le Boss" },
        { id: "maman", label: "Envoyer à Maman 🙏" },
        { id: "copy", label: "Copier" },
        { id: "files", label: "Enregistrer dans Fichiers" },
      ],
    });
    if (r === "copy") hud({ icon: "check", text: "Copiée" });
    else if (r === "files") void sysAlert({ title: "Stockage du jPhone saturé", message: "Libérez de l’espace dans Réglages › Général › Stockage du jPhone." });
    else if (r) void sysAlert({ title: "Impossible d’envoyer la photo", message: "Le réseau cellulaire est trop faible pour envoyer des photos. Réessayez plus tard." });
  };
  const del = async (x: string) => {
    const it = item(x);
    if (!it) return;
    if (it.album === LAWYER || it.album === SHARED_JOJO) {
      void sysAlert({ title: "Impossible de supprimer", message: "Seul le propriétaire de l’album partagé peut supprimer cet élément." });
      return;
    }
    if (x.startsWith("shot-")) {
      const r = await actionSheet({ actions: [{ id: "del", label: "Supprimer la photo", style: "destructive" }] });
      if (r === "del") {
        updateLocal((s) => ({ ...s, shots: s.shots.filter((y) => y.id !== x) }));
        close();
      }
      return;
    }
    const r = await actionSheet({
      message: `${it.kind === "video" ? "Cette vidéo" : "Cette photo"} sera supprimée de Nuage+ et de tous vos appareils. Elle restera dans « Supprimées récemment » pendant 30 jours.`,
      actions: [{ id: "del", label: it.kind === "video" ? "Supprimer la vidéo" : "Supprimer la photo", style: "destructive" }],
    });
    if (r !== "del") return;
    updateLocal((s) => ({ ...s, deleted: { ...s.deleted, [x]: Date.now() } }));
    if (list.length > 1) onIndex(idx < list.length - 1 ? idx + 1 : idx - 1);
    else close();
  };
  const deletedBar = (x: string) => (
    <>
      <button className="gv-txt bad" onClick={() => void sysAlert({ title: "Suppression impossible pour le moment", message: "La synchronisation avec Nuage+ est en pause. Réessayez une fois connecté au Wi-Fi." })}>Supprimer</button>
      <button className="gv-txt" onClick={() => { updateLocal((s) => ({ ...s, deleted: { ...s.deleted, [x]: -1 } })); hud({ icon: "check", text: "Récupérée" }); close(); }}>Récupérer</button>
    </>
  );
  return (
    <GalerieViewer
      slides={list}
      index={idx}
      onIndex={onIndex}
      onClose={close}
      fav={ctx.isFav}
      onFav={toggleFav}
      onShare={(x) => void share(x)}
      onDelete={(x) => void del(x)}
      bar={from === "Supprimées récemment" ? deletedBar : undefined}
    />
  );
}

/** Pour l’Appareil photo : ajoute une photo prise pendant la partie à la pellicule. */
export function addShot(at: string) {
  const id = `shot-${Date.now().toString(36)}`;
  const r = Math.random;
  updateLocal((s) => ({ ...s, shots: [...s.shots, { id, at, x: 0.3 + r() * 0.4, y: 0.3 + r() * 0.4, zoom: 1 + r() * 0.15 }] }));
  return id;
}

