"use client";

// Galerie (parodie de Photos) : Bibliothèque (années, mois, tous les jours), Souvenirs,
// Albums, Recherche ; visionneuse plein écran avec panneau d’informations.
// Les métadonnées affichées sont neutres : rien qui devance l’enquête.
import "./sysapps.css";
import { useEffect, useMemo, useState } from "react";
import type { PhotoItem, VideoItem } from "@/shared/types";
import { useGame } from "../game";
import { back, go } from "../router";
import { StatusBar } from "../ui/common";
import { IosPage, SearchField, Segmented, TabBar } from "../ui/ios";
import { PhotoViewer, type MediaMeta } from "../ui/viewer";

type M = PhotoItem | VideoItem;
const SUBS = new Set(["souvenirs", "albums", "album", "recherche", "souvenir"]);
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const WEEK: Record<string, number> = { "lun.": 23, "mar.": 24, "mer.": 25, "jeu.": 26, "ven.": 27 };

/** Date de prise de vue déduite du libellé « at » (le jeu se passe le samedi 28 novembre 2026). */
export function shotDate(it: M): { d: Date; time?: string } {
  const at = (it.at ?? "").trim();
  const low = at.toLowerCase();
  const time = /(\d{1,2}:\d{2})/.exec(at)?.[1];
  const day = (n: number, y = 2026, mo = 10) => new Date(y, mo, n, ...(time ? (time.split(":").map(Number) as [number, number]) : [12, 0]));
  if (low.startsWith("hier")) return { d: day(27), time };
  if (low.startsWith("avant-hier")) return { d: day(26), time };
  if (low.startsWith("l’an dernier") || low.startsWith("l'an dernier")) return { d: day(29, 2025), time };
  const ans = /il y a (\d+) ans/.exec(low);
  if (ans) return { d: new Date(2026 - Number(ans[1]), 5, 13, 15, 0), time };
  for (const [k, n] of Object.entries(WEEK)) if (low.startsWith(k)) return { d: day(n), time };
  return { d: day(28), time };
}

const dayLabel = (d: Date, year = true) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${year ? ` ${d.getFullYear()}` : ""}`;

function metaOf(it: M): MediaMeta {
  const { d, time } = shotDate(it);
  const fromLawyer = it.album === "Pièces de l’avocat";
  const shared = it.album === "Jojo & Max 🤙";
  const lines: string[] = [];
  let place: string | undefined;
  if (fromLawyer) {
    lines.push("Reçue de Maître Lacombe-Fontaine");
    lines.push("Métadonnées retirées par l’expéditeur");
  } else if (it.id === "ph-bruno") {
    lines.push("Enregistrée depuis WhatsUp");
    lines.push("Appareil inconnu · 1600 × 1200");
  } else if (shared) {
    lines.push("Album partagé · ajoutée par Jojo");
    lines.push("jPhone 15 Pro (celui de Jojo, il insiste)");
  } else if (it.kind === "video") {
    lines.push("jPhone 12 · Vidéo");
    lines.push(`1080p · 30 i/s · ${it.duration}`);
  } else {
    lines.push("jPhone 12 · Appareil photo arrière");
    lines.push("Grand-angle 26 mm ƒ1,6 · 12 Mpx · 4032 × 3024");
    lines.push("ISO 640 · 1/30 s · sans flash (dommage)");
  }
  if (!fromLawyer) {
    if (it.id.startsWith("ph-biscotte")) place = "Domicile";
    else if (it.id === "ph-mamie") place = "Chez Mamie Josette";
    else if (it.id === "ph-mariage") place = "Mairie de Valmont-sur-Deûle";
    else if (["ph-selfie", "ph-jm-1", "ph-jm-2", "vid-micro", "vid-dance"].includes(it.id)) place = "Domaine de la Colombière";
  }
  return { day: dayLabel(d), time: fromLawyer ? undefined : time, lines, place };
}

let lastTab: "lib" | "mem" | "alb" | "search" = "lib";

export function GalerieApp({ sub, arg }: { sub?: string; arg?: string }) {
  const { state, media, markSeen } = useGame();
  const all = useMemo(
    () => Object.values(state.items).filter((i): i is M => i.kind === "photo" || i.kind === "video").sort((a, b) => shotDate(a).d.getTime() - shotDate(b).d.getTime() || a.t - b.t),
    [state.items],
  );
  useEffect(() => markSeen("galerie"), [markSeen, all.length]);
  const [tab, setTab] = useState<typeof lastTab>(sub === "souvenirs" ? "mem" : sub === "albums" ? "alb" : sub === "recherche" ? "search" : lastTab);
  useEffect(() => {
    lastTab = tab;
  }, [tab]);
  const thumb = (p: M) => media(p.kind === "photo" ? p.media : p.poster);

  // Visionneuse : #/galerie/<id>
  if (sub && !SUBS.has(sub)) {
    const idx = all.findIndex((x) => x.id === sub);
    if (idx < 0) {
      return (
        <div className="screen">
          <StatusBar />
          <p className="empty">Cette photo n’est pas (encore) dans la Galerie.</p>
        </div>
      );
    }
    return (
      <PhotoViewer
        items={all.map((p) => ({ id: p.id, src: thumb(p), alt: p.title, video: p.kind === "video" ? p : undefined }))}
        index={idx}
        onIndex={(i) => window.location.replace(`#/galerie/${all[i].id}`)}
        onClose={() => back("#/galerie")}
        meta={(id) => {
          const it = all.find((x) => x.id === id);
          return it ? metaOf(it) : null;
        }}
      />
    );
  }
  if (sub === "album" && arg) return <AlbumScreen name={arg} all={all} thumb={thumb} />;
  if (sub === "souvenir" && arg) return <MemoryShow k={arg} all={all} thumb={thumb} />;

  const tabs = [
    { id: "lib" as const, label: "Bibliothèque", icon: <TabIc d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /> },
    { id: "mem" as const, label: "Souvenirs", icon: <TabIc d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z" /> },
    { id: "alb" as const, label: "Albums", icon: <TabIc d="M5 5h11a2 2 0 012 2v11H7a2 2 0 01-2-2zM8 2h11a2 2 0 012 2v11" stroke /> },
    { id: "search" as const, label: "Rechercher", icon: <TabIc d="M10.5 4a6.5 6.5 0 110 13 6.5 6.5 0 010-13zM15.5 15.5L21 21" stroke /> },
  ];
  const bar = <TabBar tabs={tabs} value={tab} onChange={setTab} />;
  if (tab === "mem") return <Memories all={all} thumb={thumb} tabbar={bar} />;
  if (tab === "alb") return <Albums all={all} thumb={thumb} tabbar={bar} />;
  if (tab === "search") return <SearchTab all={all} thumb={thumb} tabbar={bar} />;
  return <Library all={all} thumb={thumb} tabbar={bar} />;
}

