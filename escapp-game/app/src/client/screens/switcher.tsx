"use client";

// Sélecteur d’applis (audit 01, SYS-35) : glisser depuis la barre d’accueil et maintenir, ou
// toucher deux fois la barre d’accueil sur ordinateur. Les cartes montrent le dernier écran
// réel de chaque appli : quand une appli quitte l’écran, React détache son nœud DOM sans le
// vider ; on le garde tel quel (sans écouteurs, inerte) et on le pose dans la carte. L’appli
// ouverte au moment du geste est clonée. Pas de rendu React supplémentaire, donc aucun effet
// de bord (consultations, « vu »). Styles : ./switcher.css (préfixe asw-).
import "./switcher.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AppId } from "@/shared/types";
import { renderApp } from "../apps/registry";
import { go, goHome } from "../router";
import { haptic } from "../sound";
import { AppIcon, APP_NAMES } from "../ui/icons";
import { reducedMotion, setSys, useSys, Wallpaper } from "../ui/ios";

// ————————————————————————————————— Mémoire des applis ouvertes (hors React)

interface Recent {
  app: string;
  hash: string;
  t: number;
}
/** Du plus ancien au plus récent. Au départ, deux applis de la veille (rien d’avant 23 h). */
let recents: Recent[] = [
  { app: "meteo", hash: "#/meteo", t: 1 },
  { app: "spotifaille", hash: "#/spotifaille", t: 2 },
];
const snaps = new Map<string, HTMLElement>();
const MAX = 8;

/** Applis sans effet de bord au rendu : sans capture, leur carte peut être rendue en direct. */
const LIVE_OK = new Set(["meteo", "calendrier", "horloge", "calculatrice", "boussole", "spotifaille", "jstore", "linkedout", "tchims", "ubaireats", "hiboulingo", "creditnord", "doctoliste", "stravaille", "bonrecoin", "candycrouche", "trains", "lavoix", "wallette", "rappels", "fichiers", "dictaphone", "outes", "appareil", "sante"]);

/** Appelé par la scène (system.tsx) à chaque écran d’appli affiché. */
export function noteAppShown(app: string, hash: string) {
  if (!app || app === "view" || app === "call") return;
  recents = [...recents.filter((r) => r.app !== app), { app, hash, t: Date.now() }].slice(-MAX);
}

/** Dernier écran réel d’une appli qui vient de quitter l’écran (nœud détaché par React). */
export function storeSnapshot(app: string, node: HTMLElement) {
  if (!app || app === "view") return;
  node.setAttribute("inert", "");
  node.setAttribute("aria-hidden", "true");
  snaps.set(app, node);
}

export function openSwitcher() {
  haptic("light");
  setSys({ switcher: true, nc: false, cc: false, spotlight: false });
}

function closeSwitcher() {
  setSys({ switcher: false });
}

// ————————————————————————————————— Rendu

function deviceSize() {
  const d = document.querySelector(".device")?.getBoundingClientRect();
  return { W: d?.width ?? 393, H: d?.height ?? 852 };
}

/** Pose le nœud capturé (ou un clone de l’écran ouvert) dans la carte. */
function Snapshot({ app, live }: { app: string; live: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    let node: HTMLElement | null = null;
    if (live) {
      const cur = document.querySelector<HTMLElement>(".app-view:not(.leaving) > *");
      if (cur) {
        node = cur.cloneNode(true) as HTMLElement;
        node.setAttribute("inert", "");
        // Le clone repart en haut de chaque liste : on recopie la position de défilement.
        const src = [...cur.querySelectorAll<HTMLElement>("*")].filter((e) => e.scrollTop > 0);
        requestAnimationFrame(() => {
          for (const e of src) {
            const path: number[] = [];
            let x: Element | null = e;
            while (x && x !== cur) {
              path.unshift([...(x.parentElement?.children ?? [])].indexOf(x));
              x = x.parentElement;
            }
            let y: Element | null = node;
            for (const i of path) y = y?.children[i] ?? null;
            if (y) (y as HTMLElement).scrollTop = e.scrollTop;
          }
        });
      }
    } else node = snaps.get(app) ?? null;
    if (node) box.appendChild(node);
    return () => {
      if (node && node.parentElement === box) box.removeChild(node);
    };
  }, [app, live]);
  return <div ref={ref} className="asw-snap" />;
}

