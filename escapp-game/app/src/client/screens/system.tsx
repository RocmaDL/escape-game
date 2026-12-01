"use client";

// Couche système du faux iPhone : transitions d’applis (zoom depuis l’icône, poussée latérale,
// retour par le bord gauche), barre d’accueil, Dynamic Island, centre de notifications,
// centre de contrôle. Styles : ./system.css.
import "./system.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { AppId, FictionNotif } from "@/shared/types";
import { fictionTime, playerById, useGame, useTicker } from "../game";
import { go } from "../router";
import { currentMusic, playMusic, setSound, setVolume, stopMusic, subscribeMusic, unlockAudio, vibrate } from "../sound";
import { AppIcon, APP_NAMES, Ico } from "../ui/icons";
import { reducedMotion, setSys, useSys, Wallpaper } from "../ui/ios";
import { CalcSheet, TimerSheet } from "./tools";

// ————————————————————————————————— Position des icônes (pour le zoom d’ouverture)

type Rect = { x: number; y: number; w: number; h: number };
const iconRects = new Map<string, Rect>();

function deviceBox(el: Element | null): DOMRect | null {
  const d = el?.closest(".device") ?? document.querySelector(".device");
  return d ? d.getBoundingClientRect() : null;
}

/** Mémorise l’icône touchée, puis ouvre l’appli. */
export function launch(app: string, el: HTMLElement | null, hash = `#/${app}`) {
  if (el) {
    const dev = deviceBox(el);
    const r = el.getBoundingClientRect();
    if (dev) iconRects.set(app, { x: r.left - dev.left, y: r.top - dev.top, w: r.width, h: r.height });
  }
  go(hash);
}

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
      return;
    }
    const dev = appRef.current ?? homeRef.current;
    const box = deviceBox(dev);
    const W = box?.width ?? 393;
    const H = box?.height ?? 852;
    const rect = iconRects.get(b || a) ?? { x: W / 2 - 30, y: H / 2 - 30, w: 60, h: 60 };
    const ease = "cubic-bezier(.2,.85,.25,1)";
    const clipOf = (r: Rect, rad: number) => `inset(${r.y}px ${W - r.x - r.w}px ${H - r.y - r.h}px ${r.x}px round ${rad}px)`;
    counter.current++;
    if (k === "open" && appRef.current) {
      appRef.current.animate(
        [
          { clipPath: clipOf(rect, 14), opacity: 0.2, transform: "scale(1.02)" },
          { opacity: 1, offset: 0.35 },
          { clipPath: `inset(0px 0px 0px 0px round 0px)`, opacity: 1, transform: "scale(1)" },
        ],
        { duration: 430, easing: ease },
      );
      homeRef.current?.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(1.08)", opacity: 0.3 }], { duration: 430, easing: ease });
      setAnimHome(true);
      setGhost({ app: b, rect, dir: "in" });
      setTimeout(() => {
        setAnimHome(false);
        setGhost(null);
      }, 440);
      setLeaving(null);
    } else if (k === "close") {
      setLeaving({ route: p, kind: k, n: counter.current });
      setAnimHome(true);
      homeRef.current?.animate([{ transform: "scale(1.08)", opacity: 0.4 }, { transform: "scale(1)", opacity: 1 }], { duration: 400, easing: ease });
      setGhost({ app: a, rect, dir: "out" });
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
      const r = iconRects.get(appOf(leaving.route)) ?? { x: W / 2 - 30, y: H / 2 - 30, w: 60, h: 60 };
      anim = el.animate(
        [
          { clipPath: `inset(0px 0px 0px 0px round 48px)`, opacity: 1 },
          { opacity: 1, offset: 0.6 },
          { clipPath: `inset(${r.y}px ${W - r.x - r.w}px ${H - r.y - r.h}px ${r.x}px round 14px)`, opacity: 0 },
        ],
        { duration: 400, easing: ease, fill: "forwards" },
      );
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

  useLayoutEffect(() => {
    if (!ghost || !ghostRef.current) return;
    const el = ghostRef.current;
    const box = deviceBox(el);
    const W = box?.width ?? 393;
    const H = box?.height ?? 852;
    const r = ghost.rect;
    const s = Math.max(W / r.w, H / r.h);
    const from = { transform: "translate(0,0) scale(1)", opacity: 1 };
    const to = { transform: `translate(${W / 2 - (r.x + r.w / 2)}px, ${H / 2 - (r.y + r.h / 2)}px) scale(${s * 0.5})`, opacity: 0 };
    el.animate(ghost.dir === "in" ? [from, to] : [{ ...to, opacity: 0 }, { opacity: 0, offset: 0.6 }, from], { duration: ghost.dir === "in" ? 300 : 400, easing: "cubic-bezier(.2,.85,.25,1)", fill: "forwards" });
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

/** Couche de l’appli ouverte, avec le glissement depuis le bord gauche pour revenir. */
function AppView({ children, refEl, route, over }: { children: ReactNode; refEl: React.RefObject<HTMLDivElement | null>; route: string[]; over: boolean }) {
  const drag = useRef<{ x0: number; y0: number; id: number; on: boolean; left: number; w: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    const el = refEl.current;
    if (!el || e.button > 0) return;
    const box = el.getBoundingClientRect();
    if (e.clientX - box.left > 24) return;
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

export function SystemGestures({ inApp, allowTop, unlocked }: { inApp: boolean; allowTop: boolean; unlocked: boolean }) {
  const st = useRef({ inApp, allowTop, unlocked });
  st.current = { inApp, allowTop, unlocked };
  useEffect(() => {
    const dev = document.querySelector<HTMLElement>(".device");
    if (!dev) return;
    let t: { x: number; y: number; zone: "top-l" | "top-r" | "bottom"; id: number } | null = null;
    const down = (e: PointerEvent) => {
      const b = dev.getBoundingClientRect();
      const x = e.clientX - b.left;
      const y = e.clientY - b.top;
      const safeTop = parseFloat(getComputedStyle(dev).getPropertyValue("--safe-t-px")) || 0;
      if (st.current.allowTop && y < 44 + safeTop) t = { x: e.clientX, y: e.clientY, zone: x < b.width * 0.5 ? "top-l" : "top-r", id: e.pointerId };
      else if (st.current.inApp && y > b.height - 30) t = { x: e.clientX, y: e.clientY, zone: "bottom", id: e.pointerId };
      else t = null;
    };
    const move = (e: PointerEvent) => {
      if (!t || e.pointerId !== t.id || t.zone !== "bottom") return;
      const dy = Math.min(0, e.clientY - t.y);
      const app = dev.querySelector<HTMLElement>(".app-view:not(.leaving)");
      if (app && dy < -8) {
        const s = Math.max(0.6, 1 + dy / 900);
        app.style.transform = `translateY(${dy / 2.2}px) scale(${s})`;
        app.style.borderRadius = "40px";
        app.style.overflow = "hidden";
      }
    };
    const up = (e: PointerEvent) => {
      if (!t || e.pointerId !== t.id) return;
      const dy = e.clientY - t.y;
      const dx = e.clientX - t.x;
      const zone = t.zone;
      t = null;
      if (zone === "bottom") {
        const app = dev.querySelector<HTMLElement>(".app-view:not(.leaving)");
        if (app) {
          app.style.transform = "";
          app.style.borderRadius = "";
          app.style.overflow = "";
        }
        if (dy < -50) go("#/");
        return;
      }
      if (dy > 36 && Math.abs(dx) < dy * 1.2) {
        if (zone === "top-l") setSys({ nc: true, cc: false });
        if (zone === "top-r") setSys({ cc: true, nc: false });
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

/** Barre d’accueil : glisser vers le haut (ou toucher) = retour à l’écran d’accueil. */
export function HomeBar({ light = false, onHome }: { light?: boolean; onHome?: () => void }) {
  const [tip, setTip] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem("afw:tip:home")) return;
      const t = setTimeout(() => setTip(true), 1200);
      const t2 = setTimeout(() => {
        setTip(false);
        localStorage.setItem("afw:tip:home", "1");
      }, 6500);
      return () => {
        clearTimeout(t);
        clearTimeout(t2);
      };
    } catch {
      /* rien */
    }
  }, []);
  return (
    <>
      {tip && <div className="home-tip" aria-hidden>Glissez vers le haut pour revenir à l’accueil</div>}
      <button className={`homebar${light ? " light" : ""}`} aria-label="Écran d’accueil" onClick={() => (onHome ? onHome() : go("#/"))}>
        <i />
      </button>
    </>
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

export function DynamicIsland({ hidden, onOpenCall, unlocking }: { hidden: boolean; onOpenCall: () => void; unlocking?: boolean }) {
  const { state, now, act, toast } = useGame();
  const notch = useNotch();
  const [big, setBig] = useState(false);
  const call = state.call && state.call.state === "active" ? state.call : null;
  const music = useSyncExternalStore(subscribeMusic, currentMusic, () => null);
  useTicker(call ? 1000 : 60000);
  useEffect(() => {
    if (!call) setBig(false);
  }, [call]);
  if (hidden) return null;
  const leader = call ? playerById(state, call.leaderId) : null;
  const elapsed = call ? now() - (call.answeredAt ?? call.startedAt) : 0;
  if (!call && !unlocking && music === "dance") {
    return (
      <div className="island-x music">
        <button className="isl-compact" onClick={() => stopMusic(0.25)} aria-label="Synergie (remix) en lecture. Mettre en pause.">
          <span className="isl-wave" aria-hidden>{[0, 1, 2, 3].map((i) => <i key={i} style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
          <span className="isl-t">Synergie</span>
        </button>
      </div>
    );
  }
  if (!call && !unlocking) {
    if (notch) return null;
    return <div className="island-x idle" aria-hidden />;
  }
  if (unlocking && !call) {
    return (
      <div className="island-x unlock" aria-hidden>
        <svg width="16" height="18" viewBox="0 0 16 18"><rect x="1" y="8" width="14" height="10" rx="3" fill="#fff" /><path d="M4.5 8V5.5a3.5 3.5 0 017-0" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" className="shackle" /></svg>
      </div>
    );
  }
  return (
    <>
      {big && <button className="island-scrim" aria-label="Réduire" onClick={() => setBig(false)} />}
      <div className={`island-x call${big ? " big" : ""}`}>
        {!big ? (
          <button className="isl-compact" onClick={() => setBig(true)} aria-label={`Appel en cours avec ${call!.contactName}, ${mmss(elapsed)}. Agrandir.`}>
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
                {leader && <span className="isl-sub">Mené par {leader.id === state.you.id ? "toi" : leader.name}</span>}
              </span>
              <span className="isl-wave lg" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />)}</span>
            </div>
            <div className="isl-btns">
              <button className="isl-red" aria-label="Raccrocher" onClick={async () => {
                const r = await act({ type: "call-hangup" });
                if (!r.ok) toast({ text: r.message, tone: "info" });
                setBig(false);
              }}><Ico name="hangup" size={26} /></button>
              <button className="isl-green" aria-label="Ouvrir l’appel" onClick={() => { setBig(false); onOpenCall(); }}><Ico name="phone" size={22} /></button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ————————————————————————————————— Centre de notifications

function groupByApp(list: FictionNotif[]) {
  const m = new Map<string, FictionNotif[]>();
  for (const n of list) m.set(n.app, [...(m.get(n.app) ?? []), n]);
  return [...m.entries()].sort((a, b) => b[1][0].t - a[1][0].t);
}

export function NotificationCenter() {
  const { state, now } = useGame();
  const { nc } = useSys();
  const [cleared, setCleared] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!nc) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });
  const list = useMemo(() => [...state.notifications].filter((n) => !cleared.has(n.id)).sort((a, b) => b.t - a.t), [state.notifications, cleared]);
  if (!nc) return null;
  function close() {
    if (reducedMotion()) return setSys({ nc: false });
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      setSys({ nc: false });
    }, 260);
  }
  const groups = groupByApp(list);
  const t = fictionTime(state, now());
  return (
    <div className={`nc${closing ? " out" : ""}`} role="dialog" aria-modal="true" aria-label="Centre de notifications"
      onPointerDown={(e) => { (e.currentTarget as HTMLElement).dataset.y = String(e.clientY); }}
      onPointerUp={(e) => { const y0 = Number((e.currentTarget as HTMLElement).dataset.y); if (y0 - e.clientY > 80) close(); }}>
      <Wallpaper variant="lock" dim={0.45} />
      <div className="nc-in">
        <div className="nc-head">
          <div className="lk-date">samedi 28 novembre</div>
          <div className="lk-time num">{t}</div>
        </div>
        <div className="nc-list">
          {groups.length === 0 && <p className="nc-empty">Aucune ancienne notification</p>}
          {groups.map(([app, ns]) => {
            const expanded = open === app || ns.length === 1;
            return (
              <section key={app} className={`ngroup${expanded ? " open" : ""}`}>
                {expanded && ns.length > 1 && (
                  <div className="ng-head">
                    <b>{app === "systeme" ? "jOS" : APP_NAMES[app as AppId] ?? app}</b>
                    <span>
                      <button onClick={() => setOpen(null)}>Afficher moins</button>
                      <button aria-label="Effacer ces notifications" onClick={() => setCleared((c) => new Set([...c, ...ns.map((n) => n.id)]))}>×</button>
                    </span>
                  </div>
                )}
                {(expanded ? ns : ns.slice(0, 1)).map((n) => (
                  <button key={n.id} className="ncard" onClick={() => {
                    if (!expanded) return setOpen(app);
                    if (!state.phoneUnlocked) {
                      setSys({ nc: false, pending: n.link });
                      return;
                    }
                    setSys({ nc: false });
                    go(n.link);
                  }}>
                    <span className="ic"><AppIcon id={n.app === "systeme" ? "app" : n.app} /></span>
                    <span className="nb">
                      <span className="h"><b>{n.title}</b><small>{fictionTime(state, n.t)}</small></span>
                      <span className="b">{n.body}</span>
                      {!expanded && ns.length > 1 && <span className="more">{ns.length - 1} autre{ns.length > 2 ? "s" : ""} notification{ns.length > 2 ? "s" : ""}</span>}
                    </span>
                  </button>
                ))}
                {!expanded && ns.length > 1 && <i className="stack1" aria-hidden />}
                {!expanded && ns.length > 2 && <i className="stack2" aria-hidden />}
              </section>
            );
          })}
        </div>
        <button className="nc-close" onClick={close}>Fermer</button>
      </div>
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
  const [msg, setMsg] = useState("");
  const { state } = useGame();
  const [dance, setDance] = useState(false);
  useEffect(() => { if (s.cc) setDance(currentMusic() === "dance"); }, [s.cc]);
  useEffect(() => {
    if (state.call && state.call.state !== "ended") setDance(false);
  }, [state.call]);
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
  const say = (t: string, id?: string) => {
    setMsg(t);
    if (id) {
      setShake(id);
      vibrate([30, 40, 30]);
      setTimeout(() => setShake(null), 450);
    }
  };
  return (
    <div className={`ccx${closing ? " out" : ""}`} role="dialog" aria-modal="true" aria-label="Centre de contrôle"
      onPointerDown={(e) => { (e.currentTarget as HTMLElement).dataset.y = String(e.clientY); }}
      onPointerUp={(e) => { const y0 = Number((e.currentTarget as HTMLElement).dataset.y); if (y0 - e.clientY > 90) close(); }}>
      <button className="cc-bg" aria-label="Fermer le centre de contrôle" onClick={close} />
      {tool === "timer" && <TimerSheet onClose={() => setTool(null)} />}
      {tool === "calc" && <CalcSheet onClose={() => setTool(null)} />}
      {!tool && (
      <div className="cc-grid">
        <div className="cc-mod conn">
          <button className={`cc-r${shake === "air" ? " shake" : ""}`} aria-pressed={false} aria-label="Mode Avion" onClick={() => say("Mode Avion : la police a dit non.", "air")}><Plane /></button>
          <button className="cc-r on green" aria-pressed aria-label="Données cellulaires" onClick={() => say("Données cellulaires : une barre, deux les jours de fête.")}><Ico name="signal" size={20} /></button>
          <button className="cc-r on blue" aria-pressed aria-label="Wi-Fi" onClick={() => {
            if (!state.phoneUnlocked) { say("Déverrouille le téléphone pour voir les réseaux."); return; }
            close();
            go("#/reglages/wifi");
          }}><Ico name="wifi" size={22} /></button>
          <button className={`cc-r${s.bluetooth ? " on blue" : ""}`} aria-pressed={s.bluetooth} aria-label="Bluetooth" onClick={() => { setSys({ bluetooth: !s.bluetooth }); say(s.bluetooth ? "Bluetooth désactivé. Les écouteurs restent perdus." : "Bluetooth activé. Recherche des écouteurs… toujours introuvables."); }}><BtGlyph /></button>
        </div>
        <div className="cc-mod music">
          <span className="mu-art" aria-hidden />
          <span className="mu-t"><b>Synergie (remix)</b><small>Le Président et ses slides</small></span>
          <span className="mu-c">
            <button aria-label="Précédent" onClick={() => say("Impossible de revenir en arrière. Ni sur la musique ni sur la soirée.")}>⏮</button>
            <button aria-label={dance ? "Pause" : "Lecture"} aria-pressed={dance} onClick={() => {
              if (dance) { stopMusic(0.25); setDance(false); say("Pause. Le plafond redevient silencieux."); }
              else {
                const v = s.volume < 0.08 ? 0.7 : s.volume;
                if (v !== s.volume) setSys({ volume: v });
                setVolume(v);
                setSound(true);
                playMusic("dance", { loop: true });
                setDance(true);
                say("Synergie (remix). Le planton tape du pied, à contrecœur.");
              }
            }}>{dance ? "⏸" : "▶"}</button>
            <button aria-label="Suivant" onClick={() => say("Titre suivant : silence réglementaire.")}>⏭</button>
          </span>
        </div>
        <button className={`cc-mod sq${s.dnd ? " on" : ""}`} aria-pressed={s.dnd} onClick={() => { setSys({ dnd: !s.dnd }); say(s.dnd ? "Concentration désactivée." : "Ne pas déranger… sauf Maman, qui a contourné le réglage."); }}>
          <span className="cc-ic"><Moon /></span><span className="cc-l">Concentration</span>
        </button>
        <button className="cc-mod sq" onClick={() => say("Recopie de l’écran : aucun téléviseur dans la cellule. Étonnant.")}>
          <span className="cc-ic"><Mirror /></span><span className="cc-l">Recopie</span>
        </button>
        <VSlider label="Luminosité" value={(s.brightness - 0.35) / 0.65} onChange={(v) => setSys({ brightness: 0.35 + v * 0.65 })} icon={<SunGlyph />} />
        <VSlider label="Volume" value={s.volume} onChange={(v) => { setSys({ volume: v }); setVolume(v); setSound(v > 0.03); }} icon={<Speaker />} />
        <button className={`cc-mod one${s.torch ? " on white" : ""}`} aria-pressed={s.torch} aria-label="Lampe torche" onClick={() => { setSys({ torch: !s.torch }); say(s.torch ? "" : "La lampe éclaire le plafond. Il est gris. Comme le reste."); }}><Torch /></button>
        <button className="cc-mod one" aria-label="Minuteur" onClick={() => setTool("timer")}><TimerGlyph /></button>
        <button className="cc-mod one" aria-label="Calculatrice" onClick={() => setTool("calc")}><CalcGlyph /></button>
        <button className="cc-mod one" aria-label="Appareil photo" onClick={() => { unlockAudio(); setSys({ cam: true, cc: false, nc: false }); }}><CamGlyph /></button>
      </div>
      )}
      <p className="cc-msg" role="status" aria-live="polite">{msg}</p>
    </div>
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
const TimerGlyph = () => <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 13V8.5M10 2.5h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const CalcGlyph = () => <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden><rect x="2" y="1" width="18" height="22" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><rect x="5.5" y="4.5" width="11" height="4" rx="1" fill="currentColor" /><g fill="currentColor">{[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={6.5 + c * 4.5} cy={12.5 + r * 3.6} r="1.3" />))}</g></svg>;
const CamGlyph = () => <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden><path fill="currentColor" d="M3 6h4l2-3h6l2 3h4a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0121 20H3a1.5 1.5 0 01-1.5-1.5v-11A1.5 1.5 0 013 6z" /><circle cx="12" cy="12.5" r="4" fill="#3a3a3c" /></svg>;
