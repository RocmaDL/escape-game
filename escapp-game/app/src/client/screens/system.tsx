"use client";

// Couche système du faux iPhone : ouverture et fermeture d’applis mises à l’échelle depuis
// l’icône (SYS-70), poussée latérale, retour par le bord gauche, gestes globaux (centres,
// accueil, sélecteur d’applis, recherche), barre d’accueil, Dynamic Island et ses activités
// en direct (appel, minuteur, audience, verdict, musique), centre de notifications avec
// l’historique de la nuit (SYS-50, SYS-51), centre de contrôle (SYS-60), capture d’écran,
// boutons physiques et HUD de volume du cadre ordinateur. Styles : ./system.css.
import "./system.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { AppId, MsgItem } from "@/shared/types";
import { fmtClock, fmtList, parseFictionDate } from "@/shared/fiction-date";
import { battery, fictionMin, fictionTime, playerById, useGame, useTicker } from "../game";
import { go, goHome } from "../router";
import {
  currentMusic, getVolume, haptic, playMusic, playScreenshot, playSfx, setSound, setVolume, startTimerAlarm, stopMusic,
  stopTimerAlarm, subscribeMusic, unlockAudio,
} from "../sound";
import { hud } from "../ui/alert";
import { StatusBar } from "../ui/common";
import { AppIcon, APP_NAMES, Ico } from "../ui/icons";
import { getSys, reducedMotion, setSys, useSys, Wallpaper } from "../ui/ios";
import { typo } from "../ui/typo";
import { openSpotlight } from "./spotlight";
import { noteAppShown, openSwitcher, storeSnapshot } from "./switcher";
import { CalcSheet, TimerSheet } from "./tools";

// ————————————————————————————————— Géométrie

type Rect = { x: number; y: number; w: number; h: number; r?: number };
const iconRects = new Map<string, Rect>();

function deviceEl(el?: Element | null): HTMLElement | null {
  return (el?.closest(".device") ?? document.querySelector(".device")) as HTMLElement | null;
}
function deviceBox(el?: Element | null): DOMRect | null {
  return deviceEl(el)?.getBoundingClientRect() ?? null;
}
/** Rayon des angles de l’écran : celui du cadre ordinateur, sinon celui d’un iPhone récent. */
function screenRadius(el?: Element | null): { flight: number; end: number } {
  const d = deviceEl(el);
  const r = d ? parseFloat(getComputedStyle(d).borderTopLeftRadius) || 0 : 0;
  return { flight: r || 46, end: r };
}

/** Mémorise l’élément touché (icône, widget, bannière), puis ouvre l’appli. */
export function launch(app: string, el: HTMLElement | null, hash = `#/${app}`) {
  if (el) {
    const dev = deviceBox(el);
    const r = el.getBoundingClientRect();
    if (dev) iconRects.set(app, { x: r.left - dev.left, y: r.top - dev.top, w: r.width, h: r.height, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || undefined });
  }
  go(hash);
}

/**
 * Fenêtre d’appli posée exactement sur l’élément de départ : mise à l’échelle uniforme (la
 * largeur de l’écran devient celle de l’icône) et rognage vertical de l’excédent, arrondi
 * continu. Le contenu est réduit, jamais découpé (SYS-70). `transform-origin: 0 0`.
 */
function windowAt(r: Rect, W: number, H: number): Keyframe {
  const s = r.w / W;
  const ci = Math.max(0, (H - r.h / s) / 2);
  const rad = (r.r ?? Math.min(r.w, r.h) * 0.224) / s;
  return { transform: `translate(${r.x}px, ${r.y - ci * s}px) scale(${s})`, clipPath: `inset(${ci}px 0px ${ci}px 0px round ${rad}px)` };
}
const SPRING = "cubic-bezier(.32,.72,0,1)";

// Position de départ de la fermeture quand elle suit le doigt (geste de la barre d’accueil).
let closeFrom: { tx: number; ty: number; s: number } | null = null;

// ————————————————————————————————— Scène : accueil + appli, avec transitions

type Kind = "open" | "close" | "push" | "pop" | "fade" | "none";
const appOf = (r: string[]) => (r[0] && r[0] !== "call" ? r[0] : "");

let popFrom = 0; // décalage de départ quand le retour vient d’un glissement