export function AppSwitcher({ currentApp }: { currentApp: string }) {
  const { switcher } = useSys();
  const [list, setList] = useState<Recent[]>([]);
  const [leaving, setLeaving] = useState<null | { app: string; hash: string }>(null);
  const [gone, setGone] = useState<string | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ W: 393, H: 852 });

  useEffect(() => {
    if (!switcher) return;
    setList([...recents]);
    setSize(deviceSize());
    setLeaving(null);
    // Ouvert depuis une appli : sa carte est la plus récente, à droite.
    requestAnimationFrame(() => {
      const row = rowRef.current;
      if (row) row.scrollLeft = row.scrollWidth;
    });
    const k = (e: KeyboardEvent) => e.key === "Escape" && closeSwitcher();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [switcher]);

  if (!switcher) return null;
  const scale = 0.6;
  const cw = Math.round(size.W * scale);
  const ch = Math.round(size.H * scale);

  const open = (r: Recent) => {
    if (leaving) return;
    setLeaving({ app: r.app, hash: r.hash });
    setTimeout(() => {
      closeSwitcher();
      if (r.app === currentApp) return;
      go(r.hash);
    }, reducedMotion() ? 0 : 300);
  };
  const quit = (app: string) => {
    haptic("light");
    setGone(app);
    setTimeout(() => {
      recents = recents.filter((x) => x.app !== app);
      snaps.delete(app);
      setList((l) => l.filter((x) => x.app !== app));
      setGone(null);
      if (app === currentApp) goHome();
    }, 260);
  };

  return (
    <div className="asw" role="dialog" aria-modal="true" aria-label="Applis ouvertes">
      <Wallpaper variant="home" />
      <button className="asw-bg" aria-label="Revenir à l’écran d’accueil" onClick={() => { closeSwitcher(); goHome(); }} />
      {list.length === 0 ? (
        <p className="asw-empty">Aucune app récente</p>
      ) : (
        <div className="asw-row" ref={rowRef} style={{ ["--cw" as string]: `${cw}px`, ["--ch" as string]: `${ch}px` }}>
          {list.map((r, i) => (
            <Card
              key={r.app}
              r={r}
              z={i}
              scale={scale}
              size={size}
              live={r.app === currentApp}
              zoom={leaving?.app === r.app}
              gone={gone === r.app}
              onOpen={() => open(r)}
              onQuit={() => quit(r.app)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Card({ r, z, scale, size, live, zoom, gone, onOpen, onQuit }: { r: Recent; z: number; scale: number; size: { W: number; H: number }; live: boolean; zoom: boolean; gone: boolean; onOpen: () => void; onQuit: () => void }) {
  const drag = useRef<{ y0: number; x0: number; id: number; dy: number; moved: boolean } | null>(null);
  const el = useRef<HTMLDivElement>(null);
  const name = APP_NAMES[r.app as AppId] ?? r.app;
  const hasSnap = live || snaps.has(r.app);
  return (
    <div className={`asw-item${zoom ? " zoom" : ""}${gone ? " gone" : ""}`} style={{ zIndex: z + 1 }}>
      <div className="asw-head" aria-hidden>
        <span className="asw-ic"><AppIcon id={(r.app in APP_NAMES ? r.app : "app") as AppId} /></span>
        <span>{name}</span>
      </div>
      <div
        ref={el}
        className="asw-card"
        role="button"
        tabIndex={0}
        aria-label={`${name}. Toucher pour ouvrir, glisser vers le haut pour fermer.`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onOpen();
          if (e.key === "Delete" || e.key === "Backspace") onQuit();
        }}
        onPointerDown={(e) => {
          drag.current = { y0: e.clientY, x0: e.clientX, id: e.pointerId, dy: 0, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dy = Math.min(0, e.clientY - d.y0);
          if (!d.moved && Math.abs(e.clientX - d.x0) > 10 && Math.abs(dy) < 10) {
            drag.current = null; // défilement horizontal : on laisse faire
            return;
          }
          if (dy < -8) {
            d.moved = true;
            d.dy = dy;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            if (el.current) el.current.style.transform = `translateY(${dy}px)`;
          }
        }}
        onPointerUp={() => {
          const d = drag.current;
          drag.current = null;
          if (!d) return;
          if (d.moved) {
            if (d.dy < -90) onQuit();
            else if (el.current) {
              el.current.animate([{ transform: `translateY(${d.dy}px)` }, { transform: "translateY(0)" }], { duration: 220, easing: "cubic-bezier(.32,.72,0,1)" });
              el.current.style.transform = "";
            }
            return;
          }
          onOpen();
        }}
        onPointerCancel={() => {
          drag.current = null;
          if (el.current) el.current.style.transform = "";
        }}
      >
        <div className="asw-scale" style={{ width: size.W, height: size.H, transform: `scale(${scale})` }}>
          {hasSnap ? <Snapshot app={r.app} live={live} /> : LIVE_OK.has(r.app) ? <div className="asw-live" inert>{renderApp(r.hash.replace(/^#\//, "").split("/"))}</div> : <div className="asw-blank"><span className="asw-bigic"><AppIcon id={(r.app in APP_NAMES ? r.app : "app") as AppId} /></span></div>}
        </div>
      </div>
    </div>
  );
}
