"use client";

import { useStableOrder } from "../ui/touch";
import "./messages.css";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Item, MsgItem, RequestItem, Thread, WaStatus } from "@/shared/types";
import { playerById, useGame, useTicker, useView } from "../game";
import { back, go } from "../router";
import { Contact, StatusBar } from "../ui/common";
import { AttachmentView } from "../ui/media";
import { actionSheet, hud, sysAlert } from "../ui/alert";
import { typo } from "../ui/typo";
import { dateKey, dayOf, fmtDayChip, fmtList, fmtTime, parseFictionDate, sepParts } from "@/shared/fiction-date";
import { Sym } from "../ui/sym";
// Les fiches viennent de l’annuaire unique du serveur (state.contacts) ; un fil à deux
// pointe vers son contact par `thread.contact`. Un groupe n’a pas de contact : pas d’appel.

// Messages (parodie d’iMessage) et WhatsUp (parodie de WhatsApp) : même moteur, deux habillages.

type ConvItem = MsgItem | RequestItem;

// ——— Horodatage « dans la fiction » : tout passe par le modèle de date partagé
// (src/shared/fiction-date.ts) : « 7:02 », « Hier 19:20 », « Lun. 21:10 », « 2024-09-01 15:42 »…
// Le jour de la partie est le samedi 28 novembre 2026 (l’afterwork, c’était hier vendredi).

export interface When {
  /** Décalage en jours (0 = samedi 28 novembre 2026). */
  day: number;
  /** Minute de la journée, ou null si l’heure est inconnue. */
  min: number | null;
  /** « 21:10 », ou « » si l’heure est inconnue. */
  hm: string;
  /** « Aujourd’hui », « Hier », « lundi », « sam. 14 mars », « 14 mars 2024 ». */
  dayLabel: string;
}

export function parseAt(at: string): When {
  const fd = parseFictionDate(at);
  if (!fd) return at.trim() ? { day: -100_000, min: null, hm: "", dayLabel: at } : { day: 0, min: null, hm: "", dayLabel: "Aujourd’hui" };
  const day = dayOf(fd);
  const min = fd.timed ? fd.m - day * 1440 : null;
  const d = sepParts(fd).day;
  const dayLabel = day === 0 || day === -1 ? d : day >= -6 && day < 0 ? d.toLowerCase() : d.charAt(0).toLowerCase() + d.slice(1);
  return { day, min, hm: fmtTime(fd), dayLabel };
}

function atKey(at: string) {
  return dateKey(at);
}

/** Libellé court pour une liste (iOS : heure du jour, « Hier », jour de la semaine, date). */
export function listTime(at?: string) {
  if (!at) return "";
  return fmtList(at);
}

export function threadItems(items: Record<string, Item>, thread: string): ConvItem[] {
  return Object.values(items)
    .filter((i): i is ConvItem => (i.kind === "msg" || i.kind === "request") && i.thread === thread)
    // Ordre chronologique de la fiction, puis ordre d’arrivée (même minute), puis identifiant.
    .sort((a, b) => atKey(a.at) - atKey(b.at) || a.t - b.t || (a.id < b.id ? -1 : 1));
}

/**
 * Messages non lus d’un fil : ce qui est arrivé après la dernière lecture, plus ce qui était
 * déjà non lu au déverrouillage (`unread` : la nuit, personne n’a touché au téléphone).
 */
export function unreadIn(items: Record<string, Item>, thread: string, seenT: number, base: number) {
  return threadItems(items, thread).filter(
    (m) => !(m.kind === "msg" && (m.from === "me" || m.system)) && (m.t > Math.max(seenT, base) || (m.kind === "msg" && !!m.unread && m.t > seenT)),
  ).length;
}

// ——— Préférences locales des listes (masquer les alertes, conversations supprimées), par joueur.
function useListPrefs(app: "messages" | "whatsup") {
  const { identity } = useGame();
  const key = `afw:lp:${app}:${identity.code}:${identity.playerId}`;
  const [p, setP] = useState<{ muted: Record<string, boolean>; deleted: Record<string, boolean> }>(() => {
    try {
      return { muted: {}, deleted: {}, ...JSON.parse(localStorage.getItem(key) ?? "{}") };
    } catch {
      return { muted: {}, deleted: {} };
    }
  });
  const update = (fn: (x: typeof p) => typeof p) =>
    setP((cur) => {
      const next = fn(cur);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* rien */
      }
      return next;
    });
  return [p, update] as const;
}

export function MessagesApp({ app, thread, focus }: { app: "messages" | "whatsup"; thread?: string; focus?: string }) {
  if (app === "whatsup") return thread ? <WaConversation key={thread} threadId={thread} focus={focus} /> : <WaHome />;
  return thread ? <ImConversation threadId={thread} /> : <ImList />;
}

// ————————————————————————————————— utilitaires communs

function asMsg(m: ConvItem, th: Thread): MsgItem {
  if (m.kind === "msg") return m;
  return { kind: "msg", id: m.id, thread: m.thread, from: th.title.replace(/^❤️ /, ""), text: m.prompt, at: m.at, t: m.t };
}

function previewText(m?: ConvItem, group?: boolean) {
  if (!m) return "";
  if (m.kind === "request") return m.prompt;
  if (m.system) return m.system;
  if (m.deleted) return m.deleted === "me" ? "Vous avez supprimé ce message." : "🚫 Ce message a été supprimé.";
  const who = m.from === "me" ? (group ? "Vous : " : "") : group ? `${m.from} : ` : "";
  if (m.call) return `${m.call.missed ? "Appel vocal manqué" : m.call.video ? "Appel vidéo" : "Appel vocal"}${m.call.dur ? ` · ${m.call.dur}` : ""}`;
  if (m.poll) return `${who}📊 ${m.poll.q}`;
  if (m.voice) return `${who}🎤 Message vocal (${m.voice.duration})`;
  if (m.text) return who + m.text;
  if (m.link) return `${who}${m.link.url}`;
  const a = m.att?.[0];
  if (!a) return "";
  return who + (a.type === "image" ? "📷 Photo" : a.type === "video" ? "🎥 Vidéo" : a.type === "doc" ? "📄 Document" : a.type === "article" ? "🔗 Lien" : "📎 Pièce jointe");
}

/** Dernier message « visible » d’un fil pour la liste (une ligne système ne remplace pas l’aperçu). */
function lastShown(list: ConvItem[]) {
  for (let i = list.length - 1; i >= 0; i--) {
    const m = list[i];
    if (!(m.kind === "msg" && m.system)) return m;
  }
  return list[list.length - 1];
}

/** « Lu à 7:04 », « Lu hier », « Lu le 14/03/2026 » : jamais la date d’envoi brute. */
function readLabel(at: string) {
  const w = parseAt(at);
  if (w.day === 0) return w.hm ? `à ${w.hm}` : "";
  if (w.day === -1) return "hier";
  if (w.day >= -6) return w.dayLabel;
  return `le ${fmtList(at)}`;
}

type RunPos = "single" | "first" | "mid" | "last";
interface Row {
  m: MsgItem;
  out: boolean;
  pos: RunPos;
  sep?: string;
  day?: string;
}

/** Regroupe les bulles consécutives d’un même auteur et place les séparateurs de date. */
function buildRows(list: ConvItem[], th: Thread, gapMin: number): Row[] {
  const msgs = list.map((m) => asMsg(m, th));
  const rows: Row[] = [];
  let prev: { w: When; from: string; by?: string; special: boolean } | null = null;
  msgs.forEach((m, i) => {
    const special = !!(m.system || m.call);
    const w = parseAt(m.at);
    const out = m.from === "me";
    let sep: string | undefined;
    let day: string | undefined;
    const minutes = w.day * 1440 + (w.min ?? 0);
    const pmin = prev ? prev.w.day * 1440 + (prev.w.min ?? 0) : 0;
    const sp = sepParts(m.at);
    if (!prev || prev.w.day !== w.day) {
      day = fmtDayChip(m.at);
      sep = `${sp.day}|${sp.time}`;
    } else if (minutes - pmin >= gapMin) {
      sep = `${sp.day}|${sp.time}`;
    }
    const sameRun = !!prev && !sep && !special && !prev.special && prev.from === m.from && prev.by === m.by && minutes - pmin <= 3;
    rows.push({ m, out, pos: sameRun ? "last" : "single", sep, day });
    if (sameRun) {
      const p = rows[i - 1];
      p.pos = p.pos === "single" ? "first" : p.pos === "last" ? "mid" : p.pos;
    }
    prev = { w, from: m.from, by: m.by, special };
  });
  return rows;
}

function useTapbacks() {
  const { identity } = useGame();
  const key = `afw:tap:${identity.code}:${identity.playerId}`;
  const [map, setMap] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "{}");
    } catch {
      return {};
    }
  });
  const set = (id: string, emoji: string) =>
    setMap((m) => {
      const next = { ...m };
      if (next[id] === emoji) delete next[id];
      else next[id] = emoji;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* rien */
      }
      return next;
    });
  return [map, set] as const;
}

function useLongPress(cb: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).closest("button,a,audio")) return;
      start.current = { x: e.clientX, y: e.clientY };
      clear();
      timer.current = setTimeout(() => {
        timer.current = null;
        try {
          navigator.vibrate?.(12);
        } catch {
          /* rien */
        }
        cb();
      }, 430);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 8) clear();
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onPointerLeave: clear,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      clear();
      cb();
    },
  };
}

function SentBy({ id, wa }: { id: string; wa?: boolean }) {
  const { state } = useGame();
  const p = playerById(state, id);
  if (!p) return null;
  return (
    <span className={`msg-by${wa ? " wa" : ""}`}>
      <span className={`av c${p.color}`} aria-hidden>{p.initial}</span>
      {p.id === state.you.id ? "Tapé par toi" : `Tapé par ${p.name}`}
    </span>
  );
}

function useUnreadElsewhere(app: "messages" | "whatsup", current: string) {
  const { state, seen } = useGame();
  const base = (state.unlockedAt ?? 0) + 1500;
  return state.threads
    .filter((t) => t.app === app && t.id !== current)
    .reduce((a, t) => a + (unreadIn(state.items, t.id, seen[t.id] ?? 0, base) > 0 ? 1 : 0), 0);
}