export function PhoneStage({ route, home, renderApp }: { route: string[]; home: ReactNode; renderApp: (r: string[]) => ReactNode }) {
  const cur = appOf(route);
  const key = route.join("/");
  const prev = useRef<string[]>(route);
  const [leaving, setLeaving] = useState<{ route: string[]; kind: Kind; n: number } | null>(null);
  const [animHome, setAnimHome] = useState(false);
  const appRef = useRef<HTMLDivElement>(null);
  const leaveRef = useRef<HTMLDivElement>(null);
  const homeRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const [ghost, setGhost] = useState<{ app: string; rect: Rect; dir: "in" | "out" } | null>(null);
  const counter = useRef(0);
  const shown = useRef<{ app: string; el: Element | null }>({ app: "", el: null });

  // Après chaque rendu : si l’écran de l’appli précédente a quitté le DOM, le sélecteur
  // d’applis en garde le dernier état (nœud détaché, intact) ; l’appli affichée devient la plus récente.
  useLayoutEffect(() => {
    const s = shown.current;
    if (s.app && s.el && !s.el.isConnected) storeSnapshot(s.app, s.el as HTMLElement);
    shown.current = { app: cur, el: appRef.current?.firstElementChild ?? null };
    if (cur) noteAppShown(cur, `#/${key}`);
  });

  useLayoutEffect(() => {
    const p = prev.current;
    prev.current = route;
    if (p.join("/") === key) return;
    const a = appOf(p);
    const b = cur;
    let k: Kind = "none";
    if (!a && b) k = b === "view" ? "fade" : "open";
    else if (a && !b) k = a === "view" ? "fade" : "close";
    else if (a && b && a === b) k = route.length > p.length ? "push" : route.length < p.length ? "pop" : "none";
    else if (a && b) k = b === "view" || a === "view" ? "fade" : "push";
    if (reducedMotion() || k === "none") {
      setLeaving(null);
      closeFrom = null;
      return;
    }
    const box = deviceBox(appRef.current ?? homeRef.current);
    const W = box?.width ?? 393;
    const H = box?.height ?? 852;
    const ease = "cubic-bezier(.2,.85,.25,1)";
    counter.current++;
    if (k === "open" && appRef.current) {
      const rect = iconRects.get(b);
      const { flight, end } = screenRadius(appRef.current);
      if (rect) {
        appRef.current.animate(
          [
            { ...windowAt(rect, W, H), transformOrigin: "0 0" },
            { clipPath: `inset(0px 0px 0px 0px round ${flight}px)`, offset: 0.82, transformOrigin: "0 0" },
            { transform: "translate(0px, 0px) scale(1)", clipPath: `inset(0px 0px 0px 0px round ${end}px)`, transformOrigin: "0 0" },
          ],
          { duration: 500, easing: SPRING },
        );
        setGhost({ app: b, rect, dir: "in" });
      } else {
        // Ouverture sans icône (lien, notification) : l’appli monte du centre.
        appRef.current.animate([{ transform: "scale(.9)", opacity: 0, borderRadius: `${flight}px` }, { transform: "scale(1)", opacity: 1, borderRadius: `${end}px` }], { duration: 380, easing: SPRING });
      }
      homeRef.current?.animate([{ transform: "scale(1)", filter: "brightness(1)" }, { transform: "scale(1.1)", filter: "brightness(.55)" }], { duration: 500, easing: SPRING });
      setAnimHome(true);
      setTimeout(() => {
        setAnimHome(false);
        setGhost(null);
      }, 520);
      setLeaving(null);
    } else if (k === "close") {
      setLeaving({ route: p, kind: k, n: counter.current });
      setAnimHome(true);
      homeRef.current?.animate([{ transform: "scale(1.1)", filter: "brightness(.55)" }, { transform: "scale(1)", filter: "brightness(1)" }], { duration: 460, easing: SPRING });
      const rect = iconRects.get(a);
      if (rect) setGhost({ app: a, rect, dir: "out" });
    } else if (k === "push") {
      appRef.current?.animate([{ transform: "translateX(100%)", boxShadow: "-10px 0 30px rgba(0,0,0,.5)" }, { transform: "translateX(0)", boxShadow: "-10px 0 30px rgba(0,0,0,0)" }], { duration: 380, easing: ease });
      setLeaving({ route: p, kind: k, n: counter.current });
    } else if (k === "pop") {
      appRef.current?.animate([{ transform: "translateX(-30%)", filter: "brightness(.7)" }, { transform: "translateX(0)", filter: "brightness(1)" }], { duration: 360, easing: ease });
      setLeaving({ route: p, kind: k, n: counter.current });
    } else if (k === "fade") {
      appRef.current?.animate([{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "scale(1)" }], { duration: 240, easing: ease });
      if (!b) setLeaving({ route: p, kind: k, n: counter.current });
      else setLeaving(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Animation de la couche qui s’en va (montée au rendu précédent).
  useLayoutEffect(() => {
    if (!leaving || !leaveRef.current) return;
    const el = leaveRef.current;
    const box = deviceBox(el);
    const W = box?.width ?? 393;
    const H = box?.height ?? 852;
    const ease = "cubic-bezier(.2,.85,.25,1)";
    let anim: Animation | null = null;
    if (leaving.kind === "close") {
      const rect = iconRects.get(appOf(leaving.route));
      const { flight } = screenRadius(el);
      const from = closeFrom ? { transform: `translate(${closeFrom.tx}px, ${closeFrom.ty}px) scale(${closeFrom.s})`, clipPath: `inset(0px 0px 0px 0px round ${flight / closeFrom.s}px)` } : { transform: "translate(0px, 0px) scale(1)", clipPath: `inset(0px 0px 0px 0px round ${flight}px)` };
      closeFrom = null;
      if (rect) {
        anim = el.animate([{ ...from, transformOrigin: "0 0", opacity: 1 }, { opacity: 1, offset: 0.7, transformOrigin: "0 0" }, { ...windowAt(rect, W, H), transformOrigin: "0 0", opacity: 0 }], { duration: 440, easing: SPRING, fill: "forwards" });
      } else {
        anim = el.animate([{ ...from, transformOrigin: "0 0", opacity: 1 }, { transform: `translate(${W * 0.3}px, ${H * 0.36}px) scale(.4)`, clipPath: `inset(0px 0px 0px 0px round ${flight / 0.4}px)`, transformOrigin: "0 0", opacity: 0 }], { duration: 380, easing: SPRING, fill: "forwards" });
      }
    } else if (leaving.kind === "push") {
      anim = el.animate([{ transform: "translateX(0)", filter: "brightness(1)" }, { transform: "translateX(-30%)", filter: "brightness(.7)" }], { duration: 380, easing: ease, fill: "forwards" });
    } else if (leaving.kind === "pop") {
      anim = el.animate([{ transform: `translateX(${popFrom}px)` }, { transform: "translateX(100%)" }], { duration: 340, easing: ease, fill: "forwards" });
      popFrom = 0;
    } else {
      anim = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
    }
    const n = leaving.n;
    const done = () => {
      setLeaving((l) => (l && l.n === n ? null : l));
      setAnimHome(false);
      setGhost(null);
    };
    anim.onfinish = done;
    const t = setTimeout(done, 700);
    return () => clearTimeout(t);
  }, [leaving]);

  // L’icône se fond dans l’appli à l’ouverture, et réapparaît à la fermeture.
  useLayoutEffect(() => {
    if (!ghost || !ghostRef.current) return;
    const el = ghostRef.current;
    if (ghost.dir === "in") el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-out", fill: "forwards" });
    else el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.62 }, { opacity: 1 }], { duration: 440, easing: "ease-in", fill: "forwards" });
  }, [ghost]);

  const inApp = !!cur;
  const showHome = !inApp || animHome || leaving?.kind === "close" || (leaving?.kind === "fade" && !cur);
  return (
    <>
      <div ref={homeRef} className={`home-layer${showHome ? "" : " hid"}`} aria-hidden={inApp || undefined} inert={inApp || undefined}>
        {home}
      </div>
      {leaving && (
        <div ref={leaveRef} className={`app-view leaving ${leaving.kind}`} aria-hidden inert>
          {renderApp(leaving.route)}
        </div>
      )}
      {inApp && (
        <AppView refEl={appRef} route={route} over={leaving?.kind === "pop"}>
          {renderApp(route)}
        </AppView>
      )}
      {ghost && (
        <div ref={ghostRef} className="launch-ghost" style={{ left: ghost.rect.x, top: ghost.rect.y, width: ghost.rect.w, height: ghost.rect.h }} aria-hidden>
          <AppIcon id={(ghost.app in APP_NAMES ? ghost.app : "app") as AppId} />
        </div>
      )}
    </>
  );
}

/** Vrai téléphone (classe posée par layout.tsx) : iOS garde ses gestes de bord, ceux du jeu démarrent plus à l’intérieur. */
const realPhone = () => typeof document !== "undefined" && document.documentElement.classList.contains("in-browser");

/** Couche de l’appli ouverte, avec le glissement depuis le bord gauche pour revenir. */
function AppView({ children, refEl, route, over }: { children: ReactNode; refEl: React.RefObject<HTMLDivElement | null>; route: string[]; over: boolean }) {
  const drag = useRef<{ x0: number; y0: number; id: number; on: boolean; left: number; w: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    const el = refEl.current;
    if (!el || e.button > 0) return;
    const box = el.getBoundingClientRect();
    // Sur un vrai téléphone, le tout premier bord appartient à iOS (retour de Safari) : la zone
    // du geste « retour » du jeu est plus large pour qu’on puisse la prendre un peu à l’intérieur.
    if (e.clientX - box.left > (realPhone() ? 56 : 24)) return;
    drag.current = { x0: e.clientX, y0: e.clientY, id: e.pointerId, on: false, left: box.left, w: box.width };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = refEl.current;
    if (!d || !el || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0;
    if (!d.on) {
      if (dx > 12 && Math.abs(e.clientY - d.y0) < dx) {
        d.on = true;
        el.setPointerCapture(e.pointerId);
      } else return;
    }
    el.style.transform = `translateX(${Math.max(0, dx)}px)`;
    el.style.boxShadow = "-12px 0 30px rgba(0,0,0,.45)";
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = refEl.current;
    drag.current = null;
    if (!d || !el || !d.on) return;
    const dx = e.clientX - d.x0;
    const backBtn = el.querySelector<HTMLButtonElement>(".back, [data-back]");
    el.style.boxShadow = "";
    if (dx > d.w * 0.3 && backBtn) {
      popFrom = dx;
      el.style.transform = "";
      backBtn.click();
    } else {
      el.animate([{ transform: `translateX(${Math.max(0, dx)}px)` }, { transform: "translateX(0)" }], { duration: 220, easing: "ease-out" });
      el.style.transform = "";
    }
  };
  return (
    <div
      ref={refEl}
      className={`app-view${over ? " under" : ""}`}
      data-app={route[0]}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {children}
    </div>
  );
}

// ————————————————————————————————— Gestes globaux et barre d’accueil

/**
 * Gestes du téléphone (rappelés au salon, carte « Mode d’emploi ») :
 *   - du haut, à gauche : centre de notifications ; à droite : centre de contrôle ;
 *   - du bas (barre d’accueil) : l’appli suit le doigt et rentre dans son icône ;
 *     glisser et maintenir : sélecteur d’applis ;
 *   - au milieu de l’accueil, vers le bas : recherche.
 */
export function SystemGestures({ inApp, allowTop, unlocked, onHome }: { inApp: boolean; allowTop: boolean; unlocked: boolean; onHome: boolean }) {
  const st = useRef({ inApp, allowTop, unlocked, onHome });
  st.current = { inApp, allowTop, unlocked, onHome };
  useEffect(() => {
    const dev = document.querySelector<HTMLElement>(".device");
    if (!dev) return;
    type Touch = { x: number; y: number; lx: number; ly: number; zone: "top-l" | "top-r" | "bottom" | "mid"; id: number; held: boolean; hold: ReturnType<typeof setTimeout> | null; W: number; H: number };
    let t: Touch | null = null;
    const app = () => dev.querySelector<HTMLElement>(".app-view:not(.leaving)");
    const armHold = (tt: Touch) => {
      if (tt.hold) clearTimeout(tt.hold);
      tt.hold = setTimeout(() => {
        if (!t || t !== tt || tt.held) return;
        if (tt.y - tt.ly > 60) {
          tt.held = true;
          const a = app();
          if (a) {
            a.style.transition = "transform .25s cubic-bezier(.32,.72,0,1)";
            a.style.transform = "";
            a.style.clipPath = "";
          }
          openSwitcher();
        }
      }, 260);
    };
    const down = (e: PointerEvent) => {
      const b = dev.getBoundingClientRect();
      const x = e.clientX - b.left;
      const y = e.clientY - b.top;
      const s = getSys();
      const safeTop = parseFloat(getComputedStyle(dev).getPropertyValue("--safe-t-px")) || 0;
      const blocked = s.spotlight || s.switcher || s.nc || s.cc || s.cover !== null;
      const base = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId, held: false, hold: null, W: b.width, H: b.height };
      if (st.current.allowTop && y < 44 + safeTop && !s.spotlight && !s.switcher) t = { ...base, zone: x < b.width * 0.5 ? "top-l" : "top-r" };
      else if (!blocked && st.current.unlocked && (st.current.inApp || st.current.onHome) && y > b.height - (realPhone() ? 72 : 30)) t = { ...base, zone: "bottom" };
      else if (!blocked && st.current.onHome && y > b.height * 0.16 && y < b.height * 0.78 && !(e.target as Element)?.closest?.("input, textarea, .lib, .hm-page.lib, [data-no-spotlight]")) t = { ...base, zone: "mid" };
      else t = null;
    };
    const move = (e: PointerEvent) => {
      if (!t || e.pointerId !== t.id) return;
      t.lx = e.clientX;
      t.ly = e.clientY;
      if (t.zone !== "bottom" || t.held) return;
      const dy = Math.min(0, e.clientY - t.y);
      armHold(t);
      const a = st.current.inApp ? app() : null;
      if (a && dy < -8) {
        // La fenêtre suit le doigt et rétrécit (origine en haut à gauche, comme la fermeture).
        const s = Math.max(0.42, 1 + dy / 620);
        const tx = ((1 - s) * t.W) / 2 + (e.clientX - t.x) * 0.5;
        const ty = ((1 - s) * t.H) / 2 + dy * 0.92;
        const { flight } = screenRadius(dev);
        a.style.transition = "";
        a.style.transformOrigin = "0 0";
        a.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
        a.style.clipPath = `inset(0px 0px 0px 0px round ${flight / s}px)`;
        closeFrom = { tx, ty, s };
      }
    };
    const up = (e: PointerEvent) => {
      if (!t || e.pointerId !== t.id) return;
      const cancel = e.type === "pointercancel";
      const ex = cancel ? t.lx : e.clientX;
      const ey = cancel ? t.ly : e.clientY;
      const dy = ey - t.y;
      const dx = ex - t.x;
      const cur = t;
      t = null;
      if (cur.hold) clearTimeout(cur.hold);
      if (cur.zone === "bottom") {
        const a = app();
        if (cur.held) {
          closeFrom = null;
          setTimeout(() => {
            if (a) {
              a.style.transition = "";
              a.style.transformOrigin = "";
            }
          }, 300);
          return;
        }
        if (a) {
          a.style.transform = "";
          a.style.clipPath = "";
          a.style.transformOrigin = "";
        }
        if (dy < -50 && (st.current.inApp || st.current.onHome)) goHome();
        else if (a && closeFrom) {
          a.animate([{ transformOrigin: "0 0", transform: `translate(${closeFrom.tx}px, ${closeFrom.ty}px) scale(${closeFrom.s})` }, { transformOrigin: "0 0", transform: "translate(0px, 0px) scale(1)" }], { duration: 260, easing: SPRING });
          closeFrom = null;
        }
        return;
      }
      if (cur.zone === "mid") {
        if (dy > 44 && Math.abs(dx) < dy * 0.7) openSpotlight();
        return;
      }
      if (dy > 36 && Math.abs(dx) < dy * 1.2) {
        if (cur.zone === "top-l") setSys({ nc: true, cc: false, spotlight: false });
        if (cur.zone === "top-r") setSys({ cc: true, nc: false, spotlight: false });
      }
    };
    dev.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
    return () => {
      dev.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };
  }, []);
  return null;
}

/**
 * Barre d’accueil : glisser vers le haut (ou toucher) = retour à l’écran d’accueil ;
 * toucher deux fois = sélecteur d’applis (sur ordinateur, à la place du geste maintenu).
 * Le geste s’apprend au salon (carte « Mode d’emploi »), plus de bulle d’astuce (SYS-71).
 */
export function HomeBar({ light = false, onHome }: { light?: boolean; onHome?: () => void }) {
  const last = useRef(0);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  return (
    <button
      className={`homebar${light ? " light" : ""}`}
      aria-label="Écran d’accueil (deux fois : applis ouvertes)"
      onClick={() => {
        const now = Date.now();
        if (now - last.current < 320) {
          if (pending.current) clearTimeout(pending.current);
          pending.current = null;
          last.current = 0;
          openSwitcher();
          return;
        }
        last.current = now;
        pending.current = setTimeout(() => {
          pending.current = null;
          if (onHome) onHome();
          else goHome();
        }, 330);
      }}
    >
      <i />
    </button>
  );
}

// ————————————————————————————————— Dynamic Island

function useNotch() {
  const [notch, setNotch] = useState(false);
  useEffect(() => {
    const p = document.createElement("div");
    p.style.cssText = "position:fixed;top:0;height:env(safe-area-inset-top,0px);width:1px;visibility:hidden;pointer-events:none";
    document.body.appendChild(p);
    setNotch(p.getBoundingClientRect().height > 20);
    p.remove();
  }, []);
  return notch;
}

function mmss(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Face ID réussi demandé par un écran verrouillé posé par-dessus (veille, audience).
const flashListeners = new Set<() => void>();
export function flashIslandUnlock() {
  flashListeners.forEach((l) => l());
}

/** Ligne d’en-tête d’un SMS d’audience : « 9 h 25. Photo du radar défloutée. … » → heure et titre. */
export function trialHeadline(text: string): { time: string; title: string } {
  const parts = text.split(/\.\s+/);
  return { time: parts[0] ?? "", title: (parts[1] ?? "").replace(/\.$/, "") };
}

export function trialProgress(items: Record<string, unknown>): MsgItem[] {
  return (Object.values(items) as MsgItem[]).filter((i) => i.kind === "msg" && i.tag === "trial").sort((a, b) => a.t - b.t);
}

/** Minuteur du centre de contrôle : sonne à l’heure, même appli fermée. Monté par GameRoot. */
export function TimerWatcher() {
  const { timerEnd, timerRinging } = useSys();
  useEffect(() => {
    if (!timerEnd) return;
    const ms = timerEnd - Date.now();
    const t = setTimeout(() => {
      setSys({ timerEnd: null, timerRinging: true });
      startTimerAlarm();
      haptic("long");
    }, Math.max(0, ms));
    return () => clearTimeout(t);
  }, [timerEnd]);
  useEffect(() => {
    if (!timerRinging) return;
    const t = setTimeout(() => stopTimer(), 30000);
    return () => clearTimeout(t);
  }, [timerRinging]);
  return null;
}
export function stopTimer() {
  stopTimerAlarm();
  setSys({ timerRinging: false, timerEnd: null });
}

export function DynamicIsland({ hidden, onOpenCall, unlocking, showVerdict, onOpenEnd }: { hidden: boolean; onOpenCall: () => void; unlocking?: boolean; showVerdict?: boolean; onOpenEnd?: () => void }) {
  const { state, now, act, toast } = useGame();
  const sys = useSys();
  const notch = useNotch();
  const [big, setBig] = useState<null | "call" | "timer" | "trial" | "music">(null);
  const [flash, setFlash] = useState(false);
  const call = state.call && state.call.state === "active" ? state.call : null;
  const music = useSyncExternalStore(subscribeMusic, currentMusic, () => null);
  const trial = trialProgress(state.items);
  const trialLive = state.status === "trial" && sys.cover !== "trial";
  const timerOn = !!sys.timerEnd || sys.timerRinging;
  useTicker(call || timerOn ? 1000 : 30000);
  useEffect(() => {
    const l = () => {
      setFlash(true);
      setTimeout(() => setFlash(false), 1000);
    };
    flashListeners.add(l);
    return () => {
      flashListeners.delete(l);
    };
  }, []);
  useEffect(() => {
    if (big === "call" && !call) setBig(null);
    if (big === "timer" && !timerOn) setBig(null);
    if (big === "trial" && !trialLive) setBig(null);
  }, [big, call, timerOn, trialLive]);
  if (hidden) return null;

  const t = now();
  const elapsed = call ? t - (call.answeredAt ?? call.startedAt) : 0;
  const timerLeft = sys.timerEnd ? sys.timerEnd - Date.now() : 0;

  // Activité principale, puis une seconde en petite bulle à droite (comme iOS).
  type K = "unlock" | "call" | "ring" | "trial" | "timer" | "verdict" | "music";
  const acts: K[] = [];
  if (unlocking || flash) acts.push("unlock");
  if (sys.timerRinging) acts.push("ring");
  if (call) acts.push("call");
  if (trialLive) acts.push("trial");
  if (sys.timerEnd) acts.push("timer");
  if (showVerdict && state.status === "ended") acts.push("verdict");
  if (music === "dance") acts.push("music");
  const main = acts[0];
  const minor = acts.find((a, i) => i > 0 && a !== "unlock" && a !== main);

  if (!main) {
    if (notch) return null;
    return <div className="island-x idle" aria-hidden />;
  }
  if (main === "unlock") {
    return (
      <div className="island-x unlock" aria-hidden>
        <svg width="16" height="18" viewBox="0 0 16 18"><rect x="1" y="8" width="14" height="10" rx="3" fill="#fff" /><path d="M4.5 8V5.5a3.5 3.5 0 017-0" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" className="shackle" /></svg>
      </div>
    );
  }

  const minorBubble = minor && (
    <button className={`island-mini ${minor}`} aria-label={minorLabel(minor)} onClick={() => {
      if (minor === "verdict") onOpenEnd?.();
      else if (minor === "music") stopMusic(0.25);
      else if (minor === "timer") setBig("timer");
      else if (minor === "call") setBig("call");
      else if (minor === "trial") setBig("trial");
    }}>
      {minor === "timer" && <TimerGlyph />}
      {minor === "call" && <span className="isl-ph sm"><Ico name="phone" size={11} /></span>}
      {minor === "music" && <span className="isl-wave" aria-hidden>{[0, 1, 2].map((i) => <i key={i} style={{ animationDelay: `${i * 0.15}s` }} />)}</span>}
      {minor === "trial" && <Gavel />}
      {minor === "verdict" && <Gavel />}
    </button>
  );

  // —— Minuteur qui sonne : l’île s’ouvre d’elle-même.
  if (main === "ring") {
    return (
      <div className="island-x big timer ring" role="alertdialog" aria-label="Minuteur terminé">
        <div className="isl-big">
          <div className="isl-row">
            <span className="isl-tglyph"><TimerGlyph /></span>
            <span style={{ flex: 1 }}><span className="isl-sub">Minuteur</span><b>Terminé</b></span>
            <button className="isl-stop" onClick={stopTimer}>Arrêter</button>
          </div>
        </div>
      </div>
    );
  }

  if (main === "call") {
    const leader = playerById(state, call!.leaderId);
    return (
      <>
        {big === "call" && <button className="island-scrim" aria-label="Réduire" onClick={() => setBig(null)} />}
        <div className={`island-x call${big === "call" ? " big" : ""}`}>
          {big !== "call" ? (
            <button className="isl-compact" onClick={() => setBig("call")} aria-label={`Appel en cours avec ${call!.contactName}, ${mmss(elapsed)}. Agrandir.`}>
              <span className="isl-ph"><Ico name="phone" size={14} /></span>
              <span className="isl-wave" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
              <span className="isl-t num">{mmss(elapsed)}</span>
            </button>
          ) : (
            <div className="isl-big" role="dialog" aria-label={`Appel avec ${call!.contactName}`}>
              <div className="isl-row">
                <span className="isl-av">{call!.contactName.charAt(0)}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="isl-sub">{call!.direction === "in" ? "Appel entrant" : "Appel sortant"} · <span className="num">{mmss(elapsed)}</span></span>
                  <b>{call!.contactName}</b>
                  {leader && <span className="isl-sub">{leader.id === state.you.id ? "Tu parles pour l’équipe" : `${leader.name} parle pour l’équipe`}</span>}
                </span>
                <span className="isl-wave lg" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />)}</span>
              </div>
              <div className="isl-btns">
                <button className="isl-red" aria-label="Raccrocher" onClick={async () => {
                  const r = await act({ type: "call-hangup" });
                  if (!r.ok) toast({ text: r.message, tone: "info" });
                  setBig(null);
                }}><Ico name="hangup" size={26} /></button>
                <button className="isl-green" aria-label="Ouvrir l’appel" onClick={() => { setBig(null); onOpenCall(); }}><Ico name="phone" size={22} /></button>
              </div>
            </div>
          )}
        </div>
        {big !== "call" && minorBubble}
      </>
    );
  }

  if (main === "trial") {
    const last = trial[trial.length - 1];
    const head = last ? trialHeadline(last.text ?? "") : null;
    const freed = trial.length >= 6;
    return (
      <>
        {big === "trial" && <button className="island-scrim" aria-label="Réduire" onClick={() => setBig(null)} />}
        <div className={`island-x live${big === "trial" ? " big" : ""}${freed ? " free" : ""}`}>
          {big !== "trial" ? (
            <button className="isl-compact" onClick={() => setBig("trial")} aria-label={`Procès en direct, étape ${trial.length} sur 6. Agrandir.`}>
              <span className="isl-lead"><Gavel /></span>
              <span className="isl-live">{freed ? "LIBRE" : <><i className="isl-dot" />DIRECT</>}</span>
            </button>
          ) : (
            <div className="isl-big" role="dialog" aria-label="Procès en direct">
              <TrialActivity steps={trial.length} head={head} compact />
            </div>
          )}
        </div>
        {big !== "trial" && minorBubble}
      </>
    );
  }

  if (main === "timer") {
    return (
      <>
        {big === "timer" && <button className="island-scrim" aria-label="Réduire" onClick={() => setBig(null)} />}
        <div className={`island-x timer${big === "timer" ? " big" : ""}`}>
          {big !== "timer" ? (
            <button className="isl-compact" onClick={() => setBig("timer")} aria-label={`Minuteur : ${mmss(timerLeft)}. Agrandir.`}>
              <span className="isl-lead"><TimerGlyph /></span>
              <span className="isl-t num orange">{mmss(timerLeft)}</span>
            </button>
          ) : (
            <div className="isl-big" role="dialog" aria-label="Minuteur">
              <div className="isl-row">
                <span className="isl-tglyph"><TimerGlyph /></span>
                <span style={{ flex: 1 }}><span className="isl-sub">Minuteur</span><b className="num orange big">{mmss(timerLeft)}</b></span>
                <button className="isl-x" aria-label="Arrêter le minuteur" onClick={() => { stopTimer(); setBig(null); }}>×</button>
              </div>
            </div>
          )}
        </div>
        {big !== "timer" && minorBubble}
      </>
    );
  }

  if (main === "verdict") {
    return (
      <>
        <div className="island-x live free">
          <button className="isl-compact" onClick={() => onOpenEnd?.()} aria-label="Max est libre. Revoir la fin de l’enquête">
            <span className="isl-lead"><Gavel /></span>
            <span className="isl-live">LIBRE</span>
          </button>
        </div>
        {minorBubble}
      </>
    );
  }

  // Musique
  return (
    <>
      {big === "music" && <button className="island-scrim" aria-label="Réduire" onClick={() => setBig(null)} />}
      <div className={`island-x music${big === "music" ? " big" : ""}`}>
        {big !== "music" ? (
          <button className="isl-compact" onClick={() => setBig("music")} aria-label="Synergie (remix) en lecture. Agrandir.">
            <span className="isl-art" aria-hidden />
            <span className="isl-wave" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
          </button>
        ) : (
          <div className="isl-big" role="dialog" aria-label="À l’écoute">
            <div className="isl-row">
              <span className="isl-art lg" aria-hidden />
              <span style={{ flex: 1, minWidth: 0 }}><b>Synergie (remix)</b><span className="isl-sub">Le Président et ses slides</span></span>
              <span className="isl-wave lg" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />)}</span>
            </div>
            <div className="isl-btns center">
              <button className="isl-play" aria-label="Pause" onClick={() => { stopMusic(0.25); setBig(null); }}>❚❚</button>
            </div>
          </div>
        )}
      </div>
      {big !== "music" && minorBubble}
    </>
  );
}

