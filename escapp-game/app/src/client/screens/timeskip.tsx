"use client";

// Écrans verrouillés posés par-dessus le téléphone déjà ouvert (Système B) :
//   - l’audience (SYS-120) : le téléphone se verrouille, saut dans le temps (7:xx → 9:00, la
//     batterie se remplit, le jour se lève, « Deux heures plus tard »), puis le procès se suit
//     par les SMS de l’avocat sur l’écran verrouillé et par une activité en direct ;
//   - l’épilogue (SYS-121) : « Vous êtes libre », les messages de la fin arrivent un à un sur
//     l’écran verrouillé, puis la carte « La vérité » monte (overlays.tsx) ;
//   - la veille (SYS-73) : écran assombri après 90 s sans toucher, éteint après 3 min ; le
//     réveil montre ce qui est arrivé entre-temps, un glissement suffit (Face ID).
// Toujours dans la fiction, sauf la légende « Deux heures plus tard » (couche application).
// Styles : ./timeskip.css (préfixe llk-, tsk-).
import "./timeskip.css";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AppId, ArticleItem, ClientState, Item, MailItem, MsgItem } from "@/shared/types";
import { fmtClock } from "@/shared/fiction-date";
import { battery, fictionMin, useGame, useTicker } from "../game";
import { go } from "../router";
import { haptic, playLock, playNotif, playTimeSkip, playUnlock, playVerdict, startAmbience, stopAmbience, unlockAudio } from "../sound";
import { dismissAllAlerts } from "../ui/alert";
import { AppIcon } from "../ui/icons";
import { getSys, setSys, useSys, Wallpaper, WallpaperDepth } from "../ui/ios";
import { typo } from "../ui/typo";
import { flashIslandUnlock, stopTimer, TrialActivity, trialHeadline, trialProgress } from "./system";

// ————————————————————————————————— Écran verrouillé « vivant »

export interface LockNote {
  id: string;
  app: AppId | "systeme";
  title: string;
  body: string;
  /** Heure affichée (« maintenant », « 9:12 »). */
  when: string;
  link?: string;
}

const AV = "Maître Lacombe-Fontaine";

