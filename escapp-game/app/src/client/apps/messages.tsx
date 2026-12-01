"use client";

import "./messages.css";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Item, MsgItem, RequestItem, Thread } from "@/shared/types";
import { playerById, useGame, useTicker, useView } from "../game";
import { back, go } from "../router";
import { Contact, StatusBar } from "../ui/common";
import { AttachmentView } from "../ui/media";
import { dateKey, dayOf, fmtDayChip, fmtList, fmtTime, parseFictionDate, sepParts } from "@/shared/fiction-date";
const CONTACT_OF_THREAD: Record<string, string> = {
  "t-maman": "maman",
  "t-avocat": "avocat",
  "t-luca": "luca",
  "t-josette": "josette",
  "t-spam": "spam",
  "w-camille": "camille",
  "w-jojo": "jojo",
  "w-gaetan": "gaetan",
  "w-nadege": "nadege",
  "w-disco": "jojo",
  "w-synergies": "nadege",
};

function phoneOf(id: string) {
  return (
    {
      maman: "06 18 44 27 91",
      avocat: "01 84 80 22 16",
      luca: "03 20 44 18 02",
      josette: "03 20 91 44 07",
      camille: "06 51 77 02 14",
      jojo: "06 42 20 08 45",
      gaetan: "06 87 22 41 09",
      nadege: "01 76 22 09 18",
    } as Record<string, string>
  )[id] ?? "";
}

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

export function unreadIn(items: Record<string, Item>, thread: string, seenT: number, base: number) {
  return threadItems(items, thread).filter((m) => m.t > Math.max(seenT, base) && !(m.kind === "msg" && m.from === "me")).length;
}