function minorLabel(k: string) {
  if (k === "timer") return "Minuteur en cours";
  if (k === "music") return "Musique en lecture : mettre en pause";
  if (k === "verdict") return "Max est libre : revoir la fin";
  if (k === "trial") return "Procès en direct";
  return "Appel en cours";
}

/**
 * Activité en direct du procès (SYS-120) : île agrandie, et carte en bas de l’écran
 * verrouillé (timeskip.tsx). Six étapes, une par SMS de l’avocat.
 */
export function TrialActivity({ steps, head, compact }: { steps: number; head: { time: string; title: string } | null; compact?: boolean }) {
  const freed = steps >= 6;
  return (
    <div className={`la-trial${compact ? " compact" : ""}${freed ? " free" : ""}`}>
      <div className="la-top">
        <span className="la-src"><span className="la-logo" aria-hidden>V</span>La Voix de Valmont</span>
        <span className={`la-badge${freed ? " ok" : ""}`}>{freed ? "TERMINÉ" : <><i className="isl-dot" />EN DIRECT</>}</span>
      </div>
      <b className="la-title">{freed ? "Maxime Duroc est libre" : "Procès de Maxime Duroc"}</b>
      <span className="la-sub">{head ? typo(`${head.time} · ${head.title}`) : `Tribunal de Valmont-sur-Deûle · ${freed ? "Audience levée" : "Ouverture de l’audience"}`}</span>
      <div className="la-steps" role="progressbar" aria-valuemin={0} aria-valuemax={6} aria-valuenow={steps} aria-label="Avancement de l’audience">
        {Array.from({ length: 6 }).map((_, i) => <i key={i} className={i < steps ? "on" : ""} />)}
      </div>
    </div>
  );
}

