"use client";

// Visionneuse plein écran façon Photos : balayage horizontal, glisser vers le bas pour fermer,
// pincer ou toucher deux fois pour zoomer, toucher pour masquer les barres, panneau « i ».
import "./viewer.css";
import { useEffect, useRef, useState } from "react";
import type { PhotoItem, VideoItem } from "@/shared/types";
import { useGame } from "../game";
import { Ico } from "./icons";
import { reducedMotion } from "./ios";
import { VideoPlayer } from "./media";
import { Sym } from "./sym";

export type Media = PhotoItem | VideoItem;

export interface MediaMeta {
  day: string; // « Vendredi 27 novembre 2026 »
  time?: string;
  lines: string[];
  place?: string;
}

const favs = new Set<string>();

export function PhotoViewer({ items, index, onIndex, onClose, meta, single }: {
  items: { id: string; src: string; alt: string; video?: VideoItem }[];
  index: number;
  onIndex?: (i: number) => void;
  onClose: () => void;
  meta?: (id: string) => MediaMeta | null;
  single?: boolean;
}) {
  const { toast } = useGame();
  const [chrome, setChrome] = useState(true);
  const [info, setInfo] = useState(false);
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 });
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [anim, setAnim] = useState(false);
  const [, setFavTick] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ x0: number; y0: number; axis: "" | "x" | "y" | "pan" | "pinch"; moved: boolean; t: number } | null>(null);
  const lastTap = useRef<{ t: number; x: number; y: number } | null>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cur = items[index];

  useEffect(() => {
    setZ({ s: 1, x: 0, y: 0 });
    setOff({ x: 0, y: 0 });
  }, [index]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && index < items.length - 1) onIndex?.(index + 1);
      if (e.key === "ArrowLeft" && index > 0) onIndex?.(index - 1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [index, items.length, onClose, onIndex]);

  const W = () => ref.current?.clientWidth ?? 393;
  const settle = () => {
    setAnim(true);
    setTimeout(() => setAnim(false), reducedMotion() ? 0 : 280);
  };

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, video, .vplayer, .pv-info")) return;
    ref.current?.setPointerCapture(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 1) gesture.current = { x0: e.clientX, y0: e.clientY, axis: z.s > 1.02 ? "pan" : "", moved: false, t: Date.now() };
    else if (gesture.current) gesture.current.axis = "pinch";
  };
  const onMove = (e: React.PointerEvent) => {
    const p = pts.current.get(e.pointerId);
    const g = gesture.current;
    if (!p || !g) return;
    if (pts.current.size === 2) {
      const other = [...pts.current.entries()].find(([id]) => id !== e.pointerId)![1];
      const d0 = Math.hypot(p.x - other.x, p.y - other.y);
      const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (d0 > 0) setZ((v) => ({ ...v, s: Math.min(5, Math.max(1, v.s * (d1 / d0))) }));
      g.moved = true;
    } else {
      const dx = e.clientX - g.x0;
      const dy = e.clientY - g.y0;
      if (!g.axis && Math.hypot(dx, dy) > 8) g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : dy > 0 ? "y" : "x";
      if (Math.hypot(dx, dy) > 8) g.moved = true;
      if (g.axis === "pan") setZ((v) => ({ ...v, x: v.x + (e.clientX - p.x), y: v.y + (e.clientY - p.y) }));
      else if (g.axis === "x" && !single) setOff({ x: dx, y: 0 });
      else if (g.axis === "y") setOff({ x: 0, y: Math.max(0, dy) });
    }
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onUp = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g || pts.current.size > 0) return;
    gesture.current = null;
    if (!g.moved) {
      // toucher simple ou double
      const now = Date.now();
      if (lastTap.current && now - lastTap.current.t < 300) {
        if (tapTimer.current) clearTimeout(tapTimer.current);
        lastTap.current = null;
        const b = ref.current!.getBoundingClientRect();
        settle();
        if (z.s > 1.02) setZ({ s: 1, x: 0, y: 0 });
        else setZ({ s: 2.5, x: -(e.clientX - b.left - b.width / 2) * 1.5, y: -(e.clientY - b.top - b.height / 2) * 1.5 });
        return;
      }
      lastTap.current = { t: now, x: e.clientX, y: e.clientY };
      tapTimer.current = setTimeout(() => setChrome((c) => !c), 300);
      return;
    }
    if (g.axis === "x") {
      const w = W();
      settle();
      if (off.x < -w / 4 && index < items.length - 1) onIndex?.(index + 1);
      else if (off.x > w / 4 && index > 0) onIndex?.(index - 1);
      setOff({ x: 0, y: 0 });
    } else if (g.axis === "y") {
      if (off.y > 110) onClose();
      else {
        settle();
        setOff({ x: 0, y: 0 });
      }
    } else if (g.axis === "pinch" || g.axis === "pan") {
      if (z.s < 1.05) {
        settle();
        setZ({ s: 1, x: 0, y: 0 });
      }
    }
  };

  const fade = Math.max(0, 1 - off.y / 400);
  const m = meta?.(cur?.id ?? "");
  const fav = cur ? favs.has(cur.id) : false;
  if (!cur) return null;
  return (
    <div className={`pv${chrome ? "" : " bare"}`} role="dialog" aria-label={cur.alt} style={{ background: `rgba(0,0,0,${chrome ? fade : fade})` }}>
      <div className="pv-top" style={{ opacity: fade }}>
        <button className="pv-btn" onClick={onClose} aria-label="Fermer"><span className="pv-back" /></button>
        <div className="pv-title">
          <b>{m?.day ?? cur.alt}</b>
          {m?.time && <small className="num">{m.time}</small>}
        </div>
        <span className="pv-btn" aria-hidden />
      </div>
      <div ref={ref} className="pv-stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {[index - 1, index, index + 1].map((i) => {
          const it = items[i];
          if (!it) return null;
          const isCur = i === index;
          const dy = isCur ? off.y : 0;
          const sc = isCur ? 1 - Math.min(0.35, off.y / 900) : 1;
          return (
            <div
              key={it.id}
              className={`pv-slide${anim ? " anim" : ""}`}
              style={{ transform: `translateX(calc(${(i - index) * 100}% + ${(i - index) * 12}px + ${off.x}px)) translateY(${dy}px) scale(${sc})` }}
              aria-hidden={!isCur}
            >
              {it.video ? (
                <div className="pv-video"><VideoPlayer video={it.video} autoPlay={isCur} /></div>
              ) : (
                <img src={it.src} alt={it.alt} draggable={false} style={isCur ? { transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})`, transition: anim ? "transform .28s var(--ease)" : undefined } : undefined} />
              )}
            </div>
          );
        })}
      </div>
      {!single && items.length > 1 && (
        <div className="pv-strip" style={{ opacity: fade }} aria-hidden>
          {items.slice(Math.max(0, index - 6), index + 7).map((it) => (
            <i key={it.id} className={it.id === cur.id ? "on" : ""} style={{ backgroundImage: `url(${it.src})` }} />
          ))}
        </div>
      )}
      <div className="pv-bar" style={{ opacity: fade }}>
        <button aria-label="Partager" onClick={() => toast({ text: "Partage impossible : ça ne trouve que le téléphone du planton.", tone: "info" })}><Ico name="share" size={22} /></button>
        <button aria-label={fav ? "Retirer des favoris" : "Ajouter aux favoris"} aria-pressed={fav} onClick={() => { if (fav) favs.delete(cur.id); else favs.add(cur.id); setFavTick((n) => n + 1); }}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" fill={fav ? "#fff" : "none"} stroke="#fff" strokeWidth="2" /></svg>
        </button>
        <button aria-label="Informations" aria-pressed={info} onClick={() => setInfo((v) => !v)}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9" fill={info ? "#fff" : "none"} stroke="#fff" strokeWidth="2" /><path d="M12 11v6M12 7.5v.5" stroke={info ? "#000" : "#fff"} strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
        <button aria-label="Supprimer" onClick={() => toast({ text: "Suppression refusée : c’est peut-être une preuve.", tone: "info" })}>
          <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden><path d="M3 6h16M8 6V3.5h6V6M5 6l1 15h10l1-15" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /></svg>
        </button>
      </div>
      {info && m && (
        <div className="pv-info" role="region" aria-label="Informations sur la photo">
          <div className="pv-grab" />
          <p className="pv-cap">Ajouter une légende</p>
          <b>{m.day}{m.time ? ` · ${m.time}` : ""}</b>
          <div className="pv-card">
            {m.lines.map((l, i) => <span key={i} className={i === 0 ? "h" : ""}>{l}</span>)}
          </div>
          {m.place && <div className="pv-place"><Sym name="pin" size={14} />{m.place}</div>}
        </div>
      )}
    </div>
  );
}