function LockLike({
  tone = "night",
  clock,
  notes,
  activity,
  weather = "☂︎ 9°",
  caption,
  dark,
  onUnlock,
  onOpen,
  children,
}: {
  tone?: "night" | "morning";
  clock: string;
  notes: LockNote[];
  activity?: ReactNode;
  weather?: string;
  caption?: string;
  dark?: boolean;
  onUnlock: () => void;
  onOpen?: (n: LockNote) => void;
  children?: ReactNode;
}) {
  const { state, now } = useGame();
  const { torch } = useSys();
  const drag = useRef<{ y: number; id: number } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const lvl = battery(state, now());
  const unlock = (then?: () => void) => {
    if (leaving) return;
    setLeaving(true);
    flashIslandUnlock();
    playUnlock();
    haptic("light");
    setTimeout(() => {
      onUnlock();
      then?.();
    }, 380);
  };
  // Entre l’horloge et l’activité en direct, trois cartes au plus ; le reste se résume (iOS).
  const shown = notes.slice(0, activity ? 3 : 4);
  const rest = notes.length - shown.length;
  return (
    <div
      className={`llk ${tone}${leaving ? " out" : ""}${dark ? " dark" : ""}`}
      role="dialog"
      aria-label="Écran verrouillé"
      onPointerDown={(e) => { drag.current = { y: e.clientY, id: e.pointerId }; }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (d && d.id === e.pointerId && d.y - e.clientY > 40) unlock();
      }}
    >
      <Wallpaper variant="lock" tone={tone} />
      <div className="llk-status" aria-hidden>
        <span>Orangina</span>
        <span className="llk-bat num">{lvl} %<i><b style={{ width: `${Math.max(6, lvl)}%` }} /></i></span>
      </div>
      <div className="llk-top">
        <span className={`llk-lock${leaving ? " open" : ""}`} aria-hidden>
          <svg width="14" height="18" viewBox="0 0 16 20"><rect x="1" y="9" width="14" height="10" rx="3" fill="currentColor" /><path className="llk-shackle" d="M4.5 9V6.5a3.5 3.5 0 017 0V9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </span>
        <div className="llk-date">samedi 28 novembre <span className="llk-w">{weather}</span></div>
        <div className="llk-clock num" aria-live="off">{clock}</div>
      </div>
      <WallpaperDepth tone={tone} />
      {children}
      <div className="llk-list" aria-live="polite">
        {shown.map((n) => (
          <button key={n.id} className="ncard llk-note" onClick={() => (onOpen ? unlock(() => onOpen(n)) : unlock())}>
            <span className="ic"><AppIcon id={n.app === "systeme" ? "systeme" : n.app} /></span>
            <span className="nb">
              <span className="h"><b>{typo(n.title)}</b><small>{n.when}</small></span>
              <span className="b">{typo(n.body)}</span>
            </span>
          </button>
        ))}
        {rest > 0 && <p className="llk-more">{rest} autre{rest > 1 ? "s" : ""} notification{rest > 1 ? "s" : ""}</p>}
      </div>
      {activity && <div className="llk-activity">{activity}</div>}
      <div className="llk-bottom">
        <button className={`llk-round${torch ? " on" : ""}`} aria-label="Lampe torche" onClick={(e) => { e.stopPropagation(); unlockAudio(); setSys({ torch: !torch }); haptic("light"); }}>
          <svg width="16" height="22" viewBox="0 0 20 26" aria-hidden><path fill="currentColor" d="M4 1h12v5l-3 4v14a1.5 1.5 0 01-1.5 1.5h-3A1.5 1.5 0 017 24V10L4 6z" /></svg>
        </button>
        {/* Bible §8.7 : « balayer vers le haut, ou toucher la barre Déverrouiller ». En partie à
            l’aveugle, la seule consigne écrite ne se lisait pas comme un bouton : c’est une pastille
            du même matériau que la lampe et l’appareil photo, avec son libellé. */}
        <button className="llk-hint" aria-label="Déverrouiller (ou balayez vers le haut)" onClick={(e) => { e.stopPropagation(); unlock(); }}>
          <svg width="12" height="8" viewBox="0 0 12 8" aria-hidden><path d="M1.5 6.5L6 2l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Déverrouiller
        </button>
        <button className="llk-round" aria-label="Appareil photo" onClick={(e) => { e.stopPropagation(); unlockAudio(); setSys({ cam: true }); }}>
          <svg width="22" height="20" viewBox="0 0 24 22" aria-hidden><path fill="currentColor" d="M3 6h4l2-3h6l2 3h4a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0121 20H3a1.5 1.5 0 01-1.5-1.5v-11A1.5 1.5 0 013 6z" /></svg>
        </button>
      </div>
      <button className="homebar llk-homebar" aria-label="Déverrouiller" onClick={() => unlock()}><i /></button>
      {caption && <p className="tsk-caption" aria-live="polite">{caption}</p>}
    </div>
  );
}

/** Notification d’écran verrouillé tirée d’un élément livré (message, mail, article). */
function noteOf(state: ClientState, it: Item, when: string): LockNote | null {
  if (it.kind === "msg") {
    const th = state.threads.find((t) => t.id === it.thread);
    if (!th) return null;
    const m = it as MsgItem;
    const body = (th.group && m.from !== "me" ? `${m.from} : ` : "") + (m.text || m.voice?.transcript || "📎 Pièce jointe");
    return { id: it.id, app: th.app, title: th.title, body, when, link: `#/${th.app}/${th.id}` };
  }
  if (it.kind === "mail") {
    const m = it as MailItem;
    return { id: it.id, app: "gmaille", title: m.from, body: m.subject, when, link: `#/gmaille/${m.id}` };
  }
  if (it.kind === "article") {
    const a = it as ArticleItem;
    return { id: it.id, app: a.site === "La Voix de Valmont" ? "lavoix" : "navigateur", title: a.site, body: a.title, when, link: `#/navigateur/${a.id}` };
  }
  return null;
}