// ————————————————————————————————— Centre de notifications

interface NcItem {
  id: string;
  app: AppId | "systeme";
  title: string;
  body: string;
  link?: string;
  /** Minutes de fiction depuis le samedi 28 à 0:00 (négatif : la veille). */
  m: number;
  older: boolean;
}

/** Heure d’une notification, comme iOS : « maintenant », « il y a 4 min », « il y a 2 h », « 6:58 », « Hier ». */
function ncWhen(m: number, nowMin: number): string {
  const d = nowMin - m;
  if (d < 1) return "maintenant";
  if (d < 60) return `il y a ${Math.floor(d)} min`;
  const day = Math.floor(m / 1440);
  if (day === Math.floor(nowMin / 1440)) return d < 180 ? `il y a ${Math.floor(d / 60)} h` : fmtClock(m - day * 1440);
  return fmtList({ m, timed: true });
}

/** Groupe : par conversation pour Messages et WhatsUp, par appli sinon (SYS-51). */
function groupKey(n: NcItem) {
  return n.app === "messages" || n.app === "whatsup" ? `${n.app}|${n.title}` : n.app;
}
function groupBy(list: NcItem[]) {
  const m = new Map<string, NcItem[]>();
  for (const n of list) m.set(groupKey(n), [...(m.get(groupKey(n)) ?? []), n]);
  return [...m.entries()].sort((a, b) => b[1][0].m - a[1][0].m);
}

