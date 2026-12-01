"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PublicPlayer } from "@/shared/types";
import { battery, fictionTime, useGame, useTicker } from "../game";
import { back as goBack } from "../router";
import { setSys } from "./ios";
import { Ico } from "./icons";

export function StatusBar({ light = false, real = false }: { light?: boolean; real?: boolean }) {
  const g = useGame();
  useTicker(10_000);
  const now = g.now();
  const time = real ? new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : fictionTime(g.state, now);
  const lvl = real ? 80 : battery(g.state, now);
  // Toucher l’heure ouvre le centre de notifications, toucher la batterie le centre de contrôle
  // (en plus du geste « tirer vers le bas » géré par la couche système).
  const open = (k: "nc" | "cc") => {
    if (real) return;
    setSys({ nc: k === "nc", cc: k === "cc" });
  };
  // Le téléphone de Max charge sur la prise de la cellule (vert et éclair, comme iOS) ;
  // réseau : Orangina Mobile en 4G, deux barres, Wi-Fi non connecté (pas de glyphe).
  const charging = !real;
  return (
    <div className={`sbar${light ? " light" : ""}`}>
      <button type="button" className="sb-l num" tabIndex={-1} aria-hidden onClick={() => open("nc")}>{time}</button>
      <button type="button" className="r sb-r" tabIndex={-1} aria-hidden onClick={() => open("cc")}>
        {real ? <Ico name="signal" size={17} /> : <SignalBars n={2} />}
        {real ? <Ico name="wifi" size={16} /> : <span className="sb-net">4G</span>}
        <span className={`bat${charging ? " chg" : ""}${!charging && lvl < 10 ? " low" : ""}${!charging && lvl >= 45 ? " ink" : ""}`}>
          <i>
            <b style={{ width: `${Math.max(4, lvl)}%` }} />
            {!real && <em className="num">{lvl}</em>}
          </i>
          <s aria-hidden />
          {charging && <Bolt />}
        </span>
      </button>
    </div>
  );
}

/** Barres de réseau d’iOS : `n` barres pleines sur 4, les autres estompées. */
function SignalBars({ n }: { n: number }) {
  return (
    <svg width="17" height="12" viewBox="0 0 17 12" aria-hidden fill="currentColor" className="sb-sig">
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={i * 4.66} y={8 - i * 2.66} width="3" height={4 + i * 2.66} rx=".8" opacity={i < n ? 1 : 0.32} />
      ))}
    </svg>
  );
}

const Bolt = () => (
  <svg className="bat-bolt" width="7" height="11" viewBox="0 0 7 11" aria-hidden><path d="M4.2 0L0 6.2h2.7L2.1 11 7 4.3H4.2z" fill="currentColor" /></svg>
);

/**
 * Barre de navigation. Un retour vers l’écran d’accueil (`backTo="#/"`) n’est pas affiché :
 * sur iPhone on revient à l’accueil par la barre du bas (geste ou toucher).
 */
export function NavBar({ title, backTo, backLabel = "Retour", onBack, end }: { title?: ReactNode; backTo?: string; backLabel?: string; onBack?: () => void; end?: ReactNode }) {
  const showBack = !!onBack || (!!backTo && backTo !== "#/");
  return (
    <header className="nav">
      {showBack ? (
        <button className="back" onClick={() => (onBack ? onBack() : goBack(backTo!))}>
          {backLabel}
        </button>
      ) : (
        <span />
      )}
      <h2>{title}</h2>
      <span className="end">{end}</span>
    </header>
  );
}

export function Avatar({ p, size = "", off }: { p: Pick<PublicPlayer, "name" | "color"> | null; size?: "" | "lg" | "xl"; off?: boolean }) {
  if (!p) return <span className={`av empty ${size}`}>?</span>;
  return (
    <span className={`av c${p.color} ${size}${off ? " off" : ""}`} title={p.name} aria-label={p.name}>
      {p.name.charAt(0).toUpperCase()}
    </span>
  );
}

export function PlayerStack({ players }: { players: PublicPlayer[] }) {
  return (
    <span className="stack" aria-hidden>
      {players.map((p) => (
        <Avatar key={p.id} p={p} off={!p.connected} />
      ))}
    </span>
  );
}

export function Contact({ initials, color, size = 40 }: { initials: string; color: string; size?: number }) {
  return (
    <span className="av" style={{ background: color, width: size, height: size, fontSize: size * 0.38, color: "#fff" }} aria-hidden>
      {initials}
    </span>
  );
}

export function Keypad({ onKey, onDelete, small, deleteLabel = "Effacer", left }: { onKey: (d: string) => void; onDelete: () => void; small?: boolean; deleteLabel?: string; left?: ReactNode }) {
  const keys: [string, string][] = [["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"]];
  return (
    <div className={`keypad${small ? " sm" : ""}`}>
      {keys.map(([k, l]) => (
        <button key={k} className="key" onClick={() => onKey(k)} aria-label={k}>
          {k}
          {l && <small>{l}</small>}
        </button>
      ))}
      {left ?? <span />}
      <button className="key" onClick={() => onKey("0")} aria-label="0">0</button>
      <button className="key txt" onClick={onDelete}>{deleteLabel}</button>
    </div>
  );
}

export function useKeyboardDigits(enabled: boolean, onKey: (d: string) => void, onDelete: () => void) {
  const ref = useRef({ onKey, onDelete });
  ref.current = { onKey, onDelete };
  useEffect(() => {
    if (!enabled) return;
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if (/^\d$/.test(e.key)) ref.current.onKey(e.key);
      if (e.key === "Backspace") ref.current.onDelete();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [enabled]);
}

export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <div>
        <div className="spinner" style={{ margin: "0 auto 10px" }} />
        {label}
      </div>
    </div>
  );
}

export function rel(t: number, now: number) {
  const d = Math.max(0, Math.round((now - t) / 1000));
  if (d < 45) return "à l’instant";
  if (d < 3600) return `il y a ${Math.round(d / 60)} min`;
  return `il y a ${Math.round(d / 3600)} h`;
}

export function useLatest<T>(v: T) {
  const r = useRef(v);
  r.current = v;
  return r;
}

export function Collapsible({ title, children, initial = false }: { title: ReactNode; children: ReactNode; initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <div>
      <button className="cell chev" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="grow t">{title}</span>
      </button>
      {open && children}
    </div>
  );
}