function TabIc({ d, stroke }: { d: string; stroke?: boolean }) {
  return <svg viewBox="0 0 24 24" aria-hidden><path d={d} fill={stroke ? "none" : "currentColor"} stroke={stroke ? "currentColor" : "none"} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

function Grid({ list, thumb }: { list: M[]; thumb: (p: M) => string }) {
  return (
    <div className="photo-grid ga-grid">
      {list.map((p) => (
        <button key={p.id} onClick={() => go(`#/galerie/${p.id}`)} aria-label={`${p.title}${p.kind === "video" ? `, vidéo ${p.duration}` : ""}`}>
          <img src={thumb(p)} alt="" loading="lazy" />
          {p.kind === "video" && <span className="dur num">{p.duration}</span>}
        </button>
      ))}
    </div>
  );
}

function Library({ all, thumb, tabbar }: { all: M[]; thumb: (p: M) => string; tabbar: React.ReactNode }) {
  const [mode, setMode] = useState<"y" | "m" | "all">("all");
  const byDay = useMemo(() => {
    const m = new Map<string, M[]>();
    for (const p of all) {
      const k = dayLabel(shotDate(p).d);
      m.set(k, [...(m.get(k) ?? []), p]);
    }
    return [...m.entries()];
  }, [all]);
  const byMonth = useMemo(() => {
    const m = new Map<string, M[]>();
    for (const p of all) {
      const d = shotDate(p).d;
      const k = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
      m.set(k, [...(m.get(k) ?? []), p]);
    }
    return [...m.entries()].reverse();
  }, [all]);
  const byYear = useMemo(() => {
    const m = new Map<number, M[]>();
    for (const p of all) {
      const y = shotDate(p).d.getFullYear();
      m.set(y, [...(m.get(y) ?? []), p]);
    }
    return [...m.entries()].sort((a, b) => b[0] - a[0]);
  }, [all]);
  const photos = all.filter((p) => p.kind === "photo").length;
  const videos = all.length - photos;
  return (
    <IosPage title="Bibliothèque" tabbar={tabbar} large>
      {all.length === 0 && <p className="empty">Aucune photo. Étonnant, pour Max.</p>}
      {mode === "all" &&
        byDay.map(([k, list]) => (
          <section key={k}>
            <h3 className="ga-day">{k}</h3>
            <Grid list={list} thumb={thumb} />
          </section>
        ))}
      {mode === "all" && all.length > 0 && <p className="ga-count">{photos} photo{photos > 1 ? "s" : ""}, {videos} vidéo{videos > 1 ? "s" : ""}<br /><small>(et 4 812 photos de Biscotte stockées « ailleurs »)</small></p>}
      {mode === "m" && (
        <div className="ga-cards">
          {byMonth.map(([k, list]) => (
            <button key={k} className="ga-card" onClick={() => go(`#/galerie/${list[list.length - 1].id}`)}>
              <img src={thumb(list[list.length - 1])} alt="" loading="lazy" />
              <span><b>{k.charAt(0).toUpperCase() + k.slice(1)}</b><small>{list.length} élément{list.length > 1 ? "s" : ""}</small></span>
            </button>
          ))}
        </div>
      )}
      {mode === "y" && (
        <div className="ga-cards">
          {byYear.map(([y, list]) => (
            <button key={y} className="ga-card year" onClick={() => setMode("m")}>
              <img src={thumb(list[list.length - 1])} alt="" loading="lazy" />
              <span><b>{y}</b><small>{list.length} élément{list.length > 1 ? "s" : ""}</small></span>
            </button>
          ))}
        </div>
      )}
      <div className="ga-seg">
        <Segmented label="Affichage de la bibliothèque" value={mode} onChange={setMode} items={[{ id: "y", label: "Années" }, { id: "m", label: "Mois" }, { id: "all", label: "Tous" }]} />
      </div>
    </IosPage>
  );
}

interface Memory { k: string; title: string; sub: string; items: M[] }
function memoriesOf(all: M[]): Memory[] {
  const out: Memory[] = [];
  const bis = all.filter((p) => /biscotte/i.test(p.title));
  if (bis.length) out.push({ k: "biscotte", title: "Biscotte au fil des jours", sub: "Animaux", items: bis });
  const aw = all.filter((p) => shotDate(p).d.getDate() === 27 && shotDate(p).d.getFullYear() === 2026 && p.album !== "Pièces de l’avocat");
  if (aw.length) out.push({ k: "afterwork", title: "Afterwork Synergex", sub: "Hier soir", items: aw });
  const yr = all.filter((p) => shotDate(p).d.getFullYear() === 2025);
  if (yr.length) out.push({ k: "an", title: "Il y a un an", sub: "29 novembre 2025", items: yr });
  const fam = all.filter((p) => p.album === "Famille");
  if (fam.length) out.push({ k: "famille", title: "Ensemble", sub: "Famille", items: fam });
  return out;
}

function Memories({ all, thumb, tabbar }: { all: M[]; thumb: (p: M) => string; tabbar: React.ReactNode }) {
  const mems = memoriesOf(all);
  return (
    <IosPage title="Souvenirs" tabbar={tabbar}>
      {mems.length === 0 && <p className="empty">Pas encore de souvenirs. La soirée d’hier en fera peut-être un.</p>}
      <div className="ga-mems">
        {mems.map((m) => (
          <button key={m.k} className="ga-mem" onClick={() => go(`#/galerie/souvenir/${m.k}`)}>
            <img src={thumb(m.items[0])} alt="" loading="lazy" />
            <span><small>{m.sub.toUpperCase()}</small><b>{m.title}</b></span>
            <i aria-hidden>▶</i>
          </button>
        ))}
      </div>
    </IosPage>
  );
}

function MemoryShow({ k, all, thumb }: { k: string; all: M[]; thumb: (p: M) => string }) {
  const m = memoriesOf(all).find((x) => x.k === k);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!m || paused) return;
    const t = setTimeout(() => setI((n) => (n + 1) % m.items.length), 3200);
    return () => clearTimeout(t);
  }, [i, m, paused]);
  if (!m) return <div className="screen"><StatusBar /><p className="empty">Souvenir introuvable.</p></div>;
  const it = m.items[i];
  return (
    <div className="screen ga-show" onClick={() => setPaused((p) => !p)}>
      <img key={it.id + i} src={thumb(it)} alt={it.title} className="ga-kb" />
      <div className="ga-show-top">
        <div className="bars">{m.items.map((_, n) => <i key={n} className={n < i ? "done" : n === i ? (paused ? "on paused" : "on") : ""} />)}</div>
        <button className="ga-x" aria-label="Fermer le souvenir" onClick={(e) => { e.stopPropagation(); back("#/galerie/souvenirs"); }}>✕</button>
      </div>
      {i === 0 && <div className="ga-show-title"><b>{m.title}</b><small>{m.sub}</small></div>}
      {paused && <div className="ga-paused" aria-live="polite">Pause</div>}
    </div>
  );
}

