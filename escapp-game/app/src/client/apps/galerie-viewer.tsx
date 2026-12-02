"use client";

// Visionneuse de la Galerie (façon Photos) : balayage horizontal, glisser vers le bas pour
// fermer, pincer ou toucher deux fois pour zoomer, toucher pour masquer les barres, panneau
// d’informations (date, appareil, fichier, lieu sur une mini-carte). Les actions passent par
// les alertes iOS (ui/alert.tsx) : feuille de partage, suppression vers « Supprimées récemment ».
// Remplace ui/viewer.tsx pour la Galerie (seule appli qui s’en servait).
import "../ui/viewer.css";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { VideoItem } from "@/shared/types";
import { Ico } from "../ui/icons";
import { reducedMotion } from "../ui/ios";
import { VideoPlayer } from "../ui/media";
import { Thumb } from "./perso-kit";

export interface ViewerMeta {
  /** « Vendredi 27 novembre 2026 ». */
  day: string;
  time?: string;
  /** Lignes de la carte « appareil » (la première en gras). */
  lines: string[];
  file?: string;
  place?: string;
  /** Position de l’épingle sur la mini-carte (0-100), si le lieu est connu. */
  pin?: { x: number; y: number };
  people?: string[];
}

export interface Slide {
  id: string;
  src: string;
  alt: string;
  video?: VideoItem;
  /** Vignette « Nuage+ non téléchargée » : fond CSS à la place de l’image. */
  cloud?: string;
  imgStyle?: CSSProperties;
  meta: ViewerMeta | null;
}