// ————————————————————————————————— Audience

/** Heure de la fiction, rafraîchie chaque seconde (l’horloge file à 2 min par seconde pendant l’audience). */
function useClockMin() {
  const { state, now } = useGame();
  useTicker(500);
  return fictionMin(state, now());
}

/**
 * Écran verrouillé de l’audience. `animate` : la transition vient d’avoir lieu sous les yeux du
 * joueur (verrouillage, saut dans le temps) ; sinon (rechargement), on arrive directement au direct.
 */
export function TrialCover({ animate }: { animate: boolean }) {
  const { state, now } = useGame();
  const nowMin = useClockMin();
  const [phase, setPhase] = useState<"off" | "skip" | "live">(animate ? "off" : "live");
  const from = useRef(fictionMin(state, now() - 1500));
  const t0 = useRef(0);
  const [shownMin, setShownMin] = useState(animate ? from.current : nowMin);
  const msgs = trialProgress(state.items);
  const heard = useRef(new Set<string>(animate ? [] : msgs.map((m) => m.id)));

  // Verrouillage (écran noir, bruit de verrou), puis saut dans le temps.
  useEffect(() => {
    if (!animate) return;
    dismissAllAlerts();
    // Deux heures passent : un minuteur lancé avant aurait sonné depuis longtemps.
    stopTimer();
    playLock();
    const a = setTimeout(() => {
      setPhase("skip");
      t0.current = performance.now();
      playTimeSkip();
    }, 750);
    const b = setTimeout(() => setPhase("live"), 750 + 3000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [animate]);

  // Les chiffres défilent jusqu’à l’heure réelle de la fiction (9:00, puis l’accéléré).
  useEffect(() => {
    if (phase !== "skip") {
      if (phase === "live") setShownMin(nowMin);
      return;
    }
    let raf = 0;
    const step = () => {
      const p = Math.min(1, (performance.now() - t0.current) / 2600);
      const e = 1 - Math.pow(1 - p, 3);
      const target = Math.max(9 * 60, fictionMin(state, now()));
      setShownMin(Math.round(from.current + (target - from.current) * e));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase, nowMin, state, now]);

  useEffect(() => {
    startAmbience("court");
    return () => stopAmbience(2);
  }, []);

  // Chaque SMS de l’avocat sonne et fait vibrer, une fois l’écran rallumé.
  useEffect(() => {
    if (phase !== "live") return;
    const fresh = msgs.filter((m) => !heard.current.has(m.id));
    if (!fresh.length) return;
    fresh.forEach((m) => heard.current.add(m.id));
    if (msgs.length >= 6 && fresh.some((m) => m === msgs[5])) {
      playVerdict();
      haptic("verdict");
    } else {
      playNotif("messages");
      haptic("notif");
    }
  }, [phase, msgs]);

  const notes: LockNote[] = phase === "live" ? [...msgs].reverse().map((m) => ({ id: m.id, app: "messages", title: AV, body: m.text ?? "", when: fmtClock(fictionMin(state, m.t)), link: "#/messages/t-avocat" })) : [];
  const last = msgs[msgs.length - 1];
  const morning = phase !== "off";
  return (
    <>
      <LockLike
        tone={morning ? "morning" : "night"}
        clock={fmtClock(phase === "live" ? nowMin : shownMin)}
        notes={notes}
        dark={phase === "off"}
        weather="☂︎ 9°"
        caption={phase === "skip" ? "Deux heures plus tard" : undefined}
        activity={phase === "live" ? <TrialActivity steps={msgs.length} head={last ? trialHeadline(last.text ?? "") : null} /> : undefined}
        // Le verdict a pu arriver pendant l’animation : ne pas effacer l’épilogue qui l’a remplacé.
        onUnlock={() => getSys().cover === "trial" && setSys({ cover: null })}
        onOpen={(n) => n.link && go(n.link)}
      />
      {phase === "skip" && <ChargeRing from={Math.min(99, battery(state, now() - 2000))} />}
    </>
  );
}

/** Anneau de charge qui se remplit pendant le saut dans le temps. */
function ChargeRing({ from }: { from: number }) {
  return (
    <div className="tsk-charge" aria-hidden style={{ ["--from" as string]: `${from}%` }}>
      <span className="tsk-ring" />
      <span className="tsk-pct">⚡︎</span>
    </div>
  );
}

// ————————————————————————————————— Épilogue

/**
 * Après le verdict : les messages livrés à la fin arrivent un à un sur l’écran verrouillé,
 * puis `onDone` fait monter la carte « La vérité ». Toucher l’écran passe la séquence.
 */
export function EpilogueCover({ onDone }: { onDone: () => void }) {
  const { state } = useGame();
  const nowMin = useClockMin();
  const [n, setN] = useState(0);
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  // Ce qui est arrivé avec la fin (Camille, Jojo, Maman, La Voix…), dans l’ordre de livraison.
  const finals = useMemo(() => {
    const end = state.endedAt ?? 0;
    const order = ["art-final", "cam-fin", "jo-fin", "mam-fin"];
    return (Object.values(state.items) as Item[])
      .filter((i) => i.t >= end - 4000 && (i.kind === "msg" || i.kind === "mail" || i.kind === "article") && !(i.kind === "msg" && (i as MsgItem).from === "me"))
      .sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99) || a.t - b.t)
      .map((i) => noteOf(state, i, "maintenant"))
      .filter((x): x is LockNote => !!x)
      .slice(0, 6);
  }, [state]);
  useEffect(() => {
    startAmbience("court");
    const timers: ReturnType<typeof setTimeout>[] = [];
    finals.forEach((f, i) =>
      timers.push(
        setTimeout(() => {
          setN(i + 1);
          playNotif(f.app);
          haptic("notif");
        }, 1200 + i * 1300),
      ),
    );
    timers.push(setTimeout(() => stopAmbience(2.5), 1200 + finals.length * 1300));
    timers.push(setTimeout(finish, 1200 + finals.length * 1300 + 2200));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const trial = trialProgress(state.items);
  const shown = finals.slice(0, n).reverse();
  const older: LockNote[] = trial.length ? [{ id: "trial-stack", app: "messages", title: AV, body: trial[trial.length - 1].text ?? "", when: fmtClock(fictionMin(state, trial[trial.length - 1].t)), link: "#/messages/t-avocat" }] : [];
  return (
    <div className="tsk-epi" onPointerUp={() => n >= Math.min(2, finals.length) && finish()}>
      <LockLike
        tone="morning"
        clock={fmtClock(nowMin)}
        notes={[...shown, ...older]}
        weather="⛅︎ 11°"
        activity={<TrialActivity steps={6} head={trial.length ? trialHeadline(trial[trial.length - 1].text ?? "") : null} />}
        onUnlock={finish}
      />
    </div>
  );
}

// ————————————————————————————————— Veille et verrouillage automatique (SYS-73)

const DIM_MS = 90_000;
const SLEEP_MS = 180_000;
let sideHandler: (() => void) | null = null;

/** Bouton latéral du cadre ordinateur : éteint ou rallume l’écran (sans effet hors partie). */
export function pressSide() {
  sideHandler?.();
}

export function autoLockOn(): boolean {
  try {
    return localStorage.getItem("afw:autolock") !== "0";
  } catch {
    return true;
  }
}
export function setAutoLock(on: boolean) {
  try {
    localStorage.setItem("afw:autolock", on ? "1" : "0");
  } catch {
    /* rien */
  }
}

/**
 * Veille : assombrit puis éteint l’écran sans toucher ; se réveille pour un appel, pour une
 * notification (comme iOS : l’écran s’allume et la montre), ou au premier toucher.
 */
export function SleepLayer({ active }: { active: boolean }) {
  const { state, now } = useGame();
  const sys = useSys();
  const last = useRef(Date.now());
  const sleptAt = useRef(0);
  const seen = useRef<Set<string>>(new Set());
  const unlocked = state.phoneUnlocked;
  const ringing = state.call?.state === "ringing";
  const busy = !!state.call && state.call.state !== "ended";

  const sleep = () => {
    if (getSys().asleep) return;
    playLock();
    sleptAt.current = now();
    seen.current = new Set(state.notifications.map((n) => n.id));
    setSys({ asleep: true, idle: false, nc: false, cc: false, spotlight: false, switcher: false, cam: false });
  };
  const wake = (withCover: boolean) => {
    last.current = Date.now();
    setSys({ asleep: false, idle: false, cover: withCover && unlocked ? "sleep" : getSys().cover });
  };

  // Toute action remet le compteur à zéro ; elle rallume aussi un écran assombri.
  useEffect(() => {
    const on = () => {
      last.current = Date.now();
      if (getSys().idle) setSys({ idle: false });
    };
    window.addEventListener("pointerdown", on, true);
    window.addEventListener("keydown", on, true);
    return () => {
      window.removeEventListener("pointerdown", on, true);
      window.removeEventListener("keydown", on, true);
    };
  }, []);

  useEffect(() => {
    sideHandler = () => {
      if (!active) return;
      if (getSys().asleep) wake(true);
      else sleep();
    };
    return () => {
      sideHandler = null;
    };
  });

  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => {
      const s = getSys();
      if (s.asleep || s.cover || !autoLockOn() || busy || s.cam || s.timerRinging) return;
      if ([...document.querySelectorAll("video, audio")].some((m) => !(m as HTMLMediaElement).paused)) {
        last.current = Date.now();
        return;
      }
      const idle = Date.now() - last.current;
      if (idle > SLEEP_MS) sleep();
      else if (idle > DIM_MS && !s.idle) setSys({ idle: true });
    }, 2000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, busy]);

  // Un appel réveille l’écran (l’écran d’appel s’affiche par-dessus).
  useEffect(() => {
    if (ringing && getSys().asleep) wake(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ringing]);

  // Une notification réveille l’écran sur l’écran verrouillé.
  const arrived = state.notifications.filter((n) => !n.silent && n.t > sleptAt.current && sleptAt.current > 0);
  useEffect(() => {
    if (!sys.asleep && sys.cover !== "sleep") return;
    const fresh = arrived.filter((n) => !seen.current.has(n.id));
    if (!fresh.length) return;
    fresh.forEach((n) => seen.current.add(n.id));
    if (sys.dnd) return;
    playNotif(fresh[fresh.length - 1].app);
    haptic("notif");
    if (getSys().asleep) wake(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrived.length, sys.asleep, sys.cover]);

  if (!active) return null;
  return (
    <>
      {sys.idle && !sys.asleep && <div className="tsk-idle" aria-hidden />}
      {sys.cover === "sleep" && (
        <LockLike
          clock={fmtClock(fictionMin(state, now()))}
          tone={state.clock.length ? "morning" : "night"}
          weather={state.status === "ended" ? "⛅︎ 11°" : "☂︎ 9°"}
          notes={[...arrived].reverse().map((n) => ({ id: n.id, app: n.app, title: n.title, body: n.body, when: whenShort(fictionMin(state, now()) - fictionMin(state, n.t)), link: n.link }))}
          onUnlock={() => setSys({ cover: null })}
          onOpen={(n) => n.link && go(n.link)}
        />
      )}
      {sys.asleep && <button className="tsk-off" aria-label="Écran éteint. Toucher pour réveiller." onPointerDown={(e) => { e.preventDefault(); wake(true); }} />}
    </>
  );
}

function whenShort(d: number) {
  if (d < 1) return "maintenant";
  if (d < 60) return `il y a ${Math.floor(d)} min`;
  return `il y a ${Math.floor(d / 60)} h`;
}