export function NotificationCenter() {
  const { state, now } = useGame();
  const { nc } = useSys();
  const [cleared, setCleared] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [confirm, setConfirm] = useState<"recent" | "older" | null>(null);
  useTicker(nc ? 20000 : 600000);
  useEffect(() => {
    if (!nc) return;
    setConfirm(null);
    const h = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nc]);
  const all = useMemo<NcItem[]>(() => {
    const live: NcItem[] = state.notifications.map((n) => ({ id: n.id, app: n.app, title: n.title, body: n.body, link: n.link, m: fictionMin(state, n.t), older: false }));
    const lock: NcItem[] = state.lockScreen.notifications.map((n) => ({ id: n.id, app: n.app, title: n.from, body: n.text, link: n.link, m: parseFictionDate(n.at)?.m ?? 0, older: true }));
    const night: NcItem[] = state.nightNotifs.map((n) => ({ id: n.id, app: n.app, title: n.title, body: n.body, link: n.link, m: parseFictionDate(n.at)?.m ?? 0, older: true }));
    return [...live, ...lock, ...night].filter((n) => !cleared.has(n.id)).sort((a, b) => b.m - a.m);
  }, [state, cleared]);
  if (!nc) return null;
  function close() {
    if (reducedMotion()) return setSys({ nc: false });
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      setSys({ nc: false });
    }, 260);
  }
  const nowMin = fictionMin(state, now());
  const recent = groupBy(all.filter((n) => !n.older));
  const older = groupBy(all.filter((n) => n.older));
  const clear = (which: "recent" | "older") => {
    const ids = all.filter((n) => n.older === (which === "older")).map((n) => n.id);
    setCleared((c) => new Set([...c, ...ids]));
    setConfirm(null);
  };
  const tap = (n: NcItem) => {
    if (!n.link) return;
    if (!state.phoneUnlocked) {
      setSys({ nc: false, pending: n.link });
      return;
    }
    setSys({ nc: false });
    go(n.link);
  };
  const renderGroups = (groups: [string, NcItem[]][]) =>
    groups.map(([k, ns]) => {
      const expanded = open === k || ns.length === 1;
      const head = ns[0];
      return (
        <section key={k} className={`ngroup${expanded ? " open" : ""}`}>
          {expanded && ns.length > 1 && (
            <div className="ng-head">
              <b>{head.app === "systeme" ? "jOS" : head.app === "messages" || head.app === "whatsup" ? head.title : APP_NAMES[head.app as AppId] ?? head.app}</b>
              <span>
                <button onClick={() => setOpen(null)}>Afficher moins</button>
                <button aria-label="Effacer ces notifications" onClick={() => setCleared((c) => new Set([...c, ...ns.map((n) => n.id)]))}>×</button>
              </span>
            </div>
          )}
          {(expanded ? ns : ns.slice(0, 1)).map((n) => (
            <button key={n.id} className="ncard" onClick={() => (!expanded ? setOpen(k) : tap(n))}>
              <span className="ic"><AppIcon id={n.app === "systeme" ? "systeme" : n.app} /></span>
              <span className="nb">
                <span className="h"><b>{typo(n.title)}</b><small>{ncWhen(n.m, nowMin)}</small></span>
                <span className="b">{typo(n.body)}</span>
                {!expanded && ns.length > 1 && <span className="more">{ns.length - 1} autre{ns.length > 2 ? "s" : ""} notification{ns.length > 2 ? "s" : ""}</span>}
              </span>
            </button>
          ))}
          {!expanded && ns.length > 1 && <i className="stack1" aria-hidden />}
          {!expanded && ns.length > 2 && <i className="stack2" aria-hidden />}
        </section>
      );
    });
  const sectionHead = (which: "recent" | "older", label: string) => (
    <div className="nc-sec">
      <h2>{label}</h2>
      {confirm === which ? (
        <button className="nc-clear on" onClick={() => clear(which)}>Effacer</button>
      ) : (
        <button className="nc-clear" aria-label={`Effacer : ${label}`} onClick={() => setConfirm(which)}>×</button>
      )}
    </div>
  );
  return (
    <div className={`nc${closing ? " out" : ""}`} role="dialog" aria-modal="true" aria-label="Centre de notifications"
      onPointerDown={(e) => { (e.currentTarget as HTMLElement).dataset.y = String(e.clientY); }}
      onPointerUp={(e) => { const y0 = Number((e.currentTarget as HTMLElement).dataset.y); if (y0 - e.clientY > 80) close(); }}>
      <Wallpaper variant="lock" dim={0.45} />
      <div className="nc-in">
        <StatusBar />
        <div className="nc-head">
          <div className="lk-date">samedi 28 novembre</div>
          <div className="lk-time num">{fictionTime(state, now())}</div>
        </div>
        <div className="nc-list">
          {all.length === 0 && <p className="nc-empty">Aucune ancienne notification</p>}
          {recent.length > 0 && older.length > 0 && sectionHead("recent", "Récentes")}
          {renderGroups(recent)}
          {older.length > 0 && sectionHead("older", "Centre de notifications")}
          {renderGroups(older)}
        </div>
      </div>
      <HomeBar onHome={close} />
    </div>
  );
}

