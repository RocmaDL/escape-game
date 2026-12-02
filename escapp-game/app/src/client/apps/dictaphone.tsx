"use client";

// Dictaphone (parodie de Dictaphone iOS) : enregistrements de Max (presque tous restés dans
// Nuage+, impossibles à télécharger : aucune voix n’est inventée), favoris, supprimés
// récemment, et un vrai bouton d’enregistrement : le jPhone « enregistre » le silence de la
// cellule (forme d’onde simulée, rien n’est capté). Contenu servi par le serveur (item
// « memos », extra/perso.ts). Routes : #/dictaphone, #/dictaphone/<dossier>.
import "./dictaphone.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MemosItem } from "@/shared/perso";
import { dateKey, fmtList } from "@/shared/fiction-date";
import { useGame } from "../game";
import { go } from "../router";
import { actionSheet, sysAlert } from "../ui/alert";
import { IosPage, SearchField } from "../ui/ios";
import { typo } from "../ui/typo";
import { Sym } from "../ui/sym";
import { nowStamp, persoItem, updateLocal, useLocal } from "./perso-kit";

interface Memo { id: string; title: string; at: string; sec: number; cloud?: boolean; fav?: boolean; mine?: boolean }
type Folder = "tous" | "favoris" | "supprimes";
const FOLDERS: Record<Folder, string> = { tous: "Tous les enregistrements", favoris: "Favoris", supprimes: "Supprimés récemment" };

const toSec = (d: string) => d.split(":").map(Number).reduce((a, b) => a * 60 + b, 0);
const fmtDur = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  const ss = Math.floor(s % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : `${m}:${String(ss).padStart(2, "0")}`;
};
const delKey = (id: string) => `memo:${id}`;

function useMemos(): Memo[] {
  const { state } = useGame();
  const loc = useLocal();
  const data = persoItem(state, "memos", "memos") as MemosItem | undefined;
  return useMemo(() => {
    const server = (data?.memos ?? []).map((m) => ({ id: m.id, title: m.title, at: m.at, sec: toSec(m.dur), cloud: m.cloud, fav: loc.favs[delKey(m.id)] ?? m.fav }));
    const mine = loc.memos.map((m) => ({ ...m, mine: true, fav: loc.favs[delKey(m.id)] ?? false }));
    return [...mine, ...server].sort((a, b) => dateKey(b.at) - dateKey(a.at));
  }, [data, loc.memos, loc.favs]);
}

export function DictaphoneApp({ args = [] }: { args?: string[] }) {
  if (args[0] === "dossiers") return <Folders />;
  const f = (Object.keys(FOLDERS) as Folder[]).find((k) => k === args[0]) ?? "tous";
  return <MemoList folder={f} />;
}

function Folders() {
  const memos = useMemos();
  const loc = useLocal();
  const live = memos.filter((m) => !loc.deleted[delKey(m.id)]);
  const count: Record<Folder, number> = { tous: live.length, favoris: live.filter((m) => m.fav).length, supprimes: memos.length - live.length };
  return (
    <IosPage title="Dictaphone" className="dc">
      <div className="group">
        {(Object.keys(FOLDERS) as Folder[]).map((f) => (
          <button key={f} className="cell chev" onClick={() => go(`#/dictaphone/${f}`)}>
            <span className="dc-fic" aria-hidden><Sym name={f === "tous" ? "mic" : f === "favoris" ? "heart" : "trash"} size={20} /></span>
            <span className="grow t">{FOLDERS[f]}</span>
            <span className="muted num">{count[f]}</span>
          </button>
        ))}
      </div>
    </IosPage>
  );
}

function MemoList({ folder }: { folder: Folder }) {
  const memos = useMemos();
  const loc = useLocal();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [rec, setRec] = useState(false);
  const needle = q.trim().toLowerCase();
  const list = memos
    .filter((m) => (folder === "supprimes" ? !!loc.deleted[delKey(m.id)] : !loc.deleted[delKey(m.id)]))
    .filter((m) => folder !== "favoris" || m.fav)
    .filter((m) => !needle || m.title.toLowerCase().includes(needle));
  return (
    <IosPage
      title={FOLDERS[folder]}
      backTo="#/dictaphone/dossiers"
      backLabel="Dossiers"
      className="dc"
      below={<SearchField value={q} onChange={setQ} placeholder="Rechercher" />}
      tabbar={folder === "supprimes" ? undefined : <RecordBar rec={rec} setRec={setRec} />}
    >
      {list.length === 0 && <p className="empty">{needle ? "Aucun résultat" : folder === "supprimes" ? "Aucun enregistrement supprimé" : "Aucun enregistrement"}</p>}
      <div className="dc-list">
        {list.map((m) => (
          <MemoRow key={m.id} m={m} open={open === m.id} onOpen={() => setOpen(open === m.id ? null : m.id)} deleted={folder === "supprimes"} />
        ))}
      </div>
      {folder === "supprimes" && list.length > 0 && <p className="dc-foot">Les enregistrements sont supprimés définitivement au bout de 30 jours.</p>}
    </IosPage>
  );
}

// ————————————————————————————————— ligne et lecture

let playing: { id: string; start: number; from: number } | null = null;