/** Délai « lu » plausible selon le correspondant. */
function readsFast(threadId: string) {
  return !["t-spam", "w-gaetan"].includes(threadId);
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function hash(s: string) {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 100003;
  return h;
}

const WA_NAME_COLORS = ["#53bdeb", "#ff7eb6", "#ffd279", "#7ae3c3", "#a5b3ff", "#fc9775", "#06cf9c", "#e26ab6"];
function waColor(name: string) {
  return WA_NAME_COLORS[hash(name) % WA_NAME_COLORS.length];
}

// ————————————————————————————————— Lecteur de message vocal (fichier audio:<id>, ou forme d’onde décorative)

function parseDur(d: string) {
  const [m, s] = d.split(":").map(Number);
  return (m || 0) * 60 + (s || 0);
}
function fmtDur(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function useVoice(id: string, duration: string) {
  const { media, markSeen, seen } = useGame();
  const total = parseDur(duration) || 5;
  const audio = useRef<HTMLAudioElement | null>(null);
  const sim = useRef<ReturnType<typeof setInterval> | null>(null);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [real, setReal] = useState<number | null>(null);
  const [missing, setMissing] = useState(false);
  const [rate, setRate] = useState(1);
  const rateRef = useRef(1);
  rateRef.current = rate;

  const stopSim = () => {
    if (sim.current) clearInterval(sim.current);
    sim.current = null;
  };
  const startSim = () => {
    stopSim();
    setPlaying(true);
    sim.current = setInterval(() => {
      setPos((p) => {
        const n = p + 0.1 * rateRef.current;
        if (n >= total) {
          stopSim();
          setPlaying(false);
          return 0;
        }
        return n;
      });
    }, 100);
  };
  useEffect(
    () => () => {
      stopSim();
      audio.current?.pause();
    },
    [],
  );
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate]);

  // Fichier absent (pas encore produit) : un vrai téléphone ne joue pas un silence, il le dit.
  const unavailable = () => {
    setMissing(true);
    setPlaying(false);
    void sysAlert({ title: "Lecture impossible", message: "Ce message audio n’est pas disponible pour le moment. Réessayez plus tard." });
  };
  const toggle = () => {
    markSeen(`voice:${id}`);
    if (playing) {
      audio.current?.pause();
      stopSim();
      setPlaying(false);
      return;
    }
    if (missing) {
      unavailable();
      return;
    }
    if (!audio.current) {
      const a = new Audio(media(`audio:${id}`));
      a.preload = "auto";
      a.ontimeupdate = () => setPos(a.currentTime);
      a.onloadedmetadata = () => Number.isFinite(a.duration) && setReal(a.duration);
      a.onended = () => {
        setPlaying(false);
        setPos(0);
      };
      a.onerror = () => {
        audio.current = null;
        unavailable();
      };
      audio.current = a;
    }
    const a = audio.current;
    a.playbackRate = rate;
    a.play()
      .then(() => setPlaying(true))
      .catch(() => {
        if (audio.current === a && a.error) unavailable();
      });
  };
  void startSim;
  const len = real ?? total;
  const frac = Math.min(1, pos / len);
  const cycleRate = () => setRate((r) => (r === 1 ? 1.5 : r === 1.5 ? 2 : 1));
  return { playing, toggle, frac, pos, len, rate, cycleRate, missing, heard: !!seen[`voice:${id}`], total };
}

function Wave({ id, frac, n, cls }: { id: string; frac: number; n: number; cls: string }) {
  const h = hash(id);
  return (
    <span className={cls} aria-hidden>
      {Array.from({ length: n }).map((_, i) => {
        const v = Math.abs(Math.sin((i + 1) * (h % 97) * 0.37) + Math.sin(i * 0.9 + h)) / 2;
        return <i key={i} className={i / n < frac ? "on" : ""} style={{ height: `${22 + v * 78}%` }} />;
      })}
    </span>
  );
}

const rateLabel = (r: number) => (r === 1.5 ? "1,5×" : `${r}×`);

function VoiceBubble({ m, wa, out, th }: { m: MsgItem; wa: boolean; out: boolean; th: Thread }) {
  const v = useVoice(m.id, m.voice!.duration);
  const [open, setOpen] = useState(false);
  const shown = v.playing || v.pos > 0 ? fmtDur(v.pos) : m.voice!.duration;
  const offline = !!m.voice!.offline;
  // Vocal jamais téléchargé (stockage du jPhone saturé, bible §2.7) : flèche de téléchargement.
  const download = () =>
    void sysAlert({
      title: "Téléchargement impossible",
      message: "Il n’y a pas assez d’espace de stockage sur ce jPhone. Libérez de l’espace dans Réglages › Général › Stockage du jPhone.",
    });
  if (wa) {
    return (
      <div className="wa-voice">
        <div className="wa-vrow">
          {offline ? (
            <button className="wa-vplay dl" onClick={download} aria-label={`Télécharger le message vocal de ${m.from} (${m.voice!.duration})`}>
              <DownloadGlyph />
            </button>
          ) : (
          <button className="wa-vplay" onClick={v.toggle} aria-label={v.playing ? "Pause" : `Écouter le message vocal de ${m.from} (${m.voice!.duration})`}>
            {v.playing ? <PauseGlyph /> : <PlayGlyph />}
          </button>
          )}
          <div className="wa-vmid">
            <Wave id={m.id} frac={v.frac} n={34} cls="wa-wave" />
            <span className="wa-vmeta num">
              <span>{shown}</span>
            </span>
          </div>
          {v.playing ? (
            <button className="wa-rate" onClick={v.cycleRate} aria-label={`Vitesse ${rateLabel(v.rate)}`}>{rateLabel(v.rate)}</button>
          ) : (
            <span className="wa-vav">
              <Contact initials={out ? "M" : th.group ? m.from.charAt(0) : th.initials} color={out ? "#56b4e9" : th.group ? waColor(m.from) : th.color} size={42} />
              <i className={`wa-mic${v.heard || out ? " heard" : ""}`} aria-hidden>
                <MicGlyph />
              </i>
            </span>
          )}
        </div>
        <button className="wa-vtr" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "Masquer la transcription" : "Afficher la transcription"}
        </button>
        {open && <p className="wa-vtext">{m.voice!.transcript}</p>}
        {v.missing && v.playing && <span className="sr">Lecture du message vocal.</span>}
      </div>
    );
  }
  return (
    <div className="im-voice">
      <div className="im-vrow">
        <button className="im-vplay" onClick={v.toggle} aria-label={v.playing ? "Pause" : `Écouter le message audio (${m.voice!.duration})`}>
          {v.playing ? <PauseGlyph /> : <PlayGlyph />}
        </button>
        <Wave id={m.id} frac={v.frac} n={26} cls="im-wave" />
        <span className="im-vdur num">{shown}</span>
        {v.playing && <button className="im-rate" onClick={v.cycleRate} aria-label={`Vitesse ${rateLabel(v.rate)}`}>{rateLabel(v.rate)}</button>}
      </div>
      <button className="im-vtr" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? m.voice!.transcript : "Afficher la transcription"}
      </button>
    </div>
  );
}