// ————————————————————————————————— Centre de contrôle

function VSlider({ value, onChange, label, icon }: { value: number; onChange: (v: number) => void; label: string; icon: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const set = (clientY: number) => {
    const b = ref.current!.getBoundingClientRect();
    onChange(Math.min(1, Math.max(0, 1 - (clientY - b.top) / b.height)));
  };
  return (
    <div
      ref={ref}
      className="vslider"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(e.clientY); }}
      onPointerMove={(e) => { if (e.buttons) set(e.clientY); }}
      onKeyDown={(e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") onChange(Math.min(1, value + 0.1));
        if (e.key === "ArrowDown" || e.key === "ArrowLeft") onChange(Math.max(0, value - 0.1));
      }}
    >
      <b style={{ height: `${value * 100}%` }} />
      <span className="vs-ic">{icon}</span>
    </div>
  );
}

export function ControlCenter() {
  const s = useSys();
  const { state, now } = useGame();
  const [dance, setDance] = useState(false);
  const [cell, setCell] = useState(true);
  const [rot, setRot] = useState(true);
  useEffect(() => { if (s.cc) setDance(currentMusic() === "dance"); }, [s.cc]);
  useEffect(() => {
    if (state.call && state.call.state !== "ended") setDance(false);
  }, [state.call]);
  useTicker(s.cc && s.timerEnd ? 1000 : 600000);
  const [shake, setShake] = useState<string | null>(null);
  const [tool, setTool] = useState<null | "timer" | "calc">(null);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!s.cc) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });
  if (!s.cc) return null;
  function close() {
    if (reducedMotion()) return setSys({ cc: false });
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      setSys({ cc: false });
    }, 240);
  }
  // Les réglages répondent par un petit panneau, comme iOS (SYS-60).
  const tell = (text: string, icon?: string, sub?: string) => hud({ text, icon, sub });
  const nudge = (id: string) => {
    setShake(id);
    haptic("warning");
    setTimeout(() => setShake(null), 450);
  };
  const lvl = battery(state, now());
  const timerLeft = s.timerEnd ? s.timerEnd - Date.now() : 0;
  return (
    <div className={`ccx${closing ? " out" : ""}`} role="dialog" aria-modal="true" aria-label="Centre de contrôle"
      onPointerDown={(e) => { (e.currentTarget as HTMLElement).dataset.y = String(e.clientY); }}
      onPointerUp={(e) => { const y0 = Number((e.currentTarget as HTMLElement).dataset.y); if (y0 - e.clientY > 90) close(); }}>
      <button className="cc-bg" aria-label="Fermer le centre de contrôle" onClick={close} />
      <div className="cc-status" aria-hidden>
        <span>{s.airplane ? "Mode Avion" : "Orangina Mobile 4G"}</span>
        <span className="num">{lvl} %{lvl < 100 && " ⚡︎"}</span>
      </div>
      {tool === "timer" && <TimerSheet onClose={() => setTool(null)} />}
      {tool === "calc" && <CalcSheet onClose={() => setTool(null)} />}
      {!tool && (
      <div className="cc-grid">
        <div className="cc-mod conn">
          <button className={`cc-r${s.airplane ? " on orange" : ""}${shake === "air" ? " shake" : ""}`} aria-pressed={s.airplane} aria-label="Mode Avion" onClick={() => {
            const on = !s.airplane;
            setSys({ airplane: on });
            tell(on ? "Mode Avion activé" : "Mode Avion désactivé", "plane");
          }}><Plane /></button>
          <button className={`cc-r${cell && !s.airplane ? " on green" : ""}`} aria-pressed={cell && !s.airplane} aria-label="Données cellulaires" onClick={() => {
            if (s.airplane) return nudge("air");
            setCell(!cell);
            tell(cell ? "Données cellulaires désactivées" : "Données cellulaires activées", "signal");
          }}><Ico name="signal" size={20} /></button>
          <button className={`cc-r${s.airplane ? "" : " on blue"}`} aria-pressed={!s.airplane} aria-label="Wi-Fi : non connecté" onClick={() => {
            if (!state.phoneUnlocked) { tell("Wi-Fi activé", "wifi", "Non connecté"); return; }
            close();
            go("#/reglages/wifi");
          }}><Ico name="wifi" size={22} /></button>
          <button className={`cc-r${s.bluetooth ? " on blue" : ""}`} aria-pressed={s.bluetooth} aria-label="Bluetooth" onClick={() => { setSys({ bluetooth: !s.bluetooth }); tell(s.bluetooth ? "Bluetooth désactivé" : "Bluetooth activé", "bluetooth", s.bluetooth ? undefined : "Non connecté"); }}><BtGlyph /></button>
        </div>
        <div className="cc-mod music">
          <span className="mu-art" aria-hidden />
          <span className="mu-t"><b>Synergie (remix)</b><small>Le Président et ses slides</small></span>
          <span className="mu-c">
            <button aria-label="Précédent" onClick={() => {
              if (!dance) return;
              playMusic("dance", { loop: true });
            }}><Prev /></button>
            <button aria-label={dance ? "Pause" : "Lecture"} aria-pressed={dance} onClick={() => {
              if (dance) { stopMusic(0.25); setDance(false); }
              else {
                const v = s.volume < 0.08 ? 0.7 : s.volume;
                if (v !== s.volume) setSys({ volume: v });
                setVolume(v);
                setSound(true);
                playMusic("dance", { loop: true });
                setDance(true);
              }
            }}>{dance ? <Pause /> : <Play />}</button>
            <button aria-label="Suivant" onClick={() => { if (dance) { stopMusic(0.4); setDance(false); } }}><Next /></button>
          </span>
        </div>
        <button className={`cc-mod sq${s.dnd ? " on" : ""}`} aria-pressed={s.dnd} onClick={() => { setSys({ dnd: !s.dnd }); tell(s.dnd ? "Ne pas déranger désactivé" : "Ne pas déranger", "moon", s.dnd ? undefined : "Activé"); }}>
          <span className="cc-ic"><Moon /></span><span className="cc-l">Concentration<small>{s.dnd ? "Ne pas déranger" : "Désactivée"}</small></span>
        </button>
        <VSlider label="Luminosité" value={(s.brightness - 0.35) / 0.65} onChange={(v) => setSys({ brightness: 0.35 + v * 0.65 })} icon={<SunGlyph />} />
        <VSlider label="Volume" value={s.volume} onChange={(v) => { setSys({ volume: v }); setVolume(v); setSound(v > 0.03); }} icon={<Speaker />} />
        <button className="cc-mod sq" onClick={() => tell("Recopie de l’écran", "screen", "Aucun appareil à proximité")}>
          <span className="cc-ic"><Mirror /></span><span className="cc-l">Recopie</span>
        </button>
        <button className={`cc-mod one${s.torch ? " on white" : ""}`} aria-pressed={s.torch} aria-label="Lampe torche" onClick={() => { setSys({ torch: !s.torch }); haptic("light"); }}><Torch /></button>
        <button className={`cc-mod one${s.timerEnd ? " on orange" : ""}`} aria-label={s.timerEnd ? `Minuteur : ${mmss(timerLeft)}` : "Minuteur"} onClick={() => setTool("timer")}>
          {s.timerEnd ? <span className="cc-tleft num">{mmss(timerLeft)}</span> : <TimerGlyph />}
        </button>
        <button className="cc-mod one" aria-label="Calculatrice" onClick={() => setTool("calc")}><CalcGlyph /></button>
        <button className="cc-mod one" aria-label="Appareil photo" onClick={() => { unlockAudio(); setSys({ cam: true, cc: false, nc: false }); }}><CamGlyph /></button>
        <button className={`cc-mod one${rot ? " on white" : ""}`} aria-pressed={rot} aria-label="Verrouillage de l’orientation" onClick={() => { setRot(!rot); tell(rot ? "Verrouillage de l’orientation : désactivé" : "Verrouillage de l’orientation : activé", "lock"); }}><RotLock /></button>
        <button className="cc-mod one" aria-label="Capture d’écran" onClick={() => { close(); setTimeout(takeScreenshot, 420); }}><ShotGlyph /></button>
      </div>
      )}
    </div>
  );
}

