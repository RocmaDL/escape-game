"use client";

// [A2 Social] Petits composants partagés par Instagrim, Facebouc et Navigateur :
// icônes au trait (dessinées ici, pas copiées), image avec repli, feuille du bas, formats.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { PostSlide } from "@/shared/types";

type IconName =
  | "home" | "home-f" | "search" | "plus-sq" | "reels" | "heart" | "heart-f" | "comment" | "plane" | "bookmark" | "bookmark-f"
  | "dots" | "chev-l" | "chev-r" | "chev-d" | "x" | "grid" | "tag" | "lock" | "bell" | "menu" | "people" | "store" | "video"
  | "share" | "book" | "tabs" | "reload" | "like" | "globe" | "camera" | "gear" | "plus" | "group" | "clock" | "aa" | "mic" | "flag";

export function SIco({ name, size = 24, stroke = 1.9 }: { name: IconName; size?: number; stroke?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true, fill: "none", stroke: "currentColor", strokeWidth: stroke, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (name) {
    case "home": return <svg {...p}><path d="M3.5 10.5L12 3.8l8.5 6.7V20a1 1 0 01-1 1h-4.8v-6.2H9.3V21H4.5a1 1 0 01-1-1z" /></svg>;
    case "home-f": return <svg {...p}><path d="M3.5 10.5L12 3.8l8.5 6.7V20a1 1 0 01-1 1h-4.8v-6.2H9.3V21H4.5a1 1 0 01-1-1z" fill="currentColor" /></svg>;
    case "search": return <svg {...p}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L20.5 20.5" /></svg>;
    case "plus-sq": return <svg {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><path d="M12 8v8M8 12h8" /></svg>;
    case "plus": return <svg {...p}><path d="M12 5v14M5 12h14" /></svg>;
    case "reels": return <svg {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><path d="M3.5 8.5h17M9 3.5l2.5 5M14.5 3.5l2.5 5" /><path d="M10.5 12v5l4-2.5z" fill="currentColor" /></svg>;
    case "heart": return <svg {...p}><path d="M12 20s-7.5-4.6-8.6-9.6C2.7 7.2 4.8 4.5 7.8 4.5c1.9 0 3.2 1 4.2 2.4 1-1.4 2.3-2.4 4.2-2.4 3 0 5.1 2.7 4.4 5.9C19.5 15.4 12 20 12 20z" /></svg>;
    case "heart-f": return <svg {...p} stroke="none"><path d="M12 20s-7.5-4.6-8.6-9.6C2.7 7.2 4.8 4.5 7.8 4.5c1.9 0 3.2 1 4.2 2.4 1-1.4 2.3-2.4 4.2-2.4 3 0 5.1 2.7 4.4 5.9C19.5 15.4 12 20 12 20z" fill="currentColor" /></svg>;
    case "comment": return <svg {...p}><path d="M20.5 11.8a8.3 8.3 0 01-12.3 7.3L3.5 20.5l1.4-4.4A8.3 8.3 0 1120.5 11.8z" /></svg>;
    case "plane": return <svg {...p}><path d="M21 3.5L10.2 13.8M21 3.5l-6.6 17-4.2-6.7-6.7-4.2z" /></svg>;
    case "bookmark": return <svg {...p}><path d="M6 3.5h12v17l-6-4.6-6 4.6z" /></svg>;
    case "bookmark-f": return <svg {...p}><path d="M6 3.5h12v17l-6-4.6-6 4.6z" fill="currentColor" /></svg>;
    case "dots": return <svg {...p} stroke="none" fill="currentColor"><circle cx="5.5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="18.5" cy="12" r="1.7" /></svg>;
    case "chev-l": return <svg {...p} strokeWidth={2.4}><path d="M15 4.5L7.5 12l7.5 7.5" /></svg>;
    case "chev-r": return <svg {...p} strokeWidth={2.4}><path d="M9 4.5l7.5 7.5L9 19.5" /></svg>;
    case "chev-d": return <svg {...p} strokeWidth={2.4}><path d="M5.5 9l6.5 6.5L18.5 9" /></svg>;
    case "x": return <svg {...p} strokeWidth={2.2}><path d="M6 6l12 12M18 6L6 18" /></svg>;
    case "grid": return <svg {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="2" /><path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" /></svg>;
    case "tag": return <svg {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><circle cx="12" cy="10" r="3" /><path d="M6.5 20.5c1-3 3-4.5 5.5-4.5s4.5 1.5 5.5 4.5" /></svg>;
    case "lock": return <svg {...p}><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" /></svg>;
    case "bell": return <svg {...p}><path d="M6.5 16V10.5a5.5 5.5 0 0111 0V16l1.5 2h-14z" /><path d="M10 20.5a2 2 0 004 0" /></svg>;
    case "menu": return <svg {...p}><path d="M4 6.5h16M4 12h16M4 17.5h16" /></svg>;
    case "people": return <svg {...p}><circle cx="9" cy="8.5" r="3.5" /><path d="M2.8 20c.6-3.6 3-5.6 6.2-5.6s5.6 2 6.2 5.6" /><circle cx="17" cy="9" r="2.6" /><path d="M17.2 14.2c2.4.2 3.8 2 4.2 4.8" /></svg>;
    case "group": return <svg {...p}><circle cx="12" cy="8" r="3.2" /><circle cx="5.5" cy="10" r="2.3" /><circle cx="18.5" cy="10" r="2.3" /><path d="M6.5 20c.5-3.4 2.6-5.3 5.5-5.3s5 1.9 5.5 5.3M1.8 18.5c.3-2.3 1.6-3.7 3.4-3.9M22.2 18.5c-.3-2.3-1.6-3.7-3.4-3.9" /></svg>;
    case "store": return <svg {...p}><path d="M4 9.5L5.5 4h13L20 9.5M4 9.5h16M4 9.5c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 2 3s2-1.3 2-3c0 1.7 1.3 3 3 3s3-1.3 3-3M5.5 12.3V20h13v-7.7" /></svg>;
    case "video": return <svg {...p}><rect x="3" y="5.5" width="18" height="13" rx="3" /><path d="M10.5 9.5v5l4-2.5z" fill="currentColor" /></svg>;
    case "share": return <svg {...p}><path d="M12 15V3.5M8 7.3L12 3.5l4 3.8" /><path d="M8 10H6.5a2 2 0 00-2 2v6.5a2 2 0 002 2h11a2 2 0 002-2V12a2 2 0 00-2-2H16" /></svg>;
    case "book": return <svg {...p}><path d="M12 6.5C10.3 5 7.8 4.5 4 4.5v14c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-14c-3.8 0-6.3.5-8 2zM12 6.5v14" /></svg>;
    case "tabs": return <svg {...p}><rect x="3.5" y="7.5" width="13" height="13" rx="2.5" /><path d="M7.5 4.5h10a3 3 0 013 3v10" /></svg>;
    case "reload": return <svg {...p}><path d="M19.5 12a7.5 7.5 0 11-2.2-5.3M19.5 4v4.5H15" /></svg>;
    case "like": return <svg {...p}><path d="M7.5 10.5v9.5H4.5v-9.5zM7.5 10.5l3.8-6.5c1.4 0 2.3 1 2.1 2.4l-.6 3.6h5.4c1.3 0 2.2 1.2 1.9 2.4l-1.6 6c-.3 1-1.2 1.6-2.2 1.6H7.5" /></svg>;
    case "globe": return <svg {...p} strokeWidth={1.6}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z" /></svg>;
    case "camera": return <svg {...p}><path d="M4 8.5h3l1.8-2.5h6.4L17 8.5h3v11H4z" /><circle cx="12" cy="13.5" r="3.5" /></svg>;
    case "gear": return <svg {...p}><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" /></svg>;
    case "clock": return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
    case "aa": return <svg {...p} stroke="none" fill="currentColor"><text x="1" y="18" fontSize="12" fontWeight="600" fontFamily="-apple-system,Helvetica,Arial">A</text><text x="9" y="18" fontSize="17" fontWeight="600" fontFamily="-apple-system,Helvetica,Arial">A</text></svg>;
    case "mic": return <svg {...p}><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v2.5" /></svg>;
    case "flag": return <svg {...p}><path d="M5 21V4M5 4.5h11l-2 4 2 4H5" /></svg>;
  }
}

/** Petit hachage stable (compteurs « vraisemblables » dérivés d’un nom). */
export function hashOf(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

const PALETTE = ["#ff9f0a", "#30d158", "#0a84ff", "#bf5af2", "#ff375f", "#64d2ff", "#ffd60a", "#ac8e68", "#5e5ce6", "#ff6b81"];
export const colorOf = (s: string) => PALETTE[hashOf(s) % PALETTE.length];

/** 1 204 → « 1 204 » ; 18 400 → « 18,4 k » ; 1 200 000 → « 1,2 M » */
export function fmtCount(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".", ",").replace(",0", "")} M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1).replace(".", ",").replace(",0", "")} k`;
  return n.toLocaleString("fr-FR");
}

/** Initiales d’un nom ou d’un pseudo. */
export function initialsOf(s: string) {
  const clean = s.replace(/[^\p{L}\p{N} ._-]/gu, "").trim();
  const parts = clean.split(/[ ._-]+/).filter(Boolean);
  if (parts.length >= 2 && !/[._]/.test(s)) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0]?.[0] ?? "?").toUpperCase();
}

/** Image servie par le jeu, avec un repli dessiné si elle n’existe pas (encore). */
export function SafeImg({ src, alt, className, label, onLoad }: { src: string; alt: string; className?: string; label?: string; onLoad?: () => void }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  if (bad) {
    return (
      <span className={`soc-fallback ${className ?? ""}`} role="img" aria-label={alt} style={{ background: `linear-gradient(135deg, ${colorOf(src)}, #1c1c1e)` }}>
        <span>{label ?? "📷"}</span>
      </span>
    );
  }
  return <img src={src} alt={alt} className={className} loading="lazy" draggable={false} onError={() => setBad(true)} onLoad={onLoad} />;
}

/** Diapositive « texte sur fond » (mèmes, cartes de vœux, newsletters). */
export function TextSlide({ s, className }: { s: PostSlide; className?: string }) {
  return (
    <div className={`soc-slide ${className ?? ""}`} style={{ background: s.bg ?? "#3a3a3c" }} role="img" aria-label={s.text ?? ""}>
      {s.emoji && <span className="e">{s.emoji}</span>}
      {s.text && <span className="t">{s.text}</span>}
    </div>
  );
}

/** Feuille qui monte du bas, glisser vers le bas pour fermer. */
export function Sheet({ title, onClose, children, footer, tall = true, className }: { title?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; tall?: boolean; className?: string }) {
  const [dy, setDy] = useState(0);
  const start = useRef<number | null>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <>
      <div className="soc-scrim" onClick={onClose} aria-hidden />
      <div className={`soc-sheet${tall ? " tall" : ""} ${className ?? ""}`} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : undefined} style={{ transform: dy ? `translateY(${dy}px)` : undefined, transition: start.current === null ? undefined : "none" }}>
        <div
          className="soc-grab"
          onPointerDown={(e) => { start.current = e.clientY; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
          onPointerMove={(e) => { if (start.current !== null) setDy(Math.max(0, e.clientY - start.current)); }}
          onPointerUp={() => { const d = dy; start.current = null; setDy(0); if (d > 90) onClose(); }}
          onPointerCancel={() => { start.current = null; setDy(0); }}
        >
          <i />
          {title && <b>{title}</b>}
        </div>
        <div className="soc-sheet-body">{children}</div>
        {footer}
      </div>
    </>
  );
}

/** Mémoire « par appareil » (onglets du navigateur, j’aime, recherches récentes…), partagée
 *  entre les composants qui utilisent la même clé. Tolère l’absence de stockage. */
const memo = new Map<string, unknown>();
function readLocal<T>(key: string, init: T): T {
  if (memo.has(key)) return memo.get(key) as T;
  let v = init;
  try {
    const raw = localStorage.getItem(key);
    if (raw) v = JSON.parse(raw) as T;
  } catch {
    /* stockage indisponible */
  }
  memo.set(key, v);
  return v;
}
export function useLocal<T>(key: string, init: T): [T, (v: T | ((x: T) => T)) => void] {
  const [v, setV] = useState<T>(() => readLocal(key, init));
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent<string>).detail === key) setV(memo.get(key) as T);
    };
    window.addEventListener("soc-local", on);
    setV(readLocal(key, init));
    return () => window.removeEventListener("soc-local", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback(
    (x: T | ((y: T) => T)) => {
      const prev = readLocal(key, init);
      const next = typeof x === "function" ? (x as (y: T) => T)(prev) : x;
      memo.set(key, next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* stockage indisponible */
      }
      window.dispatchEvent(new CustomEvent("soc-local", { detail: key }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [v, set];
}

/** Ensemble d’identifiants basculables (j’aime, enregistrés, suivis). */
export function useToggles(key: string): [Record<string, boolean>, (id: string, on?: boolean) => void] {
  const [v, set] = useLocal<Record<string, boolean>>(key, {});
  const toggle = useCallback((id: string, on?: boolean) => set((m) => ({ ...m, [id]: on ?? !m[id] })), [set]);
  return [v, toggle];
}

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