function Albums({ all, thumb, tabbar }: { all: M[]; thumb: (p: M) => string; tabbar: React.ReactNode }) {
  const albums = new Map<string, M[]>();
  for (const p of all) {
    if (!p.album || p.album === "Jojo & Max 🤙" || p.album === "Récentes") continue;
    albums.set(p.album, [...(albums.get(p.album) ?? []), p]);
  }
  const mine: [string, M[]][] = [["Récentes", [...all].reverse()], ["Favoris", []], ...albums.entries()];
  const shared = all.filter((p) => p.album === "Jojo & Max 🤙");
  const videos = all.filter((p) => p.kind === "video");
  const tile = (name: string, items: M[], to = name) => (
    <button key={name} className="ga-alb" onClick={() => go(`#/galerie/album/${encodeURIComponent(to)}`)}>
      <span className="cv">{items[0] && <img src={thumb(items[0])} alt="" loading="lazy" />}</span>
      <b>{name}</b>
      <small className="num">{items.length}</small>
    </button>
  );
  return (
    <IosPage title="Albums" tabbar={tabbar}>
      <h3 className="ga-sec">Mes albums</h3>
      <div className="ga-albs">{mine.map(([n, l]) => tile(n, l))}</div>
      <h3 className="ga-sec">Albums partagés</h3>
      <div className="ga-albs">{tile("Jojo & Max 🤙", shared)}</div>
      <h3 className="ga-sec">Types de médias</h3>
      <div className="group">
        <button className="cell chev" onClick={() => go("#/galerie/album/Vidéos")}><span className="grow t">🎞️ Vidéos</span><span className="muted num">{videos.length}</span></button>
        <button className="cell chev" onClick={() => go("#/galerie/album/Selfies")}><span className="grow t">🤳 Selfies</span><span className="muted num">{all.filter((p) => /selfie/i.test(p.title)).length}</span></button>
      </div>
      <h3 className="ga-sec">Autres</h3>
      <div className="group">
        <button className="cell chev" onClick={() => go("#/galerie/album/Masquées")}><span className="grow t">🙈 Masquées</span><span className="muted">🔒</span></button>
        <button className="cell chev" onClick={() => go("#/galerie/album/Supprimées récemment")}><span className="grow t">🗑️ Supprimées récemment</span><span className="muted">🔒</span></button>
      </div>
    </IosPage>
  );
}