export function MessagesApp({ app, thread }: { app: "messages" | "whatsup"; thread?: string }) {
  if (app === "whatsup") return thread ? <WaConversation threadId={thread} /> : <WaHome />;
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
  const who = m.from === "me" ? "" : group ? `${m.from} : ` : "";
  if (m.voice) return `${who}🎤 Message vocal (${m.voice.duration})`;
  if (m.text) return who + m.text;
  const a = m.att?.[0];
  if (!a) return "";
  return who + (a.type === "image" ? "📷 Photo" : a.type === "video" ? "🎥 Vidéo" : a.type === "doc" ? "📄 Document" : a.type === "article" ? "🔗 Lien" : "📎 Pièce jointe");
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
  let prev: { w: When; from: string; by?: string } | null = null;
  msgs.forEach((m, i) => {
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
    const sameRun = !!prev && !sep && prev.from === m.from && prev.by === m.by && minutes - pmin <= 3;
    rows.push({ m, out, pos: sameRun ? "last" : "single", sep, day });
    if (sameRun) {
      const p = rows[i - 1];
      p.pos = p.pos === "single" ? "first" : p.pos === "last" ? "mid" : p.pos;
    }
    prev = { w, from: m.from, by: m.by };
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate]);

  const toggle = () => {
    markSeen(`voice:${id}`);
    if (playing) {
      audio.current?.pause();
      stopSim();
      setPlaying(false);
      return;
    }
    if (missing) {
      startSim();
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
        setMissing(true);
        audio.current = null;
        startSim();
      };
      audio.current = a;
    }
    const a = audio.current;
    a.playbackRate = rate;
    a.play()
      .then(() => setPlaying(true))
      .catch(() => {
        if (audio.current === a && a.error) {
          setMissing(true);
          startSim();
        }
      });
  };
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
  if (wa) {
    return (
      <div className="wa-voice">
        <div className="wa-vrow">
          <button className="wa-vplay" onClick={v.toggle} aria-label={v.playing ? "Pause" : `Écouter le message vocal de ${m.from} (${m.voice!.duration})`}>
            {v.playing ? <PauseGlyph /> : <PlayGlyph />}
          </button>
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
function BubbleGlyph() {
  return <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M12 4C6.8 4 3 7.3 3 11.3c0 2.3 1.3 4.3 3.3 5.6L5.5 20l3.6-1.9c.9.2 1.9.3 2.9.3 5.2 0 9-3.3 9-7.3S17.2 4 12 4z" fill="currentColor" /></svg>;
}

// ————————————————————————————————— Réactions (appui long), communes aux deux applis

const IM_TAPBACKS = ["❤️", "👍", "👎", "😂", "‼️", "❓"];
const WA_REACTS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

function ReactOverlay({ m, wa, out, current, onPick, onClose }: { m: MsgItem; wa: boolean; out: boolean; current?: string; onPick: (e: string) => void; onClose: () => void }) {
  const { toast } = useGame();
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
          <button onClick={() => { onClose(); toast({ text: "Répondre : écris ta réponse en bas du fil.", tone: "info" }); }}>Répondre <span aria-hidden>↩︎</span></button>
          <button
            onClick={() => {
              try {
                void navigator.clipboard?.writeText(text);
              } catch {
                /* rien */
              }
              onClose();
              toast({ text: "Copié", tone: "ok" });
            }}
          >
            Copier <span aria-hidden>⧉</span>
          </button>
          {wa && <button onClick={() => { onClose(); toast({ text: "Message ajouté aux favoris ⭐", tone: "ok" }); }}>Favori <span aria-hidden>☆</span></button>}
        </div>
      </div>
    </div>
  );
}

// ————————————————————————————————— Fiche contact / infos (feuille)

function InfoSheet({ th, wa, onClose }: { th: Thread; wa: boolean; onClose: () => void }) {
  const { state, act, toast } = useGame();
  const cid = CONTACT_OF_THREAD[th.id];
  const contact = state.contacts.find((c) => c.id === cid);
  const items = threadItems(state.items, th.id);
  const mediaCount = items.reduce((a, m) => a + (m.kind === "msg" ? m.att?.length ?? 0 : 0), 0);
  const members = (th.members ?? "").split(/,\s*| et /).filter(Boolean);
  const call = async () => {
    if (!contact?.callable) {
      toast({ text: `${th.title} : appel impossible pour l’instant.`, tone: "info" });
      return;
    }
    const r = await act({ type: "call", contact: contact.id });
    if (!r.ok) toast({ text: r.message, tone: "info" });
    else go("#/call");
  };
  const num = cid ? phoneOf(cid) : "";
  return (
    <div className={`sheet-veil${wa ? " wa" : ""}`} onClick={onClose}>
      <div className={`sheet ${wa ? "wa-sheet" : "im-sheet"}`} role="dialog" aria-label={`Infos : ${th.title}`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-top">
          <span className="grab" aria-hidden />
          <button className="sheet-ok" onClick={onClose}>{wa ? "Fermer" : "OK"}</button>
        </div>
        <div className="sheet-body">
          <div className="sheet-hero">
            <Contact initials={th.initials} color={th.color} size={96} />
            <h2>{th.title}</h2>
            <p>{th.group ? `Groupe · ${members.length > 3 ? "87" : members.length} membres` : num || contact?.subtitle || ""}</p>
          </div>
          <div className="sheet-actions">
            {!th.group && <button onClick={call} aria-label="Appeler"><PhoneGlyph />{wa ? "Appel" : "appeler"}</button>}
            <button onClick={() => toast({ text: "La caméra de la cellule est éteinte. Heureusement.", tone: "info" })} aria-label="Vidéo"><VideoGlyph />Vidéo</button>
            {!wa && !th.group && <button onClick={onClose} aria-label="Message"><BubbleGlyph />message</button>}
            {!wa && !th.group && <button onClick={() => go("#/gmaille")} aria-label="Mail"><MailGlyph />mail</button>}
            {wa && <button onClick={onClose} aria-label="Rechercher"><SearchGlyph />Rechercher</button>}
          </div>
          {!th.group && contact && (
            <div className="sheet-group">
              <div className="sheet-row"><span className="k">{wa ? "Infos" : "mobile"}</span><span className="v">{wa ? infoLine(th.id) : num}</span></div>
              {!wa && <div className="sheet-row"><span className="k">note</span><span className="v">{contact.subtitle}</span></div>}
            </div>
          )}
          <div className="sheet-group">
            <div className="sheet-row"><span className="v">{wa ? "Médias, liens et docs" : "Photos et pièces jointes"}</span><span className="k num">{mediaCount}</span></div>
            <div className="sheet-row"><span className="v">{wa ? "Messages éphémères" : "Masquer les alertes"}</span><span className="k">{wa ? "Désactivés" : "Non"}</span></div>
            {wa && <div className="sheet-row"><span className="v">Chiffrement</span><span className="k">De bout en bout</span></div>}
          </div>
          {th.group && (
            <div className="sheet-group">
              <div className="sheet-row head"><span className="k">{members.length > 3 ? "87 membres" : `${members.length} membres`}</span></div>
              {members.map((n, i) => {
                const name = n.trim();
                const me = name === "vous";
                return (
                  <div key={name + i} className="sheet-row member">
                    <Contact initials={me ? "M" : name.replace(/^\d+ autres?$/, "+").charAt(0)} color={me ? "#56b4e9" : waColor(name)} size={36} />
                    <span className="v" style={{ color: wa && !me ? waColor(name) : undefined }}>{me ? "Vous" : name}</span>
                    {i === 0 && <span className="k">Admin</span>}
                  </div>
                );
              })}
            </div>
          )}
          <div className="sheet-group">
            <button className="sheet-row danger" onClick={() => toast({ text: "Bloquer ? Pas maintenant : tu as besoin de tout le monde.", tone: "info" })}>{th.group ? "Quitter le groupe" : `Bloquer ${th.title}`}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function infoLine(threadId: string) {
  return (
    {
      "w-camille": "De garde 🏥 Ne pas déranger sauf chat",
      "w-jojo": "Je pirate tout sauf les cœurs 💻🕺",
      "w-gaetan": "Écartement HO, 1/87e. 🚂",
      "w-nadege": "Les badges ne poussent pas sur les arbres.",
    } as Record<string, string>
  )[threadId] ?? "Disponible";
}

// ————————————————————————————————— MESSAGES (iMessage)

const IM_PINNED = ["t-maman", "t-josette"];

function ImList() {
  const { state, seen } = useGame();
  const [q, setQ] = useState("");
  const [small, setSmall] = useState(false);
  const [compose, setCompose] = useState(false);
  const base = (state.unlockedAt ?? 0) + 1500;
  const needle = q.trim().toLowerCase();
  const rows = state.threads
    .filter((t) => t.app === "messages")
    .map((t) => {
      const list = threadItems(state.items, t.id);
      return { t, list, last: list[list.length - 1], unread: unreadIn(state.items, t.id, seen[t.id] ?? 0, base) };
    })
    .sort((a, b) => atKey(b.last?.at ?? "") - atKey(a.last?.at ?? "") || (b.last?.t ?? 0) - (a.last?.t ?? 0));
  const matches = needle ? rows.filter(({ t, list }) => t.title.toLowerCase().includes(needle) || list.some((m) => previewText(m).toLowerCase().includes(needle))) : rows;
  const pinned = needle ? [] : rows.filter((r) => IM_PINNED.includes(r.t.id));
  const others = matches.filter((r) => needle || !IM_PINNED.includes(r.t.id));
  return (
    <div className="screen im">
      <StatusBar />
      <header className={`im-top${small ? " small" : ""}`}>
        <ModifyBtn cls="im-backhome" />
        <h2 aria-hidden={!small}>Messages</h2>
        <button className="im-icon" onClick={() => setCompose(true)} aria-label="Nouveau message"><ComposeGlyph /></button>
      </header>
      <div className="scroll" onScroll={(e) => setSmall((e.target as HTMLElement).scrollTop > 34)} style={{ paddingBottom: 110 }}>
        <h1 className="im-large">Messages</h1>
        <form className="im-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <SearchGlyph />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher dans Messages" />
          {q ? <button type="button" onClick={() => setQ("")} aria-label="Effacer la recherche">✕</button> : <MicGlyph />}
        </form>
        {pinned.length > 0 && (
          <div className="im-pins">
            {pinned.map(({ t, last, unread }) => (
              <button key={t.id} className="im-pin" onClick={() => go(`#/messages/${t.id}`)} aria-label={`${t.title}, épinglée${unread ? `, ${unread} non lus` : ""}`}>
                {unread > 0 && last && <span className="im-pin-peek">{previewText(last)}</span>}
                <span className="im-pin-av">
                  <Contact initials={t.initials} color={t.color} size={74} />
                  {unread > 0 && <i className="im-dot" aria-hidden />}
                </span>
                <span className="im-pin-name">{t.title}</span>
              </button>
            ))}
          </div>
        )}
        <div className="im-rows">
          {others.map(({ t, last, unread }) => (
            <button key={t.id} className="im-row" onClick={() => go(`#/messages/${t.id}`)} aria-label={`${t.title}${unread ? `, ${unread} non lus` : ""}`}>
              <span className="im-unread">{unread > 0 && <i className="im-dot" aria-hidden />}</span>
              <Contact initials={t.initials} color={t.color} size={46} />
              <span className="im-row-main">
                <span className="im-row-top">
                  <b>{t.title}</b>
                  <span className="im-row-time num">{listTime(last?.at)} <Chevron dir="right" /></span>
                </span>
                <span className="im-row-prev">{previewText(last)}</span>
              </span>
            </button>
          ))}
          {!others.length && <p className="empty">{needle ? "Aucun résultat." : "Aucune conversation."}</p>}
        </div>
      </div>
      {compose && <NewMessageSheet app="messages" onClose={() => setCompose(false)} />}
    </div>
  );
}

function ModifyBtn({ cls, wa }: { cls: string; wa?: boolean }) {
  const { toast } = useGame();
  return (
    <button className={cls} onClick={() => toast({ text: "Rien à modifier : chaque message est une pièce à conviction.", tone: "info" })} aria-label={wa ? "Plus d’options" : "Modifier"}>
      {wa ? <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><circle cx="5" cy="12" r="2" fill="currentColor" /><circle cx="12" cy="12" r="2" fill="currentColor" /><circle cx="19" cy="12" r="2" fill="currentColor" /></svg> : "Modifier"}
    </button>
  );
}

function NewMessageSheet({ app, onClose }: { app: "messages" | "whatsup"; onClose: () => void }) {
  const { state } = useGame();
  const [q, setQ] = useState("");
  const list = state.threads.filter((t) => t.app === app && !t.group && t.title.toLowerCase().includes(q.toLowerCase()));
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
            {list.map((t) => (
              <button key={t.id} className="sheet-row member" onClick={() => { onClose(); go(`#/${app}/${t.id}`); }}>
                <Contact initials={t.initials} color={t.color} size={36} />
                <span className="v">{t.title}</span>
              </button>
            ))}
            {!list.length && <p className="empty">Personne de ce nom dans le répertoire. Max ne connaît pas grand monde.</p>}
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
  const lastMine = last && last.kind === "msg" && last.from === "me" ? last : null;
  const readT = lastMine && readsFast(threadId) && (typing || now() - lastMine.t > 3500);

  return (
    <div className="screen im">
      <StatusBar />
      <header className="im-chead">
        <button className="im-back" onClick={() => back("#/messages")} aria-label={`Retour aux conversations${unreadElse ? `, ${unreadElse} non lues` : ""}`}>
          <Chevron />
          {unreadElse > 0 && <span className="im-backcount num">{unreadElse}</span>}
        </button>
        <button className="im-who" onClick={() => setInfo(true)} aria-label={`Fiche de ${th.title}`}>
          <Contact initials={th.initials} color={th.color} size={50} />
          <span>{th.title} <Chevron dir="right" /></span>
        </button>
        <button className="im-icon" onClick={() => setInfo(true)} aria-label="Vidéo"><VideoGlyph size={26} /></button>
      </header>
      <div
        className="scroll im-scroll"
        onPointerDown={(e) => (dragStart.current = e.clientX)}
        onPointerMove={(e) => {
          if (dragStart.current === null) return;
          const d = Math.min(0, Math.max(-64, e.clientX - dragStart.current));
          if (d < -6) setDrag(d);
        }}
        onPointerUp={() => { dragStart.current = null; setDrag(0); }}
        onPointerLeave={() => { dragStart.current = null; setDrag(0); }}
      >
        <div className="im-conv" aria-live="polite" style={{ transform: drag ? `translateX(${drag}px)` : undefined }}>
          {rows.map((r) => (
            <ImRow key={r.m.id} r={r} th={th} react={taps[r.m.id]} onMenu={() => setMenu(r.m)} />
          ))}
          {lastMine && (
            <p className="im-receipt">{readT ? <><b>Lu</b> à {lastMine.at}</> : "Distribué"}</p>
          )}
          {typing && (
            <div className="im-line in">
              <div className="im-typing" aria-label={`${th.title} est en train d’écrire`}><i /><i /><i /></div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>
      <ImComposer threadId={threadId} placeholder={threadId === "t-avocat" || threadId === "t-spam" ? "SMS" : "Message"} />
      {menu && <ReactOverlay m={menu} wa={false} out={menu.from === "me"} current={taps[menu.id]} onPick={(e) => setTap(menu.id, e)} onClose={() => setMenu(null)} />}
      {info && <InfoSheet th={th} wa={false} onClose={() => setInfo(false)} />}
    </div>
  );
}

function ImRow({ r, th, react, onMenu }: { r: Row; th: Thread; react?: string; onMenu: () => void }) {
  const lp = useLongPress(onMenu);
  const { m, out, pos } = r;
  const tail = pos === "single" || pos === "last";
  const hasText = !!m.text && !m.voice;
  const atts = m.att ?? [];
  const w = parseAt(m.at);
  return (
    <>
      {r.sep && <p className="im-sep"><b>{cap(r.sep.split("|")[0])}</b> {r.sep.split("|")[1]}</p>}
      {out && m.by && (pos === "single" || pos === "first") && <SentBy id={m.by} />}
      {th.group && !out && (pos === "single" || pos === "first") && <span className="im-name">{m.from}</span>}
      <div className={`im-line ${out ? "out" : "in"} ${pos}`} {...lp}>
        {atts.length > 0 && (
          <div className="im-atts">
            {atts.map((a, i) => <AttachmentView key={i} a={a} />)}
          </div>
        )}
        {(hasText || m.voice) && (
          <div className={`im-b ${out ? "out" : "in"} ${pos}${tail ? " tail" : ""}${m.voice ? " voice" : ""}`}>
            {m.voice ? <VoiceBubble m={m} wa={false} out={out} th={th} /> : m.text}
            {react && <span className={`im-tap ${out ? "out" : "in"}`} aria-label={`Réaction ${react}`}>{react}</span>}
          </div>
        )}
        {!hasText && !m.voice && react && <span className={`im-tap ${out ? "out" : "in"} solo`}>{react}</span>}
        <span className="im-swipetime num" aria-hidden>{w.hm}</span>
      </div>
    </>
  );
}

function ImComposer({ threadId, placeholder }: { threadId: string; placeholder: string }) {
  const { state, act, toast } = useGame();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const sugg = state.suggestions[threadId] ?? [];
  const send = async (t: string, choice?: string) => {
    if ((!t.trim() && !choice) || busy) return;
    setBusy(true);
    const r = await act({ type: "say", thread: threadId, text: t, choice });
    setBusy(false);
    if (!r.ok) toast({ text: r.message, tone: "info" });
    else if (!choice) setText("");
  };
  return (
    <div className="im-cwrap">
      <form className="im-compose" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <button type="button" className="im-plus" aria-label="Apps et pièces jointes" onClick={() => toast({ text: "Photos, autocollants, le nuage… rien de tout ça en cellule.", tone: "info" })}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
        </button>
        <div className="im-field">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={`Message (${placeholder})`} maxLength={200} autoComplete="off" autoCorrect="off" enterKeyHint="send" />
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

function QuickType({ options, busy, onPick, wa }: { options: { id: string; label: string }[]; busy: boolean; onPick: (o: { id: string; label: string }) => void; wa?: boolean }) {
  return (
    <div className={`qt${wa ? " wa" : ""}${options.length > 2 ? " many" : ""}`} role="group" aria-label="Réponses suggérées">
      {options.map((o) => (
        <button key={o.id} disabled={busy} onClick={() => onPick(o)}>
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

const WA_PINNED = ["w-camille", "w-jojo"];
const WA_ARCHIVED = ["w-voisins", "w-nadege"];
let waTabMemo: "actus" | "appels" | "communautes" | "discussions" = "discussions";
let waArchMemo = false;

function useWaThreads() {
  const { state, seen } = useGame();
  const base = (state.unlockedAt ?? 0) + 1500;
  return state.threads
    .filter((t) => t.app === "whatsup")
    .map((t) => {
      const list = threadItems(state.items, t.id);
      return { t, list, last: list[list.length - 1], unread: unreadIn(state.items, t.id, seen[t.id] ?? 0, base) };
    })
    .sort((a, b) => {
      const pa = WA_PINNED.indexOf(a.t.id);
      const pb = WA_PINNED.indexOf(b.t.id);
      if (pa !== pb) return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
      return atKey(b.last?.at ?? "") - atKey(a.last?.at ?? "") || (b.last?.t ?? 0) - (a.last?.t ?? 0);
    });
}

function WaHome() {
  const [tab, setTabState] = useState(waTabMemo);
  const setTab = (t: typeof tab) => {
    waTabMemo = t;
    setTabState(t);
  };
  const rows = useWaThreads();
  const unreadChats = rows.filter((r) => r.unread > 0 && !WA_ARCHIVED.includes(r.t.id)).length;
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
  const setArch = (v: boolean) => {
    waArchMemo = v;
    setArchState(v);
  };
  const needle = q.trim().toLowerCase();
  const archived = rows.filter((r) => WA_ARCHIVED.includes(r.t.id));
  const unreadCount = rows.filter((r) => r.unread > 0 && !WA_ARCHIVED.includes(r.t.id)).length;
  const shown = (arch ? archived : rows.filter((r) => !WA_ARCHIVED.includes(r.t.id)))
    .filter((r) => (filter === "unread" ? r.unread > 0 : filter === "groups" ? r.t.group : filter === "fav" ? WA_PINNED.includes(r.t.id) : true))
    .filter((r) => !needle || r.t.title.toLowerCase().includes(needle) || r.list.some((m) => previewText(m).toLowerCase().includes(needle)));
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
            <button className="wa-round" aria-label="Appareil photo" onClick={() => setCompose(true)}><CameraGlyph /></button>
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
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" aria-label="Rechercher dans WhatsUp" />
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
          {shown.map(({ t: th, last, unread }) => {
            const mine = last?.kind === "msg" && last.from === "me";
            return (
              <button key={th.id} className="wa-row" onClick={() => go(`#/whatsup/${th.id}`)} aria-label={`${th.title}${unread ? `, ${unread} non lus` : ""}`}>
                <Contact initials={th.initials} color={th.color} size={52} />
                <span className="wa-row-main">
                  <span className="wa-row-top">
                    <b>{th.title}</b>
                    <span className={`num wa-row-time${unread ? " new" : ""}`}>{listTime(last?.at)}</span>
                  </span>
                  <span className="wa-row-bot">
                    <span className="wa-row-prev">
                      {state.typing.includes(th.id) ? (
                        <em className="wa-typingtxt">écrit…</em>
                      ) : (
                        <>
                          {mine && last?.kind === "msg" && <Ticks state={tickState(last, th.id, t, false)} />}
                          {previewText(last, th.group)}
                        </>
                      )}
                    </span>
                    {unread > 0 ? <b className="wa-count num">{unread}</b> : WA_PINNED.includes(th.id) && !arch ? <span className="wa-pin" aria-label="Épinglée"><PinGlyph /></span> : null}
                  </span>
                </span>
              </button>
            );
          })}
          {!shown.length && <p className="empty">{filter === "unread" ? "Aucune discussion non lue. Tout est lu, comme le dossier de l’avocat." : "Aucun résultat."}</p>}
        </div>
        {!arch && <p className="wa-e2e">🔒 Vos messages personnels sont chiffrés de bout en bout.</p>}
      </div>
      {compose && <NewMessageSheet app="whatsup" onClose={() => setCompose(false)} />}
    </>
  );
}

const WA_STATUS = [
  { who: "Kelly", color: "#ff9f0a", bg: "#c2185b", text: "Afterwork de l’année 😂😂 Je dis rien mais je dis tout", at: "Hier 23:58" },
  { who: "Steven", color: "#30d158", bg: "#1565c0", text: "Quand la synergie s’arrête, le networking continue 🚀 #mindset", at: "Hier 22:10" },
  { who: "Maman 🙏", color: "#cc79a7", bg: "#6a1b9a", text: "Bon samedi à tous 🌹🙏 Partagez si vous aimez votre fils", at: "6:30" },
  { who: "Jojo le Boss", color: "#ffb340", bg: "#00796b", text: "AMOUREUX 😍 (ne pas me déranger sauf urgence ou lasagnes)", at: "6:41" },
];

function WaUpdates() {
  const [open, setOpen] = useState<number | null>(null);
  const s = open !== null ? WA_STATUS[open] : null;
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
          {WA_STATUS.map((x, i) => (
            <button key={x.who} className="wa-status" onClick={() => setOpen(i)} aria-label={`Statut de ${x.who}`}>
              <span className="wa-ring"><span className="wa-status-thumb" style={{ background: x.bg }}>{x.text.slice(0, 18)}…</span></span>
              <span>{x.who}</span>
            </button>
          ))}
        </div>
        <h3 className="wa-h3">Chaînes</h3>
        <div className="wa-rows">
          {[
            ["Synergex Officiel", "#0a6cff", "S", "« Être mieux » : le replay du séminaire est disponible (3 h 40)."],
            ["La Voix de Valmont", "#d70015", "V", "Pluie toute la journée. Et un rodéo, apparemment."],
            ["Recettes de Nonna", "#ff6b35", "N", "La lasagne du samedi : 14 couches. Pas une de moins."],
          ].map(([n, c, i, p]) => (
            <div key={n} className="wa-row static">
              <Contact initials={i} color={c} size={52} />
              <span className="wa-row-main">
                <span className="wa-row-top"><b>{n}</b><span className="num wa-row-time">Hier</span></span>
                <span className="wa-row-bot"><span className="wa-row-prev">{p}</span></span>
              </span>
            </div>
          ))}
        </div>
      </div>
      {s && (
        <button className="wa-status-full" style={{ background: s.bg }} onClick={() => setOpen(null)} aria-label="Fermer le statut">
          <span className="wa-status-bar"><i /></span>
          <span className="wa-status-head">{s.who} · {listTime(s.at)}</span>
          <span className="wa-status-text">{s.text}</span>
        </button>
      )}
    </>
  );
}

function WaCalls() {
  const { state, act, toast } = useGame();
  const list = [
    { n: "❤️ Camille", c: "camille", missed: true, video: false, at: "2:13", dir: "in" },
    { n: "Jojo le Boss", c: "jojo", missed: false, video: true, at: "Hier 19:14", dir: "out" },
    { n: "Maman 🙏", c: "maman", missed: true, video: true, at: "Hier 21:02", dir: "in" },
    { n: "Gaëtan", c: "gaetan", missed: false, video: false, at: "Mar. 20:30", dir: "in" },
  ];
  const call = async (id: string) => {
    const r = await act({ type: "call", contact: id });
    if (!r.ok) toast({ text: r.message, tone: "info" });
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
        <h3 className="wa-h3">Récents</h3>
        <div className="wa-rows">
          {list.map((l) => {
            const ct = state.contacts.find((x) => x.id === l.c);
            return (
              <button key={l.n + l.at} className="wa-row" onClick={() => call(l.c)} disabled={!!state.call} aria-label={`Rappeler ${l.n}`}>
                <Contact initials={ct?.initials ?? l.n.charAt(0)} color={ct?.color ?? "#555"} size={46} />
                <span className="wa-row-main">
                  <span className="wa-row-top"><b style={{ color: l.missed ? "#ff453a" : undefined }}>{l.n}</b><span className="num wa-row-time">{listTime(l.at)}</span></span>
                  <span className="wa-row-bot"><span className="wa-row-prev">{l.dir === "out" ? "↗" : "↙"} {l.missed ? "Manqué" : l.dir === "out" ? "Sortant" : "Entrant"} · {l.video ? "vidéo" : "vocal"}</span></span>
                </span>
              </button>
            );
          })}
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
        <p>Les communautés rassemblent les membres dans des groupes thématiques. Max en avait créé une, « Anciens de l’école de commerce ». Il était le seul membre.</p>
        <button className="wa-commbtn" onClick={() => go("#/whatsup")}>Créer une communauté</button>
      </div>
    </>
  );
}

function lastSeen(list: ConvItem[], th: Thread, typing: boolean, now: number) {
  if (typing) return "écrit…";
  if (th.group) return th.members ?? "";
  const inc = [...list].reverse().find((m) => m.kind === "msg" && m.from !== "me") as MsgItem | undefined;
  if (inc && now - inc.t < 60_000 && inc.t > 0) return "en ligne";
  if (!inc) return "vu récemment";
  const w = parseAt(inc.at);
  if (w.day === 0) return `vu aujourd’hui à ${w.hm}`;
  if (w.day === -1) return `vu hier à ${w.hm}`;
  return `vu ${w.dayLabel} à ${w.hm}`;
}

function WaConversation({ threadId }: { threadId: string }) {
  const { state, markSeen, now, act, toast } = useGame();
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
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [list.length, typing]);
  if (!th) return <Missing app="whatsup" />;
  const rows = buildRows(list, th, 100000);
  const t = now();
  const cid = CONTACT_OF_THREAD[threadId];
  const contact = state.contacts.find((c) => c.id === cid);
  const call = async () => {
    if (!contact?.callable) {
      toast({ text: th.group ? "Un appel de groupe avec 87 personnes ? Même Steven n’ose pas." : `${th.title} ne peut pas être appelé pour l’instant.`, tone: "info" });
      return;
    }
    const r = await act({ type: "call", contact: contact.id });
    if (!r.ok) toast({ text: r.message, tone: "info" });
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
          <button onClick={() => toast({ text: "Appel vidéo : la cellule n’est pas photogénique.", tone: "info" })} aria-label="Appel vidéo"><VideoGlyph /></button>
          <button onClick={call} aria-label="Appel vocal"><PhoneGlyph /></button>
        </span>
      </header>
      <div className="scroll wa-wall">
        <div className="wa-conv" aria-live="polite">
          <p className="wa-sys">🔒 Les messages et les appels sont chiffrés de bout en bout. Personne en dehors de cette discussion ne peut les lire, pas même Steven pour son LinkedIn.</p>
          {rows.map((r) => (
            <WaRow key={r.m.id} r={r} th={th} react={taps[r.m.id]} onMenu={() => setMenu(r.m)} ticks={r.out ? tickState(r.m, threadId, t, typing) : undefined} />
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

function WaRow({ r, th, react, onMenu, ticks }: { r: Row; th: Thread; react?: string; onMenu: () => void; ticks?: "sent" | "delivered" | "read" }) {
  const lp = useLongPress(onMenu);
  const { m, out, pos } = r;
  const firstOfRun = pos === "single" || pos === "first";
  const w = parseAt(m.at);
  return (
    <>
      {r.day && <p className="wa-day"><span>{r.day === "Aujourd’hui" || r.day === "Hier" ? r.day : r.day.charAt(0).toUpperCase() + r.day.slice(1)}</span></p>}
      <div className={`wa-line ${out ? "out" : "in"} ${pos}${react ? " reacted" : ""}`} {...lp}>
        <div className={`wa-b ${out ? "out" : "in"} ${pos}${firstOfRun ? " first-tail" : ""}${m.voice ? " voice" : ""}`}>
          {out && m.by && firstOfRun && <SentBy id={m.by} wa />}
          {th.group && !out && firstOfRun && <span className="wa-name" style={{ color: waColor(m.from) }}>{m.from}</span>}
          {m.att?.map((a, i) => <div key={i} className="wa-att"><AttachmentView a={a} /></div>)}
          {m.voice ? <VoiceBubble m={m} wa out={out} th={th} /> : m.text && <span className="wa-text">{m.text}</span>}
          <span className="wa-meta num">
            {w.hm || m.at}
            {ticks && <Ticks state={ticks} />}
          </span>
          {react && <span className="wa-react" aria-label={`Réaction ${react}`}>{react}</span>}
        </div>
      </div>
    </>
  );
}

function WaComposer({ threadId }: { threadId: string }) {
  const { state, act, toast } = useGame();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const sugg = state.suggestions[threadId] ?? [];
  const send = async (t: string, choice?: string) => {
    if ((!t.trim() && !choice) || busy) return;
    setBusy(true);
    const r = await act({ type: "say", thread: threadId, text: t, choice });
    setBusy(false);
    if (!r.ok) toast({ text: r.message, tone: "info" });
    else if (!choice) setText("");
  };
  return (
    <div className="wa-cwrap">
      {sugg.length > 0 && <QuickType wa options={sugg} busy={busy} onPick={(o) => send(o.label, o.id)} />}
      <form className="wa-compose" onSubmit={(e) => { e.preventDefault(); void send(text); }}>
        <button type="button" className="wa-cbtn" aria-label="Joindre" onClick={() => toast({ text: "Pièce jointe : la galerie de Max suffit largement comme ça.", tone: "info" })}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        </button>
        <div className="wa-field">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message" aria-label="Message" maxLength={200} autoComplete="off" autoCorrect="off" enterKeyHint="send" />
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
            <button type="button" className="wa-cbtn" aria-label="Appareil photo" onClick={() => toast({ text: "Pas de selfie en garde à vue. Conseil de l’avocat.", tone: "info" })}><CameraGlyph /></button>
            <button type="button" className="wa-cbtn" aria-label="Message vocal" onClick={() => toast({ text: "Maintiens… non, en fait : écris. Les murs ont des oreilles.", tone: "info" })}><MicGlyph /></button>
          </>
        )}
      </form>
    </div>
  );
}