// ————————————————————————————————— Capture d’écran

const shotListeners = new Set<(node: HTMLElement | null) => void>();
/** Flash, obturateur, vignette en bas à gauche (copie de l’écran affiché). */
export function takeScreenshot() {
  const src = document.querySelector<HTMLElement>(".app-view:not(.leaving) > *") ?? document.querySelector<HTMLElement>(".home-layer:not(.hid)") ?? document.querySelector<HTMLElement>(".lock-layer");
  const node = src ? (src.cloneNode(true) as HTMLElement) : null;
  node?.setAttribute("inert", "");
  playScreenshot();
  haptic("light");
  shotListeners.forEach((l) => l(node));
}

export function ScreenshotLayer() {
  const [shot, setShot] = useState<{ node: HTMLElement | null; key: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const l = (node: HTMLElement | null) => setShot({ node, key: Date.now() });
    shotListeners.add(l);
    return () => {
      shotListeners.delete(l);
    };
  }, []);
  useLayoutEffect(() => {
    if (!shot?.node || !box.current) return;
    box.current.appendChild(shot.node);
  }, [shot]);
  useEffect(() => {
    if (!shot) return;
    const t = setTimeout(() => setShot(null), 4200);
    return () => clearTimeout(t);
  }, [shot]);
  if (!shot) return null;
  const b = deviceBox();
  const width = b?.width ?? 393;
  const height = b?.height ?? 852;
  return (
    <>
      <div key={`f${shot.key}`} className="shot-flash" aria-hidden />
      <button key={`t${shot.key}`} className="shot-thumb" aria-label="Capture d’écran enregistrée. Toucher pour fermer." onClick={() => setShot(null)}>
        <div className="shot-scale" style={{ width, height }}>
          <div ref={box} className="shot-in" />
        </div>
      </button>
    </>
  );
}