function AlbumScreen({ name, all, thumb }: { name: string; all: M[]; thumb: (p: M) => string }) {
  let list: M[];
  let empty = "Aucun élément.";
  if (name === "Récentes") list = all;
  else if (name === "Vidéos") list = all.filter((p) => p.kind === "video");
  else if (name === "Selfies") list = all.filter((p) => /selfie/i.test(p.title));
  else if (name === "Favoris") {
    list = [];
    empty = "Touchez ♡ dans une photo pour l’ajouter. Max n’a jamais rien mis en favori, par principe.";
  } else if (name === "Masquées" || name === "Supprimées récemment") {
    list = [];
    empty = name === "Masquées" ? "Verrouillé. Même Max n’ose pas regarder." : "Rien. Max ne supprime jamais rien. Jamais.";
  } else {
    list = all.filter((p) => p.album === name);
    if (name === "Jojo & Max 🤙") empty = "Album partagé vide. Il se remplira quand Jojo synchronisera son téléphone.";
  }
  return (
    <IosPage title={name} backTo="#/galerie" backLabel="Albums">
      {list.length === 0 ? <p className="empty">{empty}</p> : <Grid list={list} thumb={thumb} />}
      {list.length > 0 && <p className="ga-count">{list.length} élément{list.length > 1 ? "s" : ""}</p>}
    </IosPage>
  );
}

function SearchTab({ all, thumb, tabbar }: { all: M[]; thumb: (p: M) => string; tabbar: React.ReactNode }) {
  const [q, setQ] = useState("");
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const n = norm(q.trim());
  const found = n ? all.filter((p) => norm(`${p.title} ${p.album ?? ""} ${p.at} ${dayLabel(shotDate(p).d)}`).includes(n)) : [];
  return (
    <IosPage title="Rechercher" tabbar={tabbar} below={<SearchField value={q} onChange={setQ} placeholder="Photos, lieux, albums…" />}>
      {!n && (
        <div className="mz-chips" style={{ padding: "0 16px" }}>
          {["Biscotte", "Hier", "Vidéo", "Famille", "Selfie"].map((c) => <button key={c} onClick={() => setQ(c)}>{c}</button>)}
        </div>
      )}
      {n && found.length === 0 && <p className="empty">Aucun résultat pour « {q} ».</p>}
      {found.length > 0 && <Grid list={found} thumb={thumb} />}
    </IosPage>
  );
}
