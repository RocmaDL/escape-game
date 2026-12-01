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
  return (
    <div className={`sbar${light ? " light" : ""}`}>
      <button type="button" className="sb-l num" tabIndex={-1} aria-hidden onClick={() => open("nc")}>{time}</button>
      <button type="button" className="r sb-r" tabIndex={-1} aria-hidden onClick={() => open("cc")}>
        <Ico name="signal" size={17} />
        <Ico name="wifi" size={16} />
        <span className="bat">
          {!real && <span className="num">{lvl} %</span>}
          <i className={real ? "" : "chg"}>
            <b className={lvl < 10 ? "low" : ""} style={{ width: `${Math.max(6, lvl) * 0.19}px` }} />
          </i>
        </span>
      </button>
    </div>
  );
}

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