function DownloadGlyph() {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M12 7v9M8 12.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function PlayGlyph() {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M7 4.5v15l12.5-7.5z" fill="currentColor" /></svg>;
}
function PauseGlyph() {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><rect x="6" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" /><rect x="14" y="4.5" width="4" height="15" rx="1.2" fill="currentColor" /></svg>;
}
function MicGlyph() {
  return <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden><rect x="8.5" y="3" width="7" height="12" rx="3.5" fill="currentColor" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
}
function Chevron({ dir = "left" }: { dir?: "left" | "right" | "down" }) {
  const d = dir === "left" ? "M15 4l-8 8 8 8" : dir === "right" ? "M9 4l8 8-8 8" : "M4 9l8 8 8-8";
  return <svg width={dir === "right" ? 9 : 13} height={dir === "right" ? 14 : 21} viewBox="0 0 24 24" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function SearchGlyph() {
  return <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M15.5 15.5L21 21" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>;
}
function ComposeGlyph() {
  return <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M11 4H6.5A2.5 2.5 0 004 6.5v11A2.5 2.5 0 006.5 20h11a2.5 2.5 0 002.5-2.5V13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M18.5 3.5l2 2L12 14l-3 1 1-3z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>;
}
function PhoneGlyph({ size = 22 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden><path d="M6.6 3.5l2.6.4 1.3 4-1.9 1.6a12 12 0 006 6l1.6-1.9 4 1.3.4 2.6c0 1.1-1 2-2.2 2A15.8 15.8 0 014.5 5.7c0-1.2.9-2.2 2.1-2.2z" fill="currentColor" /></svg>;
}
function VideoGlyph({ size = 24 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden><rect x="2.5" y="6" width="13" height="12" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M15.5 10.5l6-3.5v10l-6-3.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>;
}
function MailGlyph() {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3.5 7l8.5 6 8.5-6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>;
}

// ————————————————————————————————— Réactions (appui long), communes aux deux applis

const IM_TAPBACKS = ["❤️", "👍", "👎", "😂", "‼️", "❓"];
const WA_REACTS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

function ReactOverlay({ m, wa, out, current, onPick, onClose }: { m: MsgItem; wa: boolean; out: boolean; current?: string; onPick: (e: string) => void; onClose: () => void }) {
  const set = wa ? WA_REACTS : IM_TAPBACKS;
  const text = m.text ?? m.voice?.transcript ?? "";
  return (
    <div className={`tb-veil${wa ? " wa" : ""}`} role="dialog" aria-label="Réagir au message" onClick={onClose}>
      <div className={`tb-stack ${out ? "out" : "in"}`} onClick={(e) => e.stopPropagation()}>
        <div className="tb-bar" role="group" aria-label="Réactions">
          {set.map((e) => (
            <button key={e} className={current === e ? "on" : ""} aria-pressed={current === e} aria-label={`Réagir ${e}`} onClick={() => { onPick(e); onClose(); }}>
              {e}
            </button>
          ))}
        </div>
        <div className={`tb-clone ${wa ? "wa-b" : "im-b"} ${out ? "out" : "in"} single`}>{text || "📎 Pièce jointe"}</div>
        <div className="tb-menu">
          <button onClick={() => { onClose(); window.dispatchEvent(new CustomEvent("afw:compose-focus")); }}>Répondre <span aria-hidden>↩︎</span></button>
          <button
            onClick={() => {
              try {
                void navigator.clipboard?.writeText(text);
              } catch {
                /* rien */
              }
              onClose();
              hud({ icon: "copy", text: "Copié" });
            }}
          >
            Copier <span aria-hidden>⧉</span>
          </button>
          {wa && <button onClick={() => { onClose(); hud({ icon: "star", text: "Ajouté aux favoris" }); }}>Favori <span aria-hidden>☆</span></button>}
        </div>
      </div>
    </div>
  );
}

// ————————————————————————————————— Fiche contact / infos (feuille)

function groupCount(members?: string) {
  const parts = (members ?? "").split(/,\s*| et /).map((s) => s.trim()).filter(Boolean);
  let n = 0;
  for (const p of parts) {
    const m = /^(\d+) autres?$/.exec(p);
    n += m ? Number(m[1]) : 1;
  }
  return { parts, n };
}

/** Photo d’un message : le fichier peut manquer encore (chantier médias), le repli reste propre. */
export function MsgPhoto({ media, caption, wa }: { media: string; caption?: string; wa?: boolean }) {
  const { media: url } = useGame();
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <button
        className={`msg-ph-missing${wa ? " wa" : ""}`}
        onClick={() => void sysAlert({ title: "Photo indisponible", message: "Cette photo n’est pas encore téléchargée sur ce jPhone. Elle le sera dès qu’il y aura assez d’espace de stockage." })}
        aria-label="Photo non téléchargée"
      >
        <DownloadGlyph />
        <span>Photo</span>
      </button>
    );
  }
  return (
    <button className="att" onClick={() => go(`#/view/media:${media}`)} aria-label={caption ?? "Ouvrir la photo"}>
      <img src={url(media)} alt={caption ?? "Photo"} loading="lazy" onError={() => setBroken(true)} />
    </button>
  );
}

function Attachments({ m, wa }: { m: MsgItem; wa?: boolean }) {
  return (
    <>
      {(m.att ?? []).map((a, i) =>
        a.type === "image" && !a.item ? <MsgPhoto key={i} media={a.media} caption={a.caption} wa={wa} /> : <AttachmentView key={i} a={a} />,
      )}
    </>
  );
}

function LinkCard({ l, wa }: { l: NonNullable<MsgItem["link"]>; wa?: boolean }) {
  const { media } = useGame();
  const [broken, setBroken] = useState(false);
  return (
    <span className={`lk${wa ? " wa" : ""}`}>
      {l.media && !broken ? <img src={media(l.media)} alt="" loading="lazy" onError={() => setBroken(true)} /> : <span className="lk-art" aria-hidden>{l.site.charAt(0)}</span>}
      <span className="lk-txt">
        <b>{typo(l.title)}</b>
        {l.desc && <span>{typo(l.desc)}</span>}
        <small>{l.site}</small>
      </span>
    </span>
  );
}

function PollCard({ p, wa }: { p: NonNullable<MsgItem["poll"]>; wa?: boolean }) {
  const total = p.options.reduce((a, o) => a + o.votes, 0) || 1;
  return (
    <span className={`poll${wa ? " wa" : ""}`}>
      <b>{typo(p.q)}</b>
      <small>Choisissez une réponse</small>
      {p.options.map((o) => (
        <span key={o.label} className={`poll-o${o.mine ? " mine" : ""}`}>
          <i aria-hidden>{o.mine ? "✓" : ""}</i>
          <span className="poll-l">{typo(o.label)}</span>
          <span className="poll-n num">{o.votes}</span>
          <span className="poll-bar" aria-hidden><span style={{ width: `${(o.votes / total) * 100}%` }} /></span>
        </span>
      ))}
      <span className="poll-see">Voir les votes</span>
    </span>
  );
}

function Quote({ id, list, wa }: { id: string; list: ConvItem[]; wa?: boolean }) {
  const q = list.find((x) => x.id === id);
  if (!q || q.kind !== "msg") return null;
  const who = q.from === "me" ? "Vous" : q.from;
  return (
    <span className={`qt-quote${wa ? " wa" : ""}`} style={wa ? { borderColor: q.from === "me" ? "#06cf9c" : waColor(q.from) } : undefined}>
      <b style={wa ? { color: q.from === "me" ? "#06cf9c" : waColor(q.from) } : undefined}>{who}</b>
      <span>{typo(previewText(q))}</span>
    </span>
  );
}

function InfoSheet({ th, wa, onClose }: { th: Thread; wa: boolean; onClose: () => void }) {
  const { state, act } = useGame();
  const contact = th.contact ? state.contacts.find((c) => c.id === th.contact) : undefined;
  const items = threadItems(state.items, th.id);
  const photos = items.flatMap((m) => (m.kind === "msg" ? (m.att ?? []).filter((a) => a.type === "image").map((a) => (a as { media: string }).media) : []));
  const links = items.filter((m) => m.kind === "msg" && m.link).length;
  const { parts, n } = groupCount(th.members);
  const first = contact?.name.replace(/[^\p{L}\s’'-]/gu, "").trim().split(/\s+/)[0] ?? "";
  const common = contact
    ? state.threads.filter((g) => g.app === th.app && g.group && first && (g.members ?? "").split(/,\s*| et /).some((x) => x.trim() === first || x.trim().startsWith(`${first} `)))
    : [];
  const call = async () => {
    if (!contact) return;
    const r = await act({ type: "call", contact: contact.id });
    if (!r.ok) void sysAlert({ title: "Échec de l’appel", message: r.message });
    else go("#/call");
  };
  const video = () => void sysAlert({ title: "Appel vidéo impossible", message: "La connexion est trop faible pour passer un appel vidéo." });
  const block = async () => {
    const r = await actionSheet({
      title: th.group ? `Quitter « ${th.title} » ?` : `Vous ne recevrez plus d’appels ni de messages de ${th.title}.`,
      actions: [{ id: "ok", label: th.group ? "Quitter le groupe" : "Bloquer ce contact", style: "destructive" }],
    });
    if (r) void sysAlert({ title: "Action impossible", message: "Ce réglage ne peut pas être modifié pour le moment. Réessayez plus tard." });
  };
  const num = contact?.phones[0]?.number ?? "";
  return (
    <div className={`sheet-veil${wa ? " wa" : ""}`} onClick={onClose}>
      <div className={`sheet ${wa ? "wa-sheet" : "im-sheet"}`} role="dialog" aria-label={`Infos : ${th.title}`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-top">
          <span className="grab" aria-hidden />
          <button className="sheet-ok" onClick={onClose}>{wa ? "Fermer" : "OK"}</button>
        </div>
        <div className="sheet-body">
          <div className="sheet-hero">
            <Contact initials={th.initials || "#"} color={th.color} size={96} />
            <h2>{th.title}</h2>
            <p className="num">{th.group ? `Groupe · ${n} membres` : num || (th.noReply ? "Expéditeur professionnel" : contact?.subtitle ?? "")}</p>
          </div>
          {!th.noReply && (
            <div className="sheet-actions">
              {!th.group && contact && <button onClick={call} aria-label="Appeler"><PhoneGlyph />{wa ? "Appel" : "appeler"}</button>}
              <button onClick={video} aria-label="Vidéo"><VideoGlyph />{wa ? "Vidéo" : "vidéo"}</button>
              {!wa && !th.group && contact?.email && <button onClick={() => go("#/gmaille")} aria-label="Mail"><MailGlyph />mail</button>}
              {wa && <button onClick={onClose} aria-label="Rechercher"><SearchGlyph />Rechercher</button>}
            </div>
          )}
          {!th.group && contact && (
            <div className="sheet-group">
              <div className="sheet-row"><span className="k">{wa ? "Infos" : contact.phones[0]?.label ?? "mobile"}</span><span className="v num">{wa ? num : num}</span></div>
              {contact.subtitle && <div className="sheet-row"><span className="k">{wa ? "Note" : "note"}</span><span className="v">{typo(contact.subtitle)}</span></div>}
            </div>
          )}
          <div className="sheet-group">
            <div className="sheet-row"><span className="v">{wa ? "Médias, liens et docs" : "Photos"}</span><span className="k num">{photos.length + (wa ? links : 0)}</span></div>
            {photos.length > 0 && (
              <div className="sheet-grid">
                {photos.slice(-6).reverse().map((p, i) => <MsgPhoto key={p + i} media={p} wa={wa} />)}
              </div>
            )}
            <div className="sheet-row"><span className="v">{wa ? "Notifications" : "Masquer les alertes"}</span><span className="k">{wa ? (th.muted ? "Silencieux" : "Activées") : th.muted ? "Oui" : "Non"}</span></div>
            {wa && <div className="sheet-row"><span className="v">Messages éphémères</span><span className="k">Désactivés</span></div>}
            {wa && <div className="sheet-row"><span className="v">Chiffrement</span><span className="k">De bout en bout</span></div>}
          </div>
          {wa && common.length > 0 && (
            <div className="sheet-group">
              <div className="sheet-row head"><span className="k">{common.length} groupe{common.length > 1 ? "s" : ""} en commun</span></div>
              {common.map((g) => (
                <button key={g.id} className="sheet-row member" onClick={() => { onClose(); go(`#/whatsup/${g.id}`); }}>
                  <Contact initials={g.initials} color={g.color} size={36} />
                  <span className="v">{g.title}<small className="sheet-sub">{g.members}</small></span>
                </button>
              ))}
            </div>
          )}
          {th.group && (
            <div className="sheet-group">
              <div className="sheet-row head"><span className="k">{n} membres</span></div>
              {parts.map((name, i) => {
                const me = name === "vous";
                const more = /^\d+ autres?$/.test(name);
                return (
                  <div key={name + i} className="sheet-row member">
                    <Contact initials={me ? "M" : more ? "+" : name.charAt(0)} color={me ? "#56b4e9" : more ? "#3a3a3c" : waColor(name)} size={36} />
                    <span className="v" style={{ color: wa && !me && !more ? waColor(name) : undefined }}>{me ? "Vous" : more ? `Voir les ${name}` : name}</span>
                    {i === 0 && <span className="k">Admin</span>}
                  </div>
                );
              })}
            </div>
          )}
          <div className="sheet-group">
            <button className="sheet-row danger" onClick={block}>{th.group ? "Quitter le groupe" : th.noReply ? "Signaler comme indésirable" : `Bloquer ${th.title}`}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ————————————————————————————————— MESSAGES (iMessage)

type ImFilter = "tous" | "connus" | "inconnus" | "nonlus" | "transactions" | "promotions" | "indesirables" | "supprimes";
const IM_FILTERS: [ImFilter, string][] = [
  ["tous", "Tous les messages"],
  ["connus", "Expéditeurs connus"],
  ["inconnus", "Expéditeurs inconnus"],
  ["nonlus", "Messages non lus"],
  ["transactions", "Transactions"],
  ["promotions", "Promotions"],
  ["indesirables", "Indésirables"],
  ["supprimes", "Supprimés récemment"],
];
let imFilterMemo: ImFilter = "tous";

function PersonGlyphAv({ size }: { size: number }) {
  return (
    <span className="av im-anon" style={{ width: size, height: size }} aria-hidden>
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="4.2" fill="currentColor" /><path d="M3.8 21c.9-4.6 4.3-7 8.2-7s7.3 2.4 8.2 7z" fill="currentColor" /></svg>
    </span>
  );
}

function ThreadAvatar({ t, size }: { t: Thread; size: number }) {
  if (!t.contact && !t.group && (t.noReply || t.unknown)) return <PersonGlyphAv size={size} />;
  return <Contact initials={t.initials} color={t.color} size={size} />;
}

function BellSlash() {
  return <svg className="mute-ico" width="13" height="13" viewBox="0 0 24 24" aria-label="Alertes masquées"><path d="M6 17h12l-1.6-2.2V10a4.4 4.4 0 00-8.8 0v4.8zM10 19.5a2 2 0 004 0M4 4l16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** Ligne de liste qu’on balaie vers la gauche pour révéler des actions (iOS). */
function SwipeActions({ children, actions }: { children: ReactNode; actions: { label: string; cls: string; onClick: () => void }[] }) {
  const [dx, setDx] = useState(0);
  const [open, setOpen] = useState(false);
  const start = useRef<{ x: number; y: number; base: number; locked: boolean | null } | null>(null);
  const moved = useRef(false);
  const W = actions.length * 76;
  return (
    <div className="sw">
      <div className="sw-acts" style={{ width: W }} aria-hidden={!open}>
        {actions.map((a) => (
          <button key={a.label} className={a.cls} tabIndex={open ? 0 : -1} onClick={() => { setOpen(false); setDx(0); a.onClick(); }}>{a.label}</button>
        ))}
      </div>
      <div
        className="sw-over"
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, transition: start.current?.locked ? "none" : undefined }}
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY, base: open ? -W : 0, locked: null }; moved.current = false; }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) return;
          const ddx = e.clientX - s.x;
          if (s.locked === null && Math.hypot(ddx, e.clientY - s.y) > 8) s.locked = Math.abs(ddx) > Math.abs(e.clientY - s.y);
          if (s.locked) { moved.current = true; setDx(Math.min(0, Math.max(-W - 30, s.base + ddx))); }
        }}
        onPointerUp={() => {
          const s = start.current;
          start.current = null;
          if (!s?.locked) return;
          const o = dx < -W / 2;
          setOpen(o);
          setDx(o ? -W : 0);
        }}
        onPointerCancel={() => { start.current = null; setDx(open ? -W : 0); }}
        onClickCapture={(e) => {
          if (moved.current || open) {
            e.stopPropagation();
            e.preventDefault();
            moved.current = false;
            if (open) { setOpen(false); setDx(0); }
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

function ImList() {
  const { state, seen } = useGame();
  const [q, setQ] = useState("");
  const [small, setSmall] = useState(false);
  const [compose, setCompose] = useState(false);
  const [filter, setFilterState] = useState<ImFilter>(imFilterMemo);
  const setFilter = (f: ImFilter) => {
    imFilterMemo = f;
    setFilterState(f);
  };
  const [prefs, setPrefs] = useListPrefs("messages");
  const base = (state.unlockedAt ?? 0) + 1500;
  const needle = q.trim().toLowerCase();
  const sorted = state.threads
    .filter((t) => t.app === "messages")
    .map((t) => {
      const list = threadItems(state.items, t.id);
      return { t, list, last: lastShown(list), unread: unreadIn(state.items, t.id, seen[t.id] ?? 0, base), muted: !!(t.muted || prefs.muted[t.id]) };
    })
    .sort((a, b) => atKey(b.last?.at ?? "") - atKey(a.last?.at ?? "") || (b.last?.t ?? 0) - (a.last?.t ?? 0));
  // Pas de réordonnancement sous le doigt (un message qui arrive ne déplace pas la ligne visée).
  const rows = useStableOrder(sorted, (r) => r.t.id);
  const inFilter = (r: (typeof rows)[number]) => {
    if (filter === "supprimes") return !!prefs.deleted[r.t.id];
    if (prefs.deleted[r.t.id]) return false;
    switch (filter) {
      case "connus": return !!r.t.contact;
      case "inconnus": return !r.t.contact && r.t.filter !== "indesirables";
      case "nonlus": return r.unread > 0;
      case "transactions": return r.t.filter === "transactions";
      case "promotions": return r.t.filter === "promotions";
      case "indesirables": return r.t.filter === "indesirables";
      default: return r.t.filter !== "indesirables";
    }
  };
  const shown = rows.filter(inFilter);
  const matches = needle ? rows.filter((r) => !prefs.deleted[r.t.id] && (r.t.title.toLowerCase().includes(needle) || r.list.some((m) => previewText(m).toLowerCase().includes(needle)))) : shown;
  const withPins = !needle && (filter === "tous" || filter === "connus");
  const pinned = withPins ? shown.filter((r) => r.t.pinned) : [];
  const others = matches.filter((r) => !withPins || !r.t.pinned);
  const title = filter === "tous" ? "Messages" : IM_FILTERS.find(([f]) => f === filter)?.[1] ?? "Messages";
  const pickFilter = async () => {
    const r = await actionSheet({
      title: "Filtres",
      actions: IM_FILTERS.map(([id, label]) => ({ id, label: id === filter ? `${label} ✓` : label, bold: id === filter })),
    });
    if (r) setFilter(r as ImFilter);
  };
  const remove = async (t: Thread) => {
    const r = await actionSheet({
      message: "Cette conversation sera supprimée de tous vos appareils. Vous pourrez la récupérer pendant 30 jours.",
      actions: [{ id: "del", label: "Supprimer", style: "destructive" }],
    });
    if (r) setPrefs((p) => ({ ...p, deleted: { ...p.deleted, [t.id]: true } }));
  };
  const restore = async (t: Thread) => {
    const r = await actionSheet({ title: t.title, actions: [{ id: "back", label: "Récupérer" }] });
    if (r) setPrefs((p) => ({ ...p, deleted: { ...p.deleted, [t.id]: false } }));
  };
  return (
    <div className="screen im">
      <StatusBar />
      <header className={`im-top${small ? " small" : ""}`}>
        <button className="im-backhome" onClick={pickFilter} aria-label={`Filtres : ${title}`}>Filtres</button>
        <h2 aria-hidden={!small}>{title}</h2>
        <button className="im-icon" onClick={() => setCompose(true)} aria-label="Nouveau message"><ComposeGlyph /></button>
      </header>
      <div className="scroll" onScroll={(e) => setSmall((e.target as HTMLElement).scrollTop > 34)} style={{ paddingBottom: 110 }}>
        <h1 className="im-large">{title}</h1>
        <form className="im-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <SearchGlyph />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher dans Messages" />
          {q ? <button type="button" onClick={() => setQ("")} aria-label="Effacer la recherche">✕</button> : <MicGlyph />}
        </form>
        {filter === "supprimes" && <p className="im-note">Les conversations restent ici 30 jours avant d’être supprimées définitivement.</p>}
        {pinned.length > 0 && (
          <div className="im-pins">
            {pinned.map(({ t, last, unread }) => (
              <button key={t.id} className="im-pin" onClick={() => go(`#/messages/${t.id}`)} aria-label={`${t.title}, épinglée${unread ? `, ${unread} non lus` : ""}`}>
                {unread > 0 && last && <span className="im-pin-peek">{typo(previewText(last))}</span>}
                <span className="im-pin-av">
                  <ThreadAvatar t={t} size={74} />
                  {unread > 0 && <i className="im-dot" aria-hidden />}
                </span>
                <span className="im-pin-name">{t.title}</span>
              </button>
            ))}
          </div>
        )}
        <div className="im-rows">
          {others.map(({ t, last, unread, muted }) => (
            <SwipeActions
              key={t.id}
              actions={
                filter === "supprimes"
                  ? [{ label: "Récupérer", cls: "sw-blue", onClick: () => void restore(t) }]
                  : [
                      { label: muted ? "Alertes" : "Masquer", cls: "sw-purple", onClick: () => setPrefs((p) => ({ ...p, muted: { ...p.muted, [t.id]: !muted } })) },
                      { label: "Supprimer", cls: "sw-red", onClick: () => void remove(t) },
                    ]
              }
            >
              <button className="im-row" onClick={() => (filter === "supprimes" ? void restore(t) : go(`#/messages/${t.id}`))} aria-label={`${t.title}${unread ? `, ${unread} non lus` : ""}`}>
                <span className="im-unread">{unread > 0 && <i className={`im-dot${muted ? " muted" : ""}`} aria-hidden />}</span>
                <ThreadAvatar t={t} size={46} />
                <span className="im-row-main">
                  <span className="im-row-top">
                    <b>{t.title}</b>
                    {muted && <BellSlash />}
                    <span className="im-row-time num">{listTime(last?.at)} <Chevron dir="right" /></span>
                  </span>
                  <span className="im-row-prev">{typo(previewText(last))}</span>
                </span>
              </button>
            </SwipeActions>
          ))}
          {!others.length && !pinned.length && <p className="empty">{needle ? "Aucun résultat." : "Aucune conversation."}</p>}
        </div>
      </div>
      {compose && <NewMessageSheet app="messages" onClose={() => setCompose(false)} />}
    </div>
  );
}

function ModifyBtn({ cls, wa }: { cls: string; wa?: boolean }) {
  const { state, markSeen } = useGame();
  const more = async () => {
    const r = await actionSheet({
      actions: [
        { id: "read", label: "Tout marquer comme lu" },
        { id: "settings", label: "Réglages" },
      ],
    });
    if (r === "read") {
      for (const t of state.threads.filter((x) => x.app === (wa ? "whatsup" : "messages"))) {
        const list = threadItems(state.items, t.id);
        markSeen(t.id, (list[list.length - 1]?.t ?? 0) + 1);
      }
      hud({ icon: "check", text: "Tout est lu" });
    }
    if (r === "settings") go("#/reglages");
  };
  return (
    <button className={cls} onClick={more} aria-label={wa ? "Plus d’options" : "Modifier"}>
      {wa ? <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><circle cx="5" cy="12" r="2" fill="currentColor" /><circle cx="12" cy="12" r="2" fill="currentColor" /><circle cx="19" cy="12" r="2" fill="currentColor" /></svg> : "Modifier"}
    </button>
  );
}

function NewMessageSheet({ app, onClose }: { app: "messages" | "whatsup"; onClose: () => void }) {
  const { state } = useGame();
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  // Tout le répertoire (iOS propose les contacts, pas seulement les fils existants).
  const people = state.contacts
    .filter((c) => (app === "whatsup" ? c.whatsup : true) && c.name.toLowerCase().includes(needle))
    .sort((a, b) => a.name.replace(/[^\p{L}]/gu, "").localeCompare(b.name.replace(/[^\p{L}]/gu, ""), "fr"));
  const open = (cid: string) => {
    const th = state.threads.find((t) => t.app === app && t.contact === cid);
    onClose();
    if (th) go(`#/${app}/${th.id}`);
    else void sysAlert({ title: "Nouvelle conversation", message: "Impossible de démarrer une nouvelle conversation pour le moment. Réessayez plus tard." });
  };
  return (
    <div className={`sheet-veil${app === "whatsup" ? " wa" : ""}`} onClick={onClose}>
      <div className={`sheet ${app === "whatsup" ? "wa-sheet" : "im-sheet"}`} role="dialog" aria-label="Nouveau message" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-top">
          <span className="grab" aria-hidden />
          <b className="sheet-title">{app === "whatsup" ? "Nouvelle discussion" : "Nouveau message"}</b>
          <button className="sheet-ok" onClick={onClose}>Annuler</button>
        </div>
        <label className="sheet-to">
          <span>À :</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus aria-label="Destinataire" />
        </label>
        <div className="sheet-body">
          <div className="sheet-group">
            {people.map((c) => (
              <button key={c.id} className="sheet-row member" onClick={() => open(c.id)}>
                <Contact initials={c.initials} color={c.color} size={36} />
                <span className="v">{c.name}<small className="sheet-sub num">{c.phones[0]?.label} {c.phones[0]?.number}</small></span>
              </button>
            ))}
            {!people.length && <p className="empty">Aucun contact.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function ImConversation({ threadId }: { threadId: string }) {
  const { state, markSeen, now } = useGame();
  useTicker(2000);
  const th = state.threads.find((t) => t.id === threadId);
  const list = useMemo(() => threadItems(state.items, threadId), [state.items, threadId]);
  const endRef = useRef<HTMLDivElement>(null);
  const last = list[list.length - 1];
  const [taps, setTap] = useTapbacks();
  const [menu, setMenu] = useState<MsgItem | null>(null);
  const [info, setInfo] = useState(false);
  const [drag, setDrag] = useState(0);
  const dragStart = useRef<number | null>(null);
  const unreadElse = useUnreadElsewhere("messages", threadId);
  useView(`thread:${threadId}`);
  useEffect(() => {
    markSeen(threadId, (last?.t ?? 0) + 1);
  }, [threadId, last?.t, markSeen]);
  const typing = state.typing.includes(threadId);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [list.length, typing]);

  if (!th) return <Missing app="messages" />;
  const rows = buildRows(list, th, 60);
  const lastMine = last && last.kind === "msg" && last.from === "me" && !last.system ? last : null;
  const readT = lastMine && readsFast(threadId) && (typing || now() - lastMine.t > 3500);

  return (
    <div className={`screen im${th.sms ? " sms" : ""}`}>
      <StatusBar />
      <header className="im-chead">
        <button className="im-back" onClick={() => back("#/messages")} aria-label={`Retour aux conversations${unreadElse ? `, ${unreadElse} non lues` : ""}`}>
          <Chevron />
          {unreadElse > 0 && <span className="im-backcount num">{unreadElse}</span>}
        </button>
        <button className="im-who" onClick={() => setInfo(true)} aria-label={`Fiche de ${th.title}`}>
          <ThreadAvatar t={th} size={50} />
          <span>{th.title} <Chevron dir="right" /></span>
        </button>
        {th.noReply ? <span /> : <button className="im-icon" onClick={() => void sysAlert({ title: "Appel vidéo impossible", message: "La connexion est trop faible pour passer un appel vidéo." })} aria-label="Appel vidéo"><VideoGlyph size={26} /></button>}
      </header>
      <div
        className="scroll im-scroll"
        onPointerDown={(e) => (dragStart.current = e.clientX)}
        onPointerMove={(e) => {
          if (dragStart.current === null) return;
          // Butée à −72 px : l’heure (12 px de marge à droite) est alors entière, même « 23:59 ».
          const d = Math.min(0, Math.max(-72, e.clientX - dragStart.current));
          if (d < -6) setDrag(d);
        }}
        onPointerUp={() => { dragStart.current = null; setDrag(0); }}
        onPointerLeave={() => { dragStart.current = null; setDrag(0); }}
        onPointerCancel={() => { dragStart.current = null; setDrag(0); }}
      >
        <div className="im-conv" aria-live="polite" style={{ transform: drag ? `translateX(${drag}px)` : undefined }}>
          <p className="im-kind">{th.sms ? "Message texte · SMS" : "iMessage"}</p>
          {rows.map((r) => (
            <ImRow key={r.m.id} r={r} th={th} list={list} react={taps[r.m.id]} onMenu={() => setMenu(r.m)} />
          ))}
          {lastMine && !th.sms && (
            <p className="im-receipt">{readT ? <><b>Lu</b> {readLabel(lastMine.at)}</> : "Distribué"}</p>
          )}
          {typing && (
            <div className="im-line in">
              <div className="im-typing" aria-label={`${th.title} est en train d’écrire`}><i /><i /><i /></div>
            </div>
          )}
          {!th.contact && !th.group && !th.noReply && (
            <p className="im-unknown">
              Cet expéditeur ne figure pas dans votre liste de contacts.
              <button onClick={() => void actionSheet({ message: "Les informations de l’expéditeur et ce message seront envoyés à votre opérateur.", actions: [{ id: "junk", label: "Signaler comme indésirable", style: "destructive" }] })}>Signaler comme indésirable</button>
            </p>
          )}
          <div ref={endRef} />
        </div>
      </div>
      {th.noReply ? (
        <p className="im-noreply">L’expéditeur ne prend pas en charge les réponses.</p>
      ) : (
        <ImComposer threadId={threadId} placeholder={th.sms ? "Message texte · SMS" : "iMessage"} />
      )}
      {menu && <ReactOverlay m={menu} wa={false} out={menu.from === "me"} current={taps[menu.id]} onPick={(e) => setTap(menu.id, e)} onClose={() => setMenu(null)} />}
      {info && <InfoSheet th={th} wa={false} onClose={() => setInfo(false)} />}
    </div>
  );
}

/** Réactions à afficher sur une bulle : celles d’autrui (contenu) et la mienne (appui long). */
function allReactions(m: MsgItem, mine?: string) {
  const r = (m.reactions ?? []).map((x) => x.emoji);
  if (mine) r.push(mine);
  return r;
}

function ImRow({ r, th, list, react, onMenu }: { r: Row; th: Thread; list: ConvItem[]; react?: string; onMenu: () => void }) {
  const lp = useLongPress(onMenu);
  const { m, out, pos } = r;
  const tail = pos === "single" || pos === "last";
  const w = parseAt(m.at);
  const sep = r.sep && <p className="im-sep"><b>{cap(r.sep.split("|")[0])}</b> {r.sep.split("|")[1]}</p>;
  if (m.system) {
    return <>{sep}<p className="im-system">{typo(m.system)}</p></>;
  }
  const reacts = allReactions(m, react);
  const hasText = !!m.text && !m.voice;
  const big = m.big && hasText;
  const bubbleCls = `im-b ${out ? "out" : "in"} ${pos}${tail ? " tail" : ""}${m.voice ? " voice" : ""}${th.sms && out ? " sms" : ""}${big ? " big" : ""}`;
  return (
    <>
      {sep}
      {out && m.by && (pos === "single" || pos === "first") && <SentBy id={m.by} />}
      {th.group && !out && (pos === "single" || pos === "first") && <span className="im-name">{m.from}</span>}
      <div className={`im-line ${out ? "out" : "in"} ${pos}${reacts.length ? " reacted" : ""}`} {...lp}>
        {m.replyTo && <Quote id={m.replyTo} list={list} />}
        {m.deleted ? (
          <div className={`im-b ${out ? "out" : "in"} single deleted`}>{m.deleted === "me" ? "Vous avez annulé l’envoi d’un message" : "Ce message a été supprimé"}</div>
        ) : (
          <>
            {(m.att?.length ?? 0) > 0 && (
              <div className="im-atts">
                <Attachments m={m} />
              </div>
            )}
            {m.link && <div className={`im-link ${out ? "out" : "in"}`}><LinkCard l={m.link} /></div>}
            {(hasText || m.voice) && (
              <div className={bubbleCls}>
                {m.voice ? <VoiceBubble m={m} wa={false} out={out} th={th} /> : typo(m.text)}
                {reacts.length > 0 && <span className={`im-tap ${out ? "out" : "in"}`} aria-label={`Réactions ${reacts.join(" ")}`}>{reacts.slice(-2).join("")}</span>}
              </div>
            )}
            {!hasText && !m.voice && reacts.length > 0 && <span className={`im-tap ${out ? "out" : "in"} solo`}>{reacts.join("")}</span>}
            {m.edited && <span className="im-edited">Modifié</span>}
            {m.failed && <span className="im-failed">Non distribué</span>}
          </>
        )}
        <span className="im-swipetime num" aria-hidden>{w.hm}</span>
      </div>
    </>
  );
}

function useComposeFocus() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const h = () => ref.current?.focus();
    window.addEventListener("afw:compose-focus", h);
    return () => window.removeEventListener("afw:compose-focus", h);
  }, []);
  return ref;
}

const noAttachment = async (wa?: boolean) => {
  const r = await actionSheet({
    actions: wa
      ? [{ id: "doc", label: "Document" }, { id: "photo", label: "Photos et vidéos" }, { id: "cam", label: "Appareil photo" }, { id: "pos", label: "Position" }, { id: "contact", label: "Contact" }, { id: "poll", label: "Sondage" }]
      : [{ id: "cam", label: "Appareil photo" }, { id: "photo", label: "Photos" }, { id: "sticker", label: "Autocollants" }, { id: "audio", label: "Audio" }, { id: "pos", label: "Position" }],
  });
  if (r) void sysAlert({ title: "Envoi impossible", message: "Il n’y a pas assez d’espace de stockage sur ce jPhone pour joindre un fichier." });
};

function ImComposer({ threadId, placeholder }: { threadId: string; placeholder: string }) {
  const { state, act } = useGame();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useComposeFocus();
  const sugg = state.suggestions[threadId] ?? [];
  const send = async (t: string, choice?: string) => {
    if ((!t.trim() && !choice) || busy) return;
    setBusy(true);
    const r = await act({ type: "say", thread: threadId, text: t, choice });
    setBusy(false);
    if (!r.ok) hud({ icon: "info", text: r.message });
    else if (!choice) setText("");
  };
  return (
    <div className="im-cwrap">
      <form className="im-compose" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <button type="button" className="im-plus" aria-label="Apps et pièces jointes" onClick={() => void noAttachment()}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
        </button>
        <div className="im-field">
          <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={`Message (${placeholder})`} maxLength={200} autoComplete="off" autoCorrect="off" enterKeyHint="send" />
          {text.trim() ? (
            <button className="im-send" type="submit" disabled={busy} aria-label="Envoyer">
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><path d="M12 20V5M5.5 11.5L12 5l6.5 6.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          ) : (
            <span className="im-mic" aria-hidden><MicGlyph /></span>
          )}
        </div>
      </form>
      {sugg.length > 0 && <QuickType options={sugg} busy={busy} onPick={(o) => send(o.label, o.id)} />}
    </div>
  );
}

/* L’aide de l’avocat se demande en un toucher, juste sous le champ : en partie à l’aveugle, deux
   aides sont parties sur un toucher destiné au champ. Elle passe donc par une feuille d’actions
   (« Demander », « Annuler »), sans coût ni pénalité de plus. */
async function confirmHint(): Promise<boolean> {
  const r = await actionSheet({
    title: "Demander un indice ?",
    message: "Maître Lacombe-Fontaine vous répondra dans la conversation.",
    actions: [{ id: "ask", label: "Demander un indice" }],
  });
  return r === "ask";
}

function QuickType({ options, busy, onPick, wa }: { options: { id: string; label: string }[]; busy: boolean; onPick: (o: { id: string; label: string }) => void; wa?: boolean }) {
  const pick = async (o: { id: string; label: string }) => {
    if (o.id === "hint" && !(await confirmHint())) return;
    onPick(o);
  };
  return (
    <div className={`qt${wa ? " wa" : ""}${options.length > 2 ? " many" : ""}`} role="group" aria-label="Réponses suggérées">
      {options.map((o) => (
        <button key={o.id} disabled={busy} onClick={() => void pick(o)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Missing({ app }: { app: "messages" | "whatsup" }) {
  return (
    <div className={`screen ${app === "whatsup" ? "wa" : "im"}`}>
      <StatusBar />
      <header className="im-chead">
        <button className="im-back" onClick={() => back(`#/${app}`)} aria-label="Retour"><Chevron /></button>
        <span />
        <span />
      </header>
      <p className="empty">Cette conversation n’existe pas encore.</p>
    </div>
  );
}

// ————————————————————————————————— WHATSUP (WhatsApp)

// Épinglées, archivées et en sourdine : données du fil (server/scenario/world.ts), plus les
// réglages locaux du joueur (masquer les alertes).
let waTabMemo: "actus" | "appels" | "communautes" | "discussions" = "discussions";
let waArchMemo = false;

function useWaThreads() {
  const { state, seen } = useGame();
  const [prefs] = useListPrefs("whatsup");
  const base = (state.unlockedAt ?? 0) + 1500;
  const sorted = state.threads
    .filter((t) => t.app === "whatsup")
    .map((t) => {
      const list = threadItems(state.items, t.id);
      return { t, list, last: lastShown(list), unread: unreadIn(state.items, t.id, seen[t.id] ?? 0, base), muted: !!(t.muted || prefs.muted[t.id]) };
    })
    .sort((a, b) => {
      const pa = a.t.pinned ? 0 : 1;
      const pb = b.t.pinned ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return atKey(b.last?.at ?? "") - atKey(a.last?.at ?? "") || (b.last?.t ?? 0) - (a.last?.t ?? 0);
    });
  return useStableOrder(sorted, (r) => r.t.id);
}

function WaHome() {
  const [tab, setTabState] = useState(waTabMemo);
  const setTab = (t: typeof tab) => {
    waTabMemo = t;
    setTabState(t);
  };
  const rows = useWaThreads();
  const unreadChats = rows.filter((r) => r.unread > 0 && !r.t.archived).length;
  const { state } = useGame();
  const missedCalls = state.callLog.filter((l) => l.app === "whatsup" && l.missed && dayOf(parseFictionDate(l.at ?? "") ?? { m: -1e9, timed: false }) >= -1).length;
  return (
    <div className="screen wa">
      <StatusBar />
      {tab === "discussions" ? <WaChats rows={rows} /> : tab === "actus" ? <WaUpdates /> : tab === "appels" ? <WaCalls /> : <WaCommunities />}
      <nav className="wa-tabs" role="tablist" aria-label="Onglets WhatsUp">
        {(
          [
            ["actus", "Actus", <UpdatesGlyph key="a" />],
            ["appels", "Appels", <PhoneGlyph key="b" size={24} />],
            ["communautes", "Communautés", <CommGlyph key="c" />],
            ["discussions", "Discussions", <ChatsGlyph key="d" />],
          ] as [typeof tab, string, ReactNode][]
        ).map(([id, label, icon]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            <span className="wa-tabico">
              {icon}
              {id === "discussions" && unreadChats > 0 && <b className="wa-badge num">{unreadChats}</b>}
              {id === "appels" && missedCalls > 0 && <b className="wa-badge red num">{missedCalls}</b>}
              {id === "actus" && <i className="wa-tabdot" aria-hidden />}
            </span>
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function UpdatesGlyph() {
  return <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="10 3.4" /><circle cx="12" cy="12" r="4" fill="currentColor" /></svg>;
}
function CommGlyph() {
  return <svg width="26" height="24" viewBox="0 0 26 24" aria-hidden><circle cx="13" cy="8" r="3.6" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="5.5" cy="10" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="20.5" cy="10" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M6.5 19.5c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M1 18c.3-2.2 1.7-3.6 3.8-3.9M25 18c-.3-2.2-1.7-3.6-3.8-3.9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
}
function ChatsGlyph() {
  return <svg width="26" height="24" viewBox="0 0 26 24" aria-hidden><path d="M10 3.5c-4.7 0-8 2.9-8 6.6 0 2 1 3.8 2.7 5L4 18.3l3.4-1.7c.8.2 1.7.3 2.6.3 4.7 0 8-2.9 8-6.7S14.7 3.5 10 3.5z" fill="currentColor" /><path d="M20 8.5c2.5 1 4 3 4 5.3 0 1.6-.7 3-1.9 4.1l.7 2.6-2.8-1.4c-.7.2-1.4.3-2.2.3-2 0-3.8-.6-5-1.7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
}
function CameraGlyph() {
  return <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M4 7.5h3l1.6-2.2h6.8L17 7.5h3a1.5 1.5 0 011.5 1.5v9A1.5 1.5 0 0120 19.5H4A1.5 1.5 0 012.5 18V9A1.5 1.5 0 014 7.5z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /><circle cx="12" cy="13.2" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.9" /></svg>;
}
function ArchiveGlyph() {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><rect x="3" y="4" width="18" height="4.5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.9" /><path d="M5 8.5v10A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5v-10M9.5 12.5h5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>;
}
function PinGlyph() {
  return <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><path d="M14.5 3l6.5 6.5-2.6.9-3.6 3.6.4 4.6-1.8 1.8-4.1-4.1L4.5 21 3 19.5l4.8-4.8-4.1-4.1 1.8-1.8 4.6.4 3.6-3.6z" fill="currentColor" /></svg>;
}

function Ticks({ state }: { state: "sent" | "delivered" | "read" }) {
  if (state === "sent") return <svg className="wa-tick" width="14" height="11" viewBox="0 0 16 11" aria-label="Envoyé"><path d="M1.5 6l3.5 3.5L13 1.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  return (
    <svg className={`wa-tick${state === "read" ? " read" : ""}`} width="17" height="11" viewBox="0 0 19 11" aria-label={state === "read" ? "Lu" : "Distribué"}>
      <path d="M1 6l3.5 3.5L12.5 1.5M7.5 8.5l1 1L16.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function tickState(m: MsgItem, threadId: string, now: number, typing: boolean): "sent" | "delivered" | "read" {
  const age = now - m.t;
  if (m.t > 0 && age < 900) return "sent";
  if (!readsFast(threadId)) return "delivered";
  if (typing || age > 3500 || m.t <= 0) return "read";
  return "delivered";
}

function WaChats({ rows }: { rows: ReturnType<typeof useWaThreads> }) {
  const { now, state } = useGame();
  const [filter, setFilter] = useState<"all" | "unread" | "fav" | "groups">("all");
  const [q, setQ] = useState("");
  const [arch, setArchState] = useState(waArchMemo);
  const [small, setSmall] = useState(false);
  const [compose, setCompose] = useState(false);
  const [, setPrefs] = useListPrefs("whatsup");
  const setArch = (v: boolean) => {
    waArchMemo = v;
    setArchState(v);
  };
  const needle = q.trim().toLowerCase();
  const fav = (th: Thread) => !!th.pinned || !!state.contacts.find((c) => c.id === th.contact)?.favorite;
  const archived = rows.filter((r) => r.t.archived);
  const unreadCount = rows.filter((r) => r.unread > 0 && !r.t.archived).length;
  const shown = (arch ? archived : rows.filter((r) => !r.t.archived))
    .filter((r) => (filter === "unread" ? r.unread > 0 : filter === "groups" ? r.t.group : filter === "fav" ? fav(r.t) : true))
    .filter((r) => !needle || r.t.title.toLowerCase().includes(needle));
  // Recherche façon WhatsApp : les discussions dont le nom correspond, puis chaque message qui
  // contient le mot ; toucher un message ouvre la discussion sur ce message (bible : énigme 6).
  const found = needle && !arch
    ? rows.flatMap(({ t: th, list }) =>
        list
          .filter((m): m is MsgItem => m.kind === "msg" && !m.system && !m.deleted && !!m.text && m.text.toLowerCase().includes(needle))
          .map((m) => ({ th, m })),
      ).sort((a, b) => atKey(b.m.at) - atKey(a.m.at) || b.m.t - a.m.t).slice(0, 40)
    : [];
  const t = now();
  return (
    <>
      <header className={`wa-top${small || arch ? " small" : ""}`}>
        {arch ? (
          <button className="wa-link" onClick={() => setArch(false)} aria-label="Retour aux discussions"><Chevron /> Discussions</button>
        ) : (
          <ModifyBtn cls="wa-round dots" wa />
        )}
        <h2 aria-hidden={!small && !arch}>{arch ? "Archivées" : "Discussions"}</h2>
        {!arch ? (
          <span className="wa-topr">
            <button className="wa-round" aria-label="Appareil photo" onClick={() => void sysAlert({ title: "Appareil photo indisponible", message: "Il n’y a pas assez d’espace de stockage sur ce jPhone pour prendre une photo." })}><CameraGlyph /></button>
            <button className="wa-round green" aria-label="Nouvelle discussion" onClick={() => setCompose(true)}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg>
            </button>
          </span>
        ) : <span />}
      </header>
      <div className="scroll" onScroll={(e) => setSmall((e.target as HTMLElement).scrollTop > 30)} style={{ paddingBottom: 150 }}>
        {!arch && <h1 className="wa-large">Discussions</h1>}
        {!arch && (
          <form className="wa-search" role="search" onSubmit={(e) => e.preventDefault()}>
            <SearchGlyph />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Demander à l’IA ou rechercher" aria-label="Rechercher dans WhatsUp" />
          </form>
        )}
        {!arch && (
          <div className="wa-chips" role="tablist" aria-label="Filtres">
            {(
              [
                ["all", "Toutes"],
                ["unread", unreadCount ? `Non lues ${unreadCount}` : "Non lues"],
                ["fav", "Favoris"],
                ["groups", "Groupes"],
              ] as [typeof filter, string][]
            ).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={filter === id} onClick={() => setFilter(id)}>{label}</button>
            ))}
          </div>
        )}
        {!arch && archived.length > 0 && filter === "all" && !needle && (
          <button className="wa-archrow" onClick={() => setArch(true)}>
            <span className="wa-archico"><ArchiveGlyph /></span>
            <span className="grow">Archivées</span>
            <span className="num wa-archn">{archived.filter((r) => r.unread > 0).length || archived.length}</span>
          </button>
        )}
        {arch && <p className="wa-archnote">Ces discussions restent archivées même quand de nouveaux messages arrivent.</p>}
        <div className="wa-rows">
          {shown.map(({ t: th, last, unread, muted }) => {
            const mine = last?.kind === "msg" && last.from === "me" && !last.call;
            return (
              <SwipeActions
                key={th.id}
                actions={[
                  { label: muted ? "Son" : "Silence", cls: "sw-gray", onClick: () => setPrefs((p) => ({ ...p, muted: { ...p.muted, [th.id]: !muted } })) },
                  { label: arch ? "Désarchiver" : "Archiver", cls: "sw-blue", onClick: () => void sysAlert({ title: "Archivage indisponible", message: "Réessayez quand la connexion sera meilleure." }) },
                ]}
              >
                <button className="wa-row" onClick={() => go(`#/whatsup/${th.id}`)} aria-label={`${th.title}${unread ? `, ${unread} non lus` : ""}`}>
                  <Contact initials={th.initials} color={th.color} size={52} />
                  <span className="wa-row-main">
                    <span className="wa-row-top">
                      <b>{th.title}</b>
                      <span className={`num wa-row-time${unread && !muted ? " new" : ""}`}>{listTime(last?.at)}</span>
                    </span>
                    <span className="wa-row-bot">
                      <span className="wa-row-prev">
                        {state.typing.includes(th.id) ? (
                          <em className="wa-typingtxt">écrit…</em>
                        ) : (
                          <>
                            {mine && last?.kind === "msg" && <Ticks state={tickState(last, th.id, t, false)} />}
                            {typo(previewText(last, th.group))}
                          </>
                        )}
                      </span>
                      {muted && <BellSlash />}
                      {unread > 0 ? <b className={`wa-count num${muted ? " muted" : ""}`}>{unread}</b> : th.pinned && !arch ? <span className="wa-pin" aria-label="Épinglée"><PinGlyph /></span> : null}
                    </span>
                  </span>
                </button>
              </SwipeActions>
            );
          })}
          {!shown.length && !found.length && <p className="empty">{filter === "unread" ? "Aucune discussion non lue." : "Aucun résultat."}</p>}
        </div>
        {found.length > 0 && (
          <div className="wa-found">
            <h3 className="wa-found-h">Messages</h3>
            {found.map(({ th, m }) => (
              <button key={m.id} className="wa-row wa-hit" onClick={() => go(`#/whatsup/${th.id}/${m.id}`)} aria-label={`Message de ${m.from === "me" ? "vous" : m.from} dans ${th.title}`}>
                <span className="wa-row-main">
                  <span className="wa-row-top">
                    <b>{th.title}</b>
                    <span className="num wa-row-time">{listTime(m.at)}</span>
                  </span>
                  <span className="wa-row-prev wa-hit-txt">{typo(`${m.from === "me" ? "Vous : " : th.group ? `${m.from} : ` : ""}${snippet(m.text ?? "", needle)}`)}</span>
                </span>
              </button>
            ))}
          </div>
        )}
        {!arch && <p className="wa-e2e">🔒 Vos messages personnels sont chiffrés de bout en bout.</p>}
      </div>
      {compose && <NewMessageSheet app="whatsup" onClose={() => setCompose(false)} />}
    </>
  );
}

// Statuts du jour : servis par le serveur (server/scenario/extra/messaging.ts, WA_STATUS).
function StatusThumb({ s }: { s: WaStatus }) {
  const { media } = useGame();
  const [broken, setBroken] = useState(false);
  if (s.media && !broken) return <img className="wa-status-thumb img" src={media(s.media)} alt="" onError={() => setBroken(true)} />;
  return <span className="wa-status-thumb" style={{ background: s.bg }} aria-hidden>{s.text.split(" ").slice(0, 3).join(" ")}</span>;
}

function WaUpdates() {
  const { state, media } = useGame();
  const statuses = state.waStatus ?? [];
  const [open, setOpen] = useState<number | null>(null);
  const s = open !== null ? statuses[open] ?? null : null;
  return (
    <>
      <header className="wa-top small">
        <ModifyBtn cls="wa-round dots" wa />
        <h2>Actus</h2>
        <span />
      </header>
      <div className="scroll" style={{ paddingBottom: 150 }}>
        <h3 className="wa-h3">Statut</h3>
        <div className="wa-status-strip">
          <div className="wa-status mine">
            <span className="wa-ring off"><Contact initials="M" color="#56b4e9" size={60} /><b>+</b></span>
            <span>Ajouter un statut</span>
          </div>
          {statuses.map((x, i) => (
            <button key={x.who} className="wa-status" onClick={() => setOpen(i)} aria-label={`Statut de ${x.who}`}>
              <span className="wa-ring"><StatusThumb s={x} /></span>
              <span>{x.who.replace(/ [^\p{L}]+$/u, "")}</span>
            </button>
          ))}
        </div>
        <h3 className="wa-h3">Chaînes</h3>
        <div className="wa-rows">
          {[
            ["Synergex Officiel", "#0a6cff", "S", "« Être mieux » : le replay du séminaire est disponible (3 h 40).", "Hier"],
            ["La Voix de Valmont", "#d70015", "V", "Pluie toute la journée sur la métropole. Vigilance jaune.", "6:00"],
            ["Recettes de Nonna", "#ff6b35", "N", "La lasagne du samedi : 14 couches. Pas une de moins.", "Hier"],
            ["Chats Qui Jugent", "#8e8e93", "C", "Ce chat a vu ce que vous avez fait. Il ne dira rien. Pour l’instant.", "Jeu."],
          ].map(([n, c, i, p, at]) => (
            <div key={n} className="wa-row static">
              <Contact initials={i} color={c} size={52} />
              <span className="wa-row-main">
                <span className="wa-row-top"><b>{n}</b><span className="num wa-row-time">{at}</span></span>
                <span className="wa-row-bot"><span className="wa-row-prev">{typo(p)}</span></span>
              </span>
            </div>
          ))}
        </div>
      </div>
      {s && (
        <button className="wa-status-full" style={{ background: s.media ? "#000" : s.bg }} onClick={() => setOpen(null)} aria-label="Fermer le statut">
          <span className="wa-status-bar"><i /></span>
          <span className="wa-status-head">{s.who} · {listTime(s.at)}</span>
          {s.media ? (
            <span className="wa-status-media"><img src={media(s.media)} alt="" /><span>{typo(s.text)}</span></span>
          ) : (
            <span className="wa-status-text">{typo(s.text)}</span>
          )}
        </button>
      )}
    </>
  );
}

function WaCalls() {
  const { state, act } = useGame();
  // Historique servi par le serveur (server/scenario/calls.ts) : appels passés par WhatsUp.
  const list = state.callLog
    .filter((l) => l.app === "whatsup")
    .sort((a, b) => dateKey(b.at ?? "") - dateKey(a.at ?? "") || b.t - a.t);
  const call = async (id: string) => {
    const r = await act({ type: "call", contact: id });
    if (!r.ok) void sysAlert({ title: "Échec de l’appel", message: r.message });
    else go("#/call");
  };
  return (
    <>
      <header className="wa-top small">
        <ModifyBtn cls="wa-round dots" wa />
        <h2>Appels</h2>
        <span />
      </header>
      <div className="scroll" style={{ paddingBottom: 150 }}>
        <h1 className="wa-large">Appels</h1>
        <h3 className="wa-h3">Récents</h3>
        <div className="wa-rows">
          {list.map((l) => {
            const ct = state.contacts.find((x) => x.id === l.contact);
            return (
              <button key={l.id} className="wa-row" onClick={() => call(l.contact)} disabled={!!state.call && state.call.state !== "ended"} aria-label={`Rappeler ${l.contactName}`}>
                <Contact initials={ct?.initials ?? l.contactName.charAt(0)} color={ct?.color ?? "#555"} size={46} />
                <span className="wa-row-main">
                  <span className="wa-row-top"><b style={{ color: l.missed ? "#ff453a" : undefined }}>{l.contactName}</b><span className="num wa-row-time">{listTime(l.at)}</span></span>
                  <span className="wa-row-bot">
                    <span className="wa-row-prev">
                      <span className={`wa-calldir${l.missed ? " missed" : ""}`} aria-hidden>{l.direction === "out" ? "↗" : "↙"}</span>
                      {l.missed ? "Manqué" : l.direction === "out" ? "Sortant" : "Entrant"}{l.dur ? ` · ${l.dur}` : ""}
                    </span>
                    <span className="wa-callico" aria-label={l.video ? "Appel vidéo" : "Appel vocal"}>{l.video ? <VideoGlyph size={20} /> : <PhoneGlyph size={18} />}</span>
                  </span>
                </span>
              </button>
            );
          })}
          {!list.length && <p className="empty">Aucun appel récent.</p>}
        </div>
        <p className="wa-e2e">🔒 Vos appels personnels sont chiffrés de bout en bout.</p>
      </div>
    </>
  );
}

function WaCommunities() {
  return (
    <>
      <header className="wa-top small">
        <ModifyBtn cls="wa-round dots" wa />
        <h2>Communautés</h2>
        <span />
      </header>
      <div className="scroll wa-comm" style={{ paddingBottom: 150 }}>
        <div className="wa-comm-art" aria-hidden><CommGlyph /></div>
        <h3>Restez connecté avec une communauté</h3>
        <p>Les communautés rassemblent les membres dans des groupes thématiques et facilitent la réception des annonces des administrateurs. Toutes les communautés auxquelles vous êtes ajouté s’afficheront ici.</p>
        <button className="wa-commbtn" onClick={() => void sysAlert({ title: "Nouvelle communauté", message: "Impossible de créer une communauté pour le moment. Réessayez plus tard." })}>Nouvelle communauté</button>
      </div>
    </>
  );
}

function lastSeen(list: ConvItem[], th: Thread, typing: boolean, now: number) {
  if (typing) return "écrit…";
  if (th.group) return th.members ?? "";
  const inc = [...list].reverse().find((m) => m.kind === "msg" && m.from !== "me" && !m.system) as MsgItem | undefined;
  if (inc && now - inc.t < 60_000 && inc.t > 0 && inc.t > (list[0]?.t ?? 0)) return "en ligne";
  if (!inc) return "";
  const w = parseAt(inc.at);
  if (!w.hm) return `vu ${w.dayLabel}`;
  if (w.day === 0) return `vu aujourd’hui à ${w.hm}`;
  if (w.day === -1) return `vu hier à ${w.hm}`;
  if (w.day >= -6) return `vu ${w.dayLabel} à ${w.hm}`;
  return `vu le ${fmtList(inc.at)}`;
}

/** Extrait centré sur le mot cherché, comme les résultats de recherche de WhatsApp. */
function snippet(text: string, needle: string) {
  const i = text.toLowerCase().indexOf(needle);
  if (i < 28) return text;
  return `…${text.slice(text.lastIndexOf(" ", i - 18) + 1)}`;
}

function WaConversation({ threadId, focus }: { threadId: string; focus?: string }) {
  const { state, markSeen, now, act } = useGame();
  useTicker(2000);
  const th = state.threads.find((t) => t.id === threadId);
  const list = useMemo(() => threadItems(state.items, threadId), [state.items, threadId]);
  const endRef = useRef<HTMLDivElement>(null);
  const last = list[list.length - 1];
  const [taps, setTap] = useTapbacks();
  const [menu, setMenu] = useState<MsgItem | null>(null);
  const [info, setInfo] = useState(false);
  const unreadElse = useUnreadElsewhere("whatsup", threadId);
  useView(`thread:${threadId}`);
  useEffect(() => {
    markSeen(threadId, (last?.t ?? 0) + 1);
  }, [threadId, last?.t, markSeen]);
  const typing = state.typing.includes(threadId);
  // Ouverte depuis un résultat de recherche : on se place sur le message et on le surligne un
  // instant (recherche de Messages d’iOS) ; sinon, en bas du fil comme d’habitude.
  const [hl, setHl] = useState<string | null>(null);
  const focused = useRef<string | null>(null);
  useEffect(() => {
    if (focus && focused.current !== focus) {
      const el = document.querySelector(`[data-mid="${CSS.escape(focus)}"]`);
      if (el) {
        focused.current = focus;
        el.scrollIntoView({ block: "center" });
        setHl(focus);
        return;
      }
    }
    if (!focus) endRef.current?.scrollIntoView({ block: "end" });
  }, [list.length, typing, focus]);
  useEffect(() => {
    if (!hl) return;
    const tm = setTimeout(() => setHl(null), 2000);
    return () => clearTimeout(tm);
  }, [hl]);
  if (!th) return <Missing app="whatsup" />;
  const rows = buildRows(list, th, 100000);
  const t = now();
  const contact = th?.contact ? state.contacts.find((c) => c.id === th.contact) : undefined;
  const call = async () => {
    if (!contact) {
      const { n } = groupCount(th.members);
      void sysAlert({ title: "Appel de groupe", message: n > 32 ? `Les appels de groupe sont limités à 32 participants. Ce groupe compte ${n} membres.` : "La connexion est trop faible pour un appel de groupe." });
      return;
    }
    const r = await act({ type: "call", contact: contact.id });
    if (!r.ok) void sysAlert({ title: "Échec de l’appel", message: r.message });
    else go("#/call");
  };
  const sub = lastSeen(list, th, typing, t);
  return (
    <div className="screen wa wa-chat">
      <StatusBar />
      <header className="wa-chead">
        <button className="wa-back" onClick={() => back("#/whatsup")} aria-label={`Retour aux discussions${unreadElse ? `, ${unreadElse} non lues` : ""}`}>
          <Chevron />
          {unreadElse > 0 && <span className="num">{unreadElse}</span>}
        </button>
        <button className="wa-who" onClick={() => setInfo(true)} aria-label={`Infos : ${th.title}`}>
          <Contact initials={th.initials} color={th.color} size={36} />
          <span className="wa-who-txt">
            <b>{th.title}</b>
            <span className={typing ? "typing" : ""}>{sub || "touchez ici pour les infos"}</span>
          </span>
        </button>
        <span className="wa-cicons">
          <button onClick={() => void sysAlert({ title: "Appel vidéo impossible", message: "La connexion est trop faible pour passer un appel vidéo." })} aria-label="Appel vidéo"><VideoGlyph /></button>
          <button onClick={call} aria-label="Appel vocal"><PhoneGlyph /></button>
        </span>
      </header>
      <div className="scroll wa-wall">
        <div className="wa-conv" aria-live="polite">
          <p className="wa-sys">🔒 Les messages et les appels sont chiffrés de bout en bout. Personne en dehors de cette discussion, pas même WhatsUp, ne peut les lire ou les écouter.</p>
          {rows.map((r) => (
            <WaRow key={r.m.id} r={r} th={th} list={list} react={taps[r.m.id]} hl={hl === r.m.id} onMenu={() => setMenu(r.m)} ticks={r.out ? tickState(r.m, threadId, t, typing) : undefined} />
          ))}
          {typing && (
            <div className="wa-line in">
              <div className="wa-b in single first-tail wa-typing" aria-label={`${th.title} écrit…`}><i /><i /><i /></div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>
      <WaComposer threadId={threadId} />
      {menu && <ReactOverlay m={menu} wa out={menu.from === "me"} current={taps[menu.id]} onPick={(e) => setTap(menu.id, e)} onClose={() => setMenu(null)} />}
      {info && <InfoSheet th={th} wa onClose={() => setInfo(false)} />}
    </div>
  );
}

function WaRow({ r, th, list, react, hl, onMenu, ticks }: { r: Row; th: Thread; list: ConvItem[]; react?: string; hl?: boolean; onMenu: () => void; ticks?: "sent" | "delivered" | "read" }) {
  const lp = useLongPress(onMenu);
  const { m, out, pos } = r;
  const firstOfRun = pos === "single" || pos === "first";
  const w = parseAt(m.at);
  const day = r.day && <p className="wa-day"><span>{r.day === "Aujourd’hui" || r.day === "Hier" ? r.day : r.day.charAt(0).toUpperCase() + r.day.slice(1)}</span></p>;
  if (m.system) {
    return <>{day}<p className="wa-day sys"><span>{typo(m.system)}</span></p></>;
  }
  const reacts = allReactions(m, react);
  if (m.call) {
    const c = m.call;
    const missed = !!c.missed;
    return (
      <>
        {day}
        <div className={`wa-line ${out ? "out" : "in"} single`} {...lp}>
          <div className={`wa-b ${out ? "out" : "in"} single first-tail wa-callb`}>
            <span className={`wa-callic${missed ? " missed" : ""}`} aria-hidden>{c.video ? <VideoGlyph size={20} /> : <PhoneGlyph size={18} />}</span>
            <span className="wa-calltxt">
              <b>{missed ? (c.video ? "Appel vidéo manqué" : "Appel vocal manqué") : c.video ? "Appel vidéo" : "Appel vocal"}</b>
              <small>{missed ? "Touchez pour rappeler" : c.dur ?? ""}</small>
            </span>
            <span className="wa-meta num">{w.hm}</span>
          </div>
        </div>
      </>
    );
  }
  const big = m.big && !!m.text;
  return (
    <>
      {day}
      <div className={`wa-line ${out ? "out" : "in"} ${pos}${reacts.length ? " reacted" : ""}${hl ? " hl" : ""}`} data-mid={m.id} {...lp}>
        <div className={`wa-b ${out ? "out" : "in"} ${pos}${firstOfRun ? " first-tail" : ""}${m.voice ? " voice" : ""}${big ? " big" : ""}${m.deleted ? " deleted" : ""}`}>
          {out && m.by && firstOfRun && <SentBy id={m.by} wa />}
          {th.group && !out && firstOfRun && <span className="wa-name" style={{ color: waColor(m.from) }}>{m.from}</span>}
          {m.deleted ? (
            <span className="wa-text del"><Sym name="block" size={15} /> {m.deleted === "me" ? "Vous avez supprimé ce message." : "Ce message a été supprimé."}</span>
          ) : (
            <>
              {m.forwarded && <span className="wa-fwd">↪︎ {m.forwarded === 5 ? "Transféré plusieurs fois" : "Transféré"}</span>}
              {m.replyTo && <Quote id={m.replyTo} list={list} wa />}
              {(m.att?.length ?? 0) > 0 && <div className="wa-att"><Attachments m={m} wa /></div>}
              {m.link && <LinkCard l={m.link} wa />}
              {m.poll && <PollCard p={m.poll} wa />}
              {m.voice ? <VoiceBubble m={m} wa out={out} th={th} /> : m.text && <span className="wa-text">{typo(m.text)}</span>}
            </>
          )}
          <span className="wa-meta num">
            {m.edited && <span className="wa-edited">Modifié</span>}
            {w.hm || m.at}
            {ticks && !m.deleted && <Ticks state={ticks} />}
          </span>
          {reacts.length > 0 && <span className="wa-react" aria-label={`Réactions ${reacts.join(" ")}`}>{[...new Set(reacts)].join("")}{reacts.length > 1 ? <small className="num"> {reacts.length}</small> : null}</span>}
        </div>
      </div>
    </>
  );
}

function WaComposer({ threadId }: { threadId: string }) {
  const { state, act } = useGame();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useComposeFocus();
  const sugg = state.suggestions[threadId] ?? [];
  const send = async (t: string, choice?: string) => {
    if ((!t.trim() && !choice) || busy) return;
    setBusy(true);
    const r = await act({ type: "say", thread: threadId, text: t, choice });
    setBusy(false);
    if (!r.ok) hud({ icon: "info", text: r.message });
    else if (!choice) setText("");
  };
  return (
    <div className="wa-cwrap">
      {sugg.length > 0 && <QuickType wa options={sugg} busy={busy} onPick={(o) => send(o.label, o.id)} />}
      <form className="wa-compose" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <button type="button" className="wa-cbtn" aria-label="Joindre" onClick={() => void noAttachment(true)}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
        <div className="wa-field">
          <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Message" aria-label="Message" maxLength={200} autoComplete="off" autoCorrect="off" enterKeyHint="send" />
          <span className="wa-sticker" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24"><path d="M4 12a8 8 0 0113.7-5.6A8 8 0 0120 12c0 .7-.1 1.4-.3 2L14 19.7c-.6.2-1.3.3-2 .3a8 8 0 01-8-8z" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M20 13.5c-3.5 0-6.5 2.5-6.5 6.3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
          </span>
        </div>
        {text.trim() ? (
          <button className="wa-send" type="submit" disabled={busy} aria-label="Envoyer">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M4 12l16-8-6 16-2.5-6.5z" fill="currentColor" /></svg>
          </button>
        ) : (
          <>
            <button type="button" className="wa-cbtn" aria-label="Appareil photo" onClick={() => void sysAlert({ title: "Appareil photo indisponible", message: "Il n’y a pas assez d’espace de stockage sur ce jPhone pour prendre une photo." })}><CameraGlyph /></button>
            <button type="button" className="wa-cbtn" aria-label="Message vocal" onClick={() => hud({ icon: "mic", text: "Maintenez pour enregistrer, relâchez pour envoyer" })}><MicGlyph /></button>
          </>
        )}
      </form>
    </div>
  );
}