function MemoRow({ m, open, onOpen, deleted }: { m: Memo; open: boolean; onOpen: () => void; deleted: boolean }) {
  const [, force] = useState(0);
  const raf = useRef(0);
  const isPlaying = playing?.id === m.id;
  const pos = isPlaying ? Math.min(m.sec, playing!.from + (Date.now() - playing!.start) / 1000) : 0;
  useEffect(() => {
    if (!isPlaying) return;
    const loop = () => {
      if (playing && playing.id === m.id && playing.from + (Date.now() - playing.start) / 1000 >= m.sec) playing = null;
      force((n) => n + 1);
      if (playing?.id === m.id) raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [isPlaying, m.id, m.sec]);
  const play = async () => {
    if (m.cloud) {
      await sysAlert({ title: "Téléchargement impossible", message: `« ${m.title} » est stocké dans Nuage+ et n’a pas encore été téléchargé sur ce jPhone. Aucune connexion Internet.` });
      return;
    }
    playing = isPlaying ? null : { id: m.id, start: Date.now(), from: 0 };
    force((n) => n + 1);
  };
  const remove = async () => {
    if (deleted) {
      const r = await actionSheet({ actions: [{ id: "back", label: "Récupérer" }] });
      if (r === "back") updateLocal((s) => { const d = { ...s.deleted }; delete d[delKey(m.id)]; return { ...s, deleted: d }; });
      return;
    }
    const r = await actionSheet({ actions: [{ id: "del", label: "Supprimer l’enregistrement", style: "destructive" }] });
    if (r === "del") updateLocal((s) => ({ ...s, deleted: { ...s.deleted, [delKey(m.id)]: Date.now() } }));
  };
  const fav = () => updateLocal((s) => ({ ...s, favs: { ...s.favs, [delKey(m.id)]: !m.fav } }));
  return (
    <div className={`dc-row${open ? " open" : ""}`}>
      <button className="dc-head" onClick={onOpen} aria-expanded={open}>
        <b>{typo(m.title)}</b>
        <span className="dc-meta">
          <span className="num">{fmtList(m.at)}</span>
          {m.cloud && <span className="dc-cloud"><Sym name="cloud" size={14} label="Dans Nuage+" /></span>}
          {m.fav && <span className="dc-fav"><Sym name="heart" size={13} label="Favori" /></span>}
          <span className="num dc-dur">{fmtDur(m.sec)}</span>
        </span>
      </button>
      {open && (
        <div className="dc-player">
          <div className="dc-scrub" role="progressbar" aria-valuemin={0} aria-valuemax={m.sec} aria-valuenow={Math.round(pos)} aria-label="Position de lecture">
            <i style={{ width: `${m.sec ? (pos / m.sec) * 100 : 0}%` }} />
          </div>
          <div className="dc-times num"><span>{fmtDur(pos)}</span><span>−{fmtDur(Math.max(0, m.sec - pos))}</span></div>
          <div className="dc-ctrls">
            <button onClick={fav} aria-label={m.fav ? "Retirer des favoris" : "Ajouter aux favoris"} className={m.fav ? "on" : ""}><Sym name={m.fav ? "heart" : "heart-o"} size={22} /></button>
            <button disabled aria-label="Reculer de 15 secondes"><Sym name="back15" size={26} /></button>
            <button className="dc-play" onClick={() => void play()} aria-label={isPlaying ? "Pause" : "Lire"}><Sym name={isPlaying ? "pause" : "play"} size={30} /></button>
            <button disabled aria-label="Avancer de 15 secondes"><Sym name="fwd15" size={26} /></button>
            <button onClick={() => void remove()} aria-label={deleted ? "Récupérer" : "Supprimer"} className="dc-trash"><Sym name={deleted ? "restore" : "trash"} size={22} /></button>
          </div>
        </div>
      )}
    </div>
  );
}

// ————————————————————————————————— enregistrement (forme d’onde simulée, rien n’est capté)

function RecordBar({ rec, setRec }: { rec: boolean; setRec: (v: boolean) => void }) {
  const { state, now } = useGame();
  const loc = useLocal();
  const start = useRef(0);
  const [bars, setBars] = useState<number[]>([]);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!rec) return;
    start.current = Date.now();
    setBars([]);
    const id = setInterval(() => {
      setT((Date.now() - start.current) / 1000);
      // Bruit de fond de la cellule : presque plat, quelques pics (ventilation, couloir).
      setBars((b) => [...b.slice(-59), 0.05 + Math.random() * (Math.random() < 0.08 ? 0.35 : 0.08)]);
    }, 100);
    return () => clearInterval(id);
  }, [rec]);
  const stop = () => {
    const sec = Math.max(1, Math.round((Date.now() - start.current) / 1000));
    const n = loc.memos.filter((m) => m.title.startsWith("Commissariat central")).length;
    updateLocal((s) => ({ ...s, memos: [...s.memos, { id: `rec-${Date.now().toString(36)}`, title: `Commissariat central${n ? ` ${n + 1}` : ""}`, at: nowStamp(state, now()), sec }] }));
    setRec(false);
    setT(0);
  };
  return (
    <div className={`dc-recbar${rec ? " on" : ""}`}>
      {rec && (
        <>
          <b className="dc-rectitle">Commissariat central</b>
          <span className="dc-rect num">{fmtDur(t)},{Math.floor((t % 1) * 10)}</span>
          <div className="dc-wave" aria-hidden>{bars.map((h, i) => <i key={i} style={{ height: `${h * 100}%` }} />)}</div>
        </>
      )}
      <button className={`dc-rec${rec ? " stop" : ""}`} onClick={() => (rec ? stop() : setRec(true))} aria-label={rec ? "Arrêter l’enregistrement" : "Enregistrer"}><i /></button>
    </div>
  );
}