// ————————————————————————————————— Boutons physiques (cadre ordinateur) et HUD de volume

const volListeners = new Set<() => void>();
/** Boutons de volume du cadre : ±1/16, avec le HUD d’iOS le long du bord gauche. */
export function bumpVolume(dir: 1 | -1) {
  unlockAudio();
  const v = Math.min(1, Math.max(0, Math.round((getVolume() + dir / 16) * 16) / 16));
  setVolume(v);
  setSound(v > 0.01);
  setSys({ volume: v });
  playSfx("key", { gain: 0.6 });
  volListeners.forEach((l) => l());
}

export function VolumeHud() {
  const { volume } = useSys();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const l = () => setShown(Date.now());
    volListeners.add(l);
    return () => {
      volListeners.delete(l);
    };
  }, []);
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(0), 1500);
    return () => clearTimeout(t);
  }, [shown]);
  if (!shown) return null;
  return (
    <div className="vol-hud" role="status" aria-label={`Volume ${Math.round(volume * 100)} %`}>
      <span className="vol-ic"><Speaker /></span>
      <span className="vol-bar"><b style={{ height: `${volume * 100}%` }} /></span>
    </div>
  );
}

/**
 * Boutons du cadre (ordinateur seulement) : action, volume +, volume −, bouton latéral
 * (veille et réveil). Posés hors de l’écran, contre la tranche.
 */
export function DeviceButtons({ onSide }: { onSide: () => void }) {
  return (
    <>
      <button className="hw hw-action" aria-label="Bouton Action" tabIndex={-1} onClick={() => { haptic("tap"); hud({ text: "Silencieux désactivé", icon: "bell" }); }} />
      <button className="hw hw-vup" aria-label="Volume plus" onClick={() => bumpVolume(1)} />
      <button className="hw hw-vdown" aria-label="Volume moins" onClick={() => bumpVolume(-1)} />
      <button className="hw hw-side" aria-label="Bouton latéral : verrouiller ou réveiller" onClick={onSide} />
    </>
  );
}

// Petits pictogrammes (originaux)
const Plane = () => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M21 15.5v-2l-7.5-4.7V4a1.5 1.5 0 00-3 0v4.8L3 13.5v2l7.5-2.3V18l-2 1.5V21l3.5-1 3.5 1v-1.5l-2-1.5v-4.8z" /></svg>;
const BtGlyph = () => <svg width="20" height="22" viewBox="0 0 24 24" aria-hidden><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" d="M7 7.5l9.5 8.5L12 20V4l4.5 4L7 16.5" /></svg>;
const Moon = () => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M14.5 3.5a8.5 8.5 0 105.9 14.6A7 7 0 0114.5 3.5z" /></svg>;
const Mirror = () => <svg width="22" height="20" viewBox="0 0 24 24" aria-hidden><rect x="5" y="3" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" /><rect x="9" y="11" width="14" height="10" rx="2" fill="currentColor" /></svg>;
const SunGlyph = () => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="4" fill="currentColor" /><g stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></g></svg>;
const Speaker = () => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15 8.5a5 5 0 010 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const Torch = () => <svg width="20" height="26" viewBox="0 0 20 26" aria-hidden><path fill="currentColor" d="M4 1h12v5l-3 4v14a1.5 1.5 0 01-1.5 1.5h-3A1.5 1.5 0 017 24V10L4 6z" /><circle cx="10" cy="14" r="1.6" fill="#888" /></svg>;
export const TimerGlyph = () => <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 13V8.5M10 2.5h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const CalcGlyph = () => <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden><rect x="2" y="1" width="18" height="22" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><rect x="5.5" y="4.5" width="11" height="4" rx="1" fill="currentColor" /><g fill="currentColor">{[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={6.5 + c * 4.5} cy={12.5 + r * 3.6} r="1.3" />))}</g></svg>;
const CamGlyph = () => <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden><path fill="currentColor" d="M3 6h4l2-3h6l2 3h4a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0121 20H3a1.5 1.5 0 01-1.5-1.5v-11A1.5 1.5 0 013 6z" /><circle cx="12" cy="12.5" r="4" fill="#3a3a3c" /></svg>;
const RotLock = () => <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M19.5 12a7.5 7.5 0 11-2.2-5.3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M17.8 3.5v3.6h-3.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><rect x="8.6" y="11" width="6.8" height="5.2" rx="1.2" fill="currentColor" /><path d="M10 11V9.6a2 2 0 014 0V11" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;
const ShotGlyph = () => <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M4 9V5.5A1.5 1.5 0 015.5 4H9M15 4h3.5A1.5 1.5 0 0120 5.5V9M20 15v3.5a1.5 1.5 0 01-1.5 1.5H15M9 20H5.5A1.5 1.5 0 014 18.5V15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="12" r="2.6" fill="currentColor" /></svg>;
const Play = () => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d="M7 4.5v15l12-7.5z" fill="currentColor" /></svg>;
const Pause = () => <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" /><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" /></svg>;
const Prev = () => <svg width="22" height="20" viewBox="0 0 28 24" aria-hidden><path d="M13 12l10-7v14zM3 12l10-7v14z" fill="currentColor" /></svg>;
const Next = () => <svg width="22" height="20" viewBox="0 0 28 24" aria-hidden><path d="M15 12L5 5v14zM25 12L15 5v14z" fill="currentColor" /></svg>;
/** Marteau de juge (activité en direct de l’audience). */
export const Gavel = () => <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><path d="M13.2 3.3l6.4 6.4-2.1 2.1-6.4-6.4zM9.6 6.9l6.4 6.4-2.1 2.1-6.4-6.4z" fill="currentColor" /><path d="M11.9 10.8l1.4 1.4-7.5 7.5a1 1 0 01-1.4-1.4z" fill="currentColor" /><rect x="12" y="19" width="9" height="2.4" rx="1.2" fill="currentColor" /></svg>;