export function GalerieViewer({ slides, index, onIndex, onClose, fav, onFav, onShare, onDelete, bar }: {
  slides: Slide[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  fav?: (id: string) => boolean;
  onFav?: (id: string) => void;
  onShare?: (id: string) => void;
  onDelete?: (id: string) => void;
  /** Barre d’actions de remplacement (album « Supprimées récemment »). */
  bar?: (id: string) => ReactNode;
}) {
  const [chrome, setChrome] = useState(true);
  const [info, setInfo] = useState(false);
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 });
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [anim, setAnim] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ x0: number; y0: number; axis: "" | "x" | "y" | "pan" | "pinch"; moved: boolean } | null>(null);
  const lastTap = useRef<{ t: number } | null>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cur = slides[index];

  useEffect(() => {
    setZ({ s: 1, x: 0, y: 0 });
    setOff({ x: 0, y: 0 });
  }, [index]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && index < slides.length - 1) onIndex(index + 1);
      if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [index, slides.length, onClose, onIndex]);
  useEffect(() => () => {
    if (tapTimer.current) clearTimeout(tapTimer.current);
  }, []);

  const settle = () => {
    setAnim(true);
    setTimeout(() => setAnim(false), reducedMotion() ? 0 : 280);
  };

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, video, .vplayer, .pv-info")) return;
    ref.current?.setPointerCapture(e.pointerId);
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 1) gesture.current = { x0: e.clientX, y0: e.clientY, axis: z.s > 1.02 ? "pan" : "", moved: false };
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
      else if (g.axis === "x") setOff({ x: dx, y: 0 });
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
      lastTap.current = { t: now };
      tapTimer.current = setTimeout(() => setChrome((c) => !c), 300);
      return;
    }
    if (g.axis === "x") {
      const w = ref.current?.clientWidth ?? 393;
      settle();
      if (off.x < -w / 4 && index < slides.length - 1) onIndex(index + 1);
      else if (off.x > w / 4 && index > 0) onIndex(index - 1);
      setOff({ x: 0, y: 0 });
    } else if (g.axis === "y") {
      if (off.y > 110) onClose();
      else {
        settle();
        setOff({ x: 0, y: 0 });
      }
    } else if (z.s < 1.05) {
      settle();
      setZ({ s: 1, x: 0, y: 0 });
    }
  };

  if (!cur) return null;
  const fade = Math.max(0, 1 - off.y / 400);
  const m = cur.meta;
  const isFav = fav?.(cur.id) ?? false;
  return (
    <div className={`pv${chrome ? "" : " bare"}`} role="dialog" aria-label={cur.alt} style={{ background: `rgba(0,0,0,${fade})` }}>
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
          const it = slides[i];
          if (!it) return null;
          const isCur = i === index;
          const dy = isCur ? off.y : 0;
          const sc = isCur ? 1 - Math.min(0.35, off.y / 900) : 1;
          const zoom: CSSProperties | undefined = isCur ? { transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})`, transition: anim ? "transform .28s var(--ease)" : undefined } : undefined;
          return (
            <div key={it.id} className={`pv-slide${anim ? " anim" : ""}`} style={{ transform: `translateX(calc(${(i - index) * 100}% + ${(i - index) * 12}px + ${off.x}px)) translateY(${dy}px) scale(${sc})` }} aria-hidden={!isCur}>
              {it.video ? (
                <div className="pv-video"><VideoPlayer video={it.video} autoPlay={isCur} /></div>
              ) : it.cloud ? (
                <CloudSlide bg={it.cloud} active={isCur} />
              ) : (
                <span className="gv-img" style={zoom}>
                  <Thumb src={it.src} alt={it.alt} label={it.id} className="gv-photo" style={it.imgStyle} />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="pv-bar" style={{ opacity: fade }}>
        {bar ? bar(cur.id) : (
          <>
            <button aria-label="Partager" onClick={() => onShare?.(cur.id)} disabled={!!cur.cloud}><Ico name="share" size={22} /></button>
            <button aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"} aria-pressed={isFav} onClick={() => onFav?.(cur.id)} disabled={!!cur.cloud}>
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" fill={isFav ? "#fff" : "none"} stroke="#fff" strokeWidth="2" /></svg>
            </button>
            <button aria-label="Informations" aria-pressed={info} onClick={() => setInfo((v) => !v)}>
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9" fill={info ? "#fff" : "none"} stroke="#fff" strokeWidth="2" /><path d="M12 11v6M12 7.5v.5" stroke={info ? "#000" : "#fff"} strokeWidth="2.4" strokeLinecap="round" /></svg>
            </button>
            <button aria-label="Supprimer" onClick={() => onDelete?.(cur.id)}>
              <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden><path d="M3 6h16M8 6V3.5h6V6M5 6l1 15h10l1-15" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" /></svg>
            </button>
          </>
        )}
      </div>
      {info && m && (
        <div className="pv-info" role="region" aria-label="Informations">
          <div className="pv-grab" />
          <p className="pv-cap">Ajouter une légende</p>
          <b>{m.day}{m.time ? ` · ${m.time}` : ""}</b>
          <div className="pv-card">
            {m.lines.map((l, i) => <span key={i} className={i === 0 ? "h" : ""}>{l}</span>)}
            {m.file && <span className="gv-file">{m.file}</span>}
          </div>
          {m.people && m.people.length > 0 && <div className="gv-people">{m.people.map((p) => <span key={p}>{p}</span>)}</div>}
          {m.place && (
            <div className="gv-place">
              {m.pin && <MiniMap x={m.pin.x} y={m.pin.y} />}
              <span><Ico name="pin" size={14} /> {m.place}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Vignette restée dans Nuage+ : téléchargement qui cale, puis message d’erreur. */
function CloudSlide({ bg, active }: { bg: string; active: boolean }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!active) return;
    setFailed(false);
    const t = setTimeout(() => setFailed(true), 2600);
    return () => clearTimeout(t);
  }, [active]);
  return (
    <div className="gv-cloud" style={{ background: bg }}>
      {!failed ? (
        <span className="gv-ring" role="status" aria-label="Téléchargement depuis Nuage+"><i /></span>
      ) : (
        <p className="gv-cloudmsg" role="status">
          <b>Impossible de télécharger cet élément</b>
          <span>Une erreur s’est produite lors du chargement d’une version de meilleure qualité de cet élément depuis Nuage+. En attente d’une connexion Wi-Fi.</span>
        </p>
      )}
    </div>
  );
}

/** Carte schématique de la France (repère du panneau d’informations et de l’album Lieux). */
export const FRANCE =
  "M56.7 4.9L63.1 7.9 75.4 14.7 76.9 18.9 83.1 21.1 87.7 22.1 96.9 25.3 99 27 98.5 30.5 96.9 41.1 85.4 55.8 92.3 58.9 90 68.4 93.1 76.8 96.2 81.1 94.2 82.1 83.8 88.4 79.6 86.3 73.8 85.3 68.5 84.2 62.3 93.7 62.8 95.4 51.5 94.7 43.1 92.6 33.8 91.6 24.8 85.7 26.5 84.4 29.2 72 30.4 62.1 29.2 56.3 24.6 52.6 21.5 44.5 12.3 39.5 2.3 36.8 3.8 32.6 7.7 29.3 23.1 30 26.9 30.2 24.2 26.3 26.2 19.5 28.8 19.3 30 22.6 36.2 23.2 39.2 21.1 40 18.9 46.8 16.5 49.1 15.2 50.8 13.7 50.5 11.6 50.8 8.2 52.8 5.8Z";

export function MiniMap({ x, y }: { x: number; y: number }) {
  // Cadrage 40 × 24 autour de l’épingle.
  const vx = Math.min(60, Math.max(-5, x - 20));
  const vy = Math.min(80, Math.max(-5, y - 12));
  return (
    <svg className="gv-map" viewBox={`${vx} ${vy} 40 24`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect x="-10" y="-10" width="120" height="120" fill="#1f3348" />
      <path d={FRANCE} fill="#2f3a2f" stroke="#4b5a4a" strokeWidth=".3" />
      <circle cx={x} cy={y} r="1.6" fill="#ff453a" stroke="#fff" strokeWidth=".5" />
    </svg>
  );
}
