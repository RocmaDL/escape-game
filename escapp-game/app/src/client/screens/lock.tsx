"use client";

// Écran verrouillé façon iOS 17 (audit 01, SYS-20 à SYS-29) : photo de Biscotte avec effet de
// profondeur (l’heure passe derrière ses oreilles), widgets monochromes, notifications groupées
// par appli (par conversation pour Messages et WhatsUp), anciennes notifications cachées
// au-dessus (on les fait apparaître en remontant la liste, comme sur iOS), Face ID puis code.
// Au sortir de l’allumage (boot.tsx), les notifications tombent une à une, puis le SMS de
// l’avocat arrive en direct.
import "./lock.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { AppId, CalendarItem, ClientState, WeatherItem } from "@/shared/types";
import { calendarOf, parseFictionDate, WEEKDAYS } from "@/shared/fiction-date";
import { battery, fictionMin, fictionTime, playerById, useGame, useTicker } from "../game";
import { playError, playNotif, playSfx, playUnlock, unlockAudio, vibrate } from "../sound";
import { sysAlert } from "../ui/alert";
import { Keypad, useKeyboardDigits } from "../ui/common";
import { AppIcon, APP_NAMES } from "../ui/icons";
import { reducedMotion, setSys, useSys, Wallpaper } from "../ui/ios";
import { typo } from "../ui/typo";
import { isFreshBoot } from "./boot";

// ————————————————————————————————— Images (lot 9 des médias, statiques, non secrètes)

/** Fond d’écran, son calque détouré (oreilles de Biscotte), photo de la cellule. Repli dessiné s’ils manquent. */
export const LOCK_WALLPAPER = "/system/lock-biscotte.webp";
export const LOCK_DEPTH = "/system/lock-biscotte-depth.webp";
export const CAMERA_VIEW = "/system/camera-cellule.webp";

const imgState = new Map<string, boolean>();
/** true si l’image se charge, false si elle manque, null en attendant (résultat gardé pour l’onglet). */
export function useImage(src: string): boolean | null {
  const [ok, setOk] = useState<boolean | null>(() => imgState.get(src) ?? null);
  useEffect(() => {
    if (imgState.has(src)) return;
    const im = new Image();
    im.onload = () => {
      imgState.set(src, true);
      setOk(true);
    };
    im.onerror = () => {
      imgState.set(src, false);
      setOk(false);
    };
    im.src = src;
  }, [src]);
  return ok;
}

// ————————————————————————————————— Notifications

type NApp = AppId | "systeme";

interface LNotif {
  id: string;
  app: NApp;
  from: string;
  text: string;
  /** Minutes de fiction depuis le samedi 0:00 (négatif = vendredi), null si inconnue. */
  m: number | null;
  hint?: boolean;
  link?: string;
}

/** Âge d’une notification façon iOS : « maintenant », « il y a 4 min », « il y a 2 h », « Hier », « jeudi ». */
function notifAge(m: number | null, nowMin: number): string {
  if (m === null) return "";
  const d = nowMin - m;
  if (d < 1) return "maintenant";
  if (d < 60) return `il y a ${d} min`;
  if (m >= 0) return `il y a ${Math.floor(d / 60)} h`;
  const day = Math.floor(m / 1440);
  if (day === -1) return "Hier";
  return WEEKDAYS[calendarOf(day).wd];
}

/** Les conversations (Messages, WhatsUp) se groupent par interlocuteur ; les autres applis, par appli. */
const groupKey = (n: LNotif) => (n.app === "messages" || n.app === "whatsup" ? `${n.app}:${n.from}` : n.app);
const appName = (a: NApp) => (a === "systeme" ? "jOS" : APP_NAMES[a]);

function groupsOf(list: LNotif[]): { key: string; app: NApp; items: LNotif[]; m: number }[] {
  const map = new Map<string, LNotif[]>();
  for (const n of list) {
    const k = groupKey(n);
    map.set(k, [...(map.get(k) ?? []), n]);
  }
  return [...map.entries()]
    .map(([key, items]) => {
      const sorted = [...items].sort((a, b) => (b.m ?? 1e9) - (a.m ?? 1e9));
      return { key, app: sorted[0].app, items: sorted, m: sorted[0].m ?? 1e9 };
    })
    .sort((a, b) => b.m - a.m);
}

/** Toutes les notifications de l’écran verrouillé, avec leur date de fiction. */
function useNotifs(state: ClientState, nowMin: number) {
  // Heure d’arrivée (vue par cet appareil) des aides de l’avocat, qui n’ont pas d’heure.
  const hintAt = useRef<number[]>([]);
  const hints = state.lockScreen.hints;
  for (let i = hintAt.current.length; i < hints.length; i++) hintAt.current[i] = nowMin;
  const lawyer = state.lockScreen.notifications.find((n) => n.id === "ln-avocat");
  const all: LNotif[] = [
    ...hints.map((h, i) => ({ id: `h${i}`, app: "messages" as NApp, from: lawyer?.from ?? "Numéro inconnu", text: h, m: hintAt.current[i], hint: true, link: lawyer?.link })),
    ...state.lockScreen.notifications.map((n) => ({ id: n.id, app: n.app as NApp, from: n.from, text: n.text, m: parseFictionDate(n.at)?.m ?? null, link: n.link })),
    ...(state.nightNotifs ?? []).map((n) => ({ id: `nn-${n.id}`, app: n.app, from: n.title, text: n.body, m: parseFictionDate(n.at)?.m ?? null, link: n.link })),
  ];
  // Après 0:30, Max n’a plus touché son téléphone : ce qui est arrivé ensuite est « nouveau » ;
  // le reste (la soirée de vendredi) est déjà passé dans le centre de notifications.
  const recent = all.filter((n) => n.m === null || n.m >= 30);
  const older = all.filter((n) => n.m !== null && n.m < 30);
  return { recent, older };
}

// ————————————————————————————————— Écran verrouillé

type Mode = "lock" | "faceid" | "code" | "sos";

export function LockScreen({ leaving = false }: { leaving?: boolean }) {
  const { state, act, toast, now } = useGame();
  useTicker(10000);
  const sys = useSys();
  const [fresh] = useState(isFreshBoot);
  const [mode, setMode] = useState<Mode>("lock");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(0);
  const [drag, setDrag] = useState(0);
  const [faceFail, setFaceFail] = useState(false);
  const [lockShake, setLockShake] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [sosNum, setSosNum] = useState("");
  const [medical, setMedical] = useState(false);
  const [searching, setSearching] = useState(fresh);
  const start = useRef<{ y: number; id: number } | null>(null);
  const faceTried = useRef(false);
  const hintsLen = useRef(state.lockScreen.hints.length);
  const unlocker = playerById(state, state.unlockedBy);
  const nowMin = fictionMin(state, now());

  useEffect(() => {
    if (leaving) {
      playUnlock();
      vibrate(20);
    }
  }, [leaving]);

  // Au démarrage, le jPhone cherche le réseau quelques secondes.
  useEffect(() => {
    if (!searching) return;
    const t = setTimeout(() => setSearching(false), 2600);
    return () => clearTimeout(t);
  }, [searching]);

  // Une aide de l’avocat arrive : son des SMS ; bannière si l’on est sur la page du code.
  useEffect(() => {
    const h = state.lockScreen.hints;
    if (h.length > hintsLen.current) {
      hintsLen.current = h.length;
      playNotif("messages");
      vibrate(25);
      setBanner(h[h.length - 1]);
      const t = setTimeout(() => setBanner(null), 7000);
      return () => clearTimeout(t);
    }
    hintsLen.current = h.length;
  }, [state.lockScreen.hints]);

  // ——— Face ID, puis code

  const goCode = () => {
    unlockAudio();
    if (faceTried.current || reducedMotion()) {
      setMode("code");
      return;
    }
    faceTried.current = true;
    setMode("faceid");
    setFaceFail(false);
  };
  useEffect(() => {
    if (mode !== "faceid") return;
    const t1 = setTimeout(() => {
      setFaceFail(true);
      vibrate([30, 50, 30]);
      playSfx("faceid-fail");
      setLockShake(true);
    }, 900);
    const t2 = setTimeout(() => {
      setLockShake(false);
      setMode("code");
    }, 1650);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [mode]);

  // Le code saisi vit aussi dans une référence : deux touches dans le même rendu ne se
  // perdent pas, et l’envoi se fait hors de la fonction de mise à jour de setState (SYS-06).
  const codeRef = useRef("");
  const setCodeBoth = (c: string) => {
    codeRef.current = c;
    setCode(c);
  };
  const submit = async (c: string) => {
    if (busy) return;
    setBusy(true);
    const r = await act({ type: "unlock", code: c });
    setBusy(false);
    if (!r.ok) {
      // Comme iOS : aucun texte pour un code faux ; les points tremblent, le téléphone vibre (SYS-25).
      if (r.error === "wrong" || r.error === "slow") {
        if (r.error === "wrong") {
          playError();
          setWrong((w) => w + 1);
        }
        vibrate([40, 60, 40]);
        setShake(true);
        setTimeout(() => setShake(false), 520);
      } else setErr(r.message);
      setTimeout(() => setCodeBoth(""), 260);
    }
  };
  const onKey = (d: string) => {
    unlockAudio();
    if (mode === "sos") {
      setSosNum((n) => (n.length < 14 ? n + d : n));
      return;
    }
    setErr("");
    if (mode !== "code") setMode("code");
    const prev = codeRef.current;
    if (prev.length >= 6) return;
    const nc = prev + d;
    setCodeBoth(nc);
    if (nc.length === 6) void submit(nc);
  };
  const onDel = () => {
    if (mode === "sos") {
      if (sosNum) setSosNum(sosNum.slice(0, -1));
      else setMode("code");
      return;
    }
    if (!codeRef.current) {
      setMode("lock");
      setErr("");
      setSys({ pending: null });
      return;
    }
    setCodeBoth(codeRef.current.slice(0, -1));
  };
  useKeyboardDigits(!state.phoneUnlocked && !leaving && !sys.cam && !medical, onKey, onDel);
  useEffect(() => {
    if (sys.pending) goCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sys.pending]);

  // « Code oublié ? » : l’avocat envoie une aide (elle arrive en notification). Les refus du
  // moteur (« déjà tout dit ») sont des messages de la couche jeu : bulle d’équipe.
  const forgot = async () => {
    const r = await act({ type: "hint" });
    if (!r.ok) toast({ text: r.message, tone: "info" });
  };

  // ——— Glisser vers le haut

  const onDown = (e: React.PointerEvent) => {
    if (mode !== "lock" || leaving) return;
    if ((e.target as HTMLElement).closest(".lk-notifs, .lk-round, .teamx, .lk-w")) return;
    start.current = { y: e.clientY, id: e.pointerId };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current || e.pointerId !== start.current.id) return;
    setDrag(Math.max(0, start.current.y - e.clientY));
  };
  const onUp = (e: React.PointerEvent) => {
    if (!start.current || e.pointerId !== start.current.id) return;
    const dy = start.current.y - e.clientY;
    start.current = null;
    setDrag(0);
    if (dy > 80) goCode();
  };

  const time = fictionTime(state, now());
  const dragStyle: CSSProperties | undefined = drag ? { transform: `translateY(${-drag * 0.6}px)`, opacity: Math.max(0.15, 1 - drag / 240), transition: "none" } : undefined;
  const locked = mode === "lock" || mode === "faceid";

  return (
    <div
      className={`screen lockx${leaving ? " leave" : ""}${locked ? "" : " coding"}${fresh ? " fresh" : ""}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <LockWallpaper />
      <LockStatusBar searching={searching} />
      {leaving && <span className="sr" role="status">Téléphone déverrouillé par {unlocker?.name ?? "le groupe"}</span>}

      {/* Heure et date, sous le calque de profondeur (les oreilles de Biscotte passent devant). */}
      <div className={`lk-clock${locked ? "" : " gone"}`} style={dragStyle} aria-hidden={!locked}>
        <span className={`lk-padlock${leaving ? " open" : ""}${lockShake ? " no" : ""}`} aria-hidden>
          <svg width="18" height="22" viewBox="0 0 18 22"><rect x="1" y="9" width="16" height="12" rx="3.5" fill="#fff" /><path d="M4.5 9V6a4.5 4.5 0 019 0v3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" className="shk" /></svg>
        </span>
        <div className="lk-date">samedi 28 novembre</div>
        <div className="lk-time num" role="timer" aria-label={`Il est ${time}`}>{time}</div>
      </div>
      <LockDepth hidden={!locked} style={dragStyle} />

      {mode === "faceid" && <FaceIdIsland fail={faceFail} />}

      {banner && !locked && (
        <button className="lk-banner" onClick={() => { setBanner(null); setMode("lock"); setCodeBoth(""); }}>
          <span className="ic"><AppIcon id="messages" /></span>
          <span className="nb">
            <span className="h"><b>{state.lockScreen.notifications.find((n) => n.id === "ln-avocat")?.from ?? "Numéro inconnu"}</b><small>maintenant</small></span>
            <span className="b">{typo(banner)}</span>
          </span>
        </button>
      )}

      {locked ? (
        <div className="lk-main" style={dragStyle}>
          <div className="lk-clock-space" aria-hidden />
          <LockWidgets state={state} lvl={battery(state, now())} />
          <LockNotifs state={state} nowMin={nowMin} fresh={fresh} onOpen={(link) => { setSys({ pending: link, nc: false, cc: false }); }} />
          <div className="lk-bottom">
            <button className={`lk-round${sys.torch ? " on" : ""}`} aria-pressed={sys.torch} aria-label="Lampe torche" onClick={() => { unlockAudio(); setSys({ torch: !sys.torch }); vibrate(10); }}>
              <svg width="18" height="26" viewBox="0 0 20 26" aria-hidden><path fill="currentColor" d="M4 1h12v5l-3 4v14a1.5 1.5 0 01-1.5 1.5h-3A1.5 1.5 0 017 24V10L4 6z" /><circle cx="10" cy="14" r="1.6" fill={sys.torch ? "#fff" : "#555"} /></svg>
            </button>
            <button className="lk-swipe" onClick={goCode}>Balayez vers le haut pour ouvrir</button>
            <button className="lk-round" aria-label="Appareil photo" onClick={() => { unlockAudio(); setSys({ cam: true, cc: false, nc: false }); }}>
              <svg width="26" height="22" viewBox="0 0 24 22" aria-hidden><path fill="currentColor" d="M3 6h4l2-3h6l2 3h4a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0121 20H3a1.5 1.5 0 01-1.5-1.5v-11A1.5 1.5 0 013 6z" /><circle cx="12" cy="12.5" r="4" fill="#444" /></svg>
            </button>
          </div>
          <div className="lk-homebar" aria-hidden><i /></div>
        </div>
      ) : mode === "code" ? (
        <div className="lk-code">
          <h2>Saisissez le code</h2>
          <p className="lk-sub">{typo("Votre code est requis pour activer Face ID")}</p>
          <div className={`dots${shake ? " shake" : ""}`} role="img" aria-label={`${code.length} chiffres saisis sur 6`}>
            {Array.from({ length: 6 }).map((_, i) => <i key={i} className={i < code.length ? "on" : ""} />)}
          </div>
          <p className="code-err" role="alert">{err}</p>
          <Keypad
            onKey={onKey}
            onDelete={onDel}
            deleteLabel={code ? "Supprimer" : "Annuler"}
            left={<button className="key txt" onClick={() => { setSosNum(""); setMode("sos"); }}>Urgence</button>}
          />
          <div className="lk-code-foot">
            {wrong > 0 && <button className="lk-help" onClick={forgot}>Code oublié ?</button>}
          </div>
          <div className="lk-homebar" aria-hidden><i /></div>
        </div>
      ) : (
        <div className="lk-code lk-sos">
          <h2>Appel d’urgence</h2>
          <div className="lk-sosnum num" aria-live="polite">{fmtDial(sosNum) || " "}</div>
          <Keypad
            onKey={onKey}
            onDelete={onDel}
            deleteLabel={sosNum ? "Supprimer" : "Annuler"}
            left={<button className="key txt lk-med" onClick={() => setMedical(true)}>Fiche médicale</button>}
          />
          <button
            className="lk-call"
            aria-label="Appeler"
            onClick={() => {
              if (!sosNum) return;
              vibrate(20);
              void sysAlert({ title: "Échec de l’appel", actions: [{ id: "ok", label: "OK", bold: true }] }).then(() => setSosNum(""));
            }}
          >
            <svg width="44" height="44" viewBox="0 0 60 60" aria-hidden><path fill="#fff" d="M19.5 14.5c-2.2 1-4 3.7-3.5 6.5 1.4 7.6 6.4 15.2 12.9 20.7 6 5 12.7 7.8 17.2 6.3 2.2-.8 4-3 4-5.3 0-1-.6-1.9-1.5-2.4l-6.3-3.4c-1-.5-2.3-.4-3.1.4l-2.2 2c-3.8-1.9-7.2-5-9.4-8.8l2.1-2.1c.8-.8 1-2 .5-3l-3.6-6.3c-.5-.9-1.4-1.4-2.4-1.3z" /></svg>
          </button>
          <div className="lk-homebar" aria-hidden><i /></div>
        </div>
      )}

      {medical && <MedicalId onClose={() => setMedical(false)} />}
      {sys.torch && <div className="lk-torch" aria-hidden />}
    </div>
  );
}

/** « 112 », « 06 39 98 … » : groupé par deux comme le clavier d’iOS en français. */
function fmtDial(n: string) {
  if (n.length <= 4) return n;
  return n.replace(/(\d{2})(?=\d)/g, "$1 ");
}

// ————————————————————————————————— Barre d’état de l’écran verrouillé

/** Sur un iPhone à Face ID verrouillé, l’opérateur remplace l’heure (la grande horloge suffit). */
function LockStatusBar({ searching }: { searching: boolean }) {
  const { state, now } = useGame();
  const lvl = battery(state, now());
  const open = (k: "nc" | "cc") => setSys({ nc: k === "nc", cc: k === "cc" });
  return (
    <div className="sbar lk-sbar">
      <button type="button" className="sb-l lk-carrier" tabIndex={-1} aria-hidden onClick={() => open("nc")}>
        {searching ? "Recherche…" : "Orangina"}
      </button>
      <button type="button" className="r sb-r" tabIndex={-1} aria-hidden onClick={() => open("cc")}>
        {!searching && (
          <>
            <svg width="17" height="12" viewBox="0 0 17 12" aria-hidden fill="currentColor">
              {[0, 1, 2, 3].map((i) => <rect key={i} x={i * 4.66} y={8 - i * 2.66} width="3" height={4 + i * 2.66} rx=".8" opacity={i < 2 ? 1 : 0.32} />)}
            </svg>
            <span className="sb-net">4G</span>
          </>
        )}
        <span className="bat chg">
          <i>
            <b style={{ width: `${Math.max(4, lvl)}%` }} />
            <em className="num">{lvl}</em>
          </i>
          <s aria-hidden />
          <svg className="bat-bolt" width="7" height="11" viewBox="0 0 7 11" aria-hidden><path d="M4.2 0L0 6.2h2.7L2.1 11 7 4.3H4.2z" fill="currentColor" /></svg>
        </span>
      </button>
    </div>
  );
}

// ————————————————————————————————— Fond d’écran et profondeur

function LockWallpaper() {
  const ok = useImage(LOCK_WALLPAPER);
  return (
    <div className="lk-wp" aria-hidden>
      {ok !== true && <Wallpaper variant="lock" />}
      {ok === true && <img src={LOCK_WALLPAPER} alt="" draggable={false} />}
    </div>
  );
}

/** Calque détouré (oreilles et tête de Biscotte) posé au-dessus de l’heure : l’effet de profondeur d’iOS. */
function LockDepth({ hidden, style }: { hidden: boolean; style?: CSSProperties }) {
  const ok = useImage(LOCK_DEPTH);
  const base = useImage(LOCK_WALLPAPER);
  if (ok !== true || base !== true) return null;
  // Le calque suit le fond (fixe) ; seule son opacité accompagne le geste.
  return <img className={`lk-depth${hidden ? " gone" : ""}`} src={LOCK_DEPTH} alt="" aria-hidden draggable={false} style={style?.opacity !== undefined ? { opacity: style.opacity } : undefined} />;
}

// ————————————————————————————————— Face ID

function FaceIdIsland({ fail }: { fail: boolean }) {
  return (
    <div className={`lk-faceid${fail ? " fail" : ""}`} role="status" aria-label={fail ? "Visage non reconnu" : "Face ID"}>
      <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden>
        <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M4 15V9a5 5 0 015-5h6M33 4h6a5 5 0 015 5v6M44 33v6a5 5 0 01-5 5h-6M15 44H9a5 5 0 01-5-5v-6" />
          {fail ? (
            <>
              <path d="M16 17v3M32 17v3" />
              <path d="M17 34c4.5-4 9.5-4 14 0" />
            </>
          ) : (
            <>
              <path d="M16 17v4M32 17v4" />
              <path d="M24 18v9h-2" />
              <path d="M17 32c4.5 4 9.5 4 14 0" />
            </>
          )}
        </g>
      </svg>
      {fail && <span>Visage non reconnu</span>}
    </div>
  );
}

// ————————————————————————————————— Widgets (rangée sous l’heure, iOS 17)

function LockWidgets({ state, lvl }: { state: ClientState; lvl: number }) {
  const w = state.items.weather as WeatherItem | undefined;
  const cal = state.items.calendar as CalendarItem | undefined;
  const ev = cal?.events.find((e) => e.date === "2026-11-29" && !e.status) ?? null;
  return (
    <div className="lk-widgets" aria-label="Widgets">
      <span className="lk-w circ" role="img" aria-label={`Météo : ${w?.sky ?? "Pluie"}, ${w?.now ?? 9} degrés`}>
        <svg width="22" height="20" viewBox="0 0 24 22" aria-hidden>
          <path d="M7 12a4.5 4.5 0 01.6-8.9A6 6 0 0118.7 6 3.5 3.5 0 0118 13H7z" fill="#fff" />
          <path d="M8 16l-1.5 3M12.5 16L11 19M17 16l-1.5 3" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <b className="num">{w?.now ?? 9}°</b>
      </span>
      <span className="lk-w circ ring" role="img" aria-label={`Batterie : ${lvl} %, en charge`} style={{ ["--p" as string]: `${Math.max(2, lvl)}%` }}>
        <i aria-hidden />
        <svg width="10" height="15" viewBox="0 0 7 11" aria-hidden><path d="M4.2 0L0 6.2h2.7L2.1 11 7 4.3H4.2z" fill="#fff" /></svg>
        <b className="num">{lvl}</b>
      </span>
      <span className="lk-w rect" role="img" aria-label={`Demain : ${ev?.title ?? "Mamie Josette"}, ${ev?.time ?? "11:00"}`}>
        <small>Demain</small>
        <b>{ev?.title ?? "Mamie Josette"}</b>
        <span className="num">{ev?.time ?? "11:00"}{ev?.place ? ` · ${ev.place}` : " · Chez elle"}</span>
      </span>
    </div>
  );
}

// ————————————————————————————————— Liste des notifications

// L’arrivée des notifications ne se joue qu’une fois par allumage : la liste est démontée pendant
// la saisie du code, et son retour ne doit pas les faire « retomber » ni resonner.
let arrivalPlayed = false;

function LockNotifs({ state, nowMin, fresh: freshBoot, onOpen }: { state: ClientState; nowMin: number; fresh: boolean; onOpen: (link: string) => void }) {
  const { recent, older } = useNotifs(state, nowMin);
  const [open, setOpen] = useState<string | null>(null);
  const [full, setFull] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxH, setBoxH] = useState(0);

  // Arrivée en direct après l’allumage : de la plus ancienne à la plus récente, l’avocat en dernier.
  const order = useMemo(
    () => [...recent].sort((a, b) => (a.id === "ln-avocat" ? 1 : b.id === "ln-avocat" ? -1 : (a.m ?? 0) - (b.m ?? 0))).map((n) => n.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recent.length],
  );
  const [fresh] = useState(() => freshBoot && !arrivalPlayed);
  const [shown, setShown] = useState(fresh ? 0 : Number.POSITIVE_INFINITY);
  useEffect(() => {
    if (!fresh) return;
    arrivalPlayed = true;
    const slow = reducedMotion() ? 0.4 : 1;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 1100 * slow;
    order.forEach((id, i) => {
      const last = id === "ln-avocat";
      if (last) at += 1300 * slow;
      timers.push(
        setTimeout(() => {
          setShown(i + 1);
          const n = recent.find((x) => x.id === id);
          if (last) {
            // Le SMS de l’avocat : tri-ton, vibration franche. C’est le début de l’enquête.
            playSfx("sms");
            vibrate([60, 40, 60]);
          } else {
            playNotif(n?.app);
            vibrate(18);
          }
        }, at),
      );
      at += 480 * slow;
    });
    timers.push(setTimeout(() => setShown(Number.POSITIVE_INFINITY), at + 100));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, order]);

  const visibleIds = new Set(order.slice(0, shown));
  const visible = shown === Number.POSITIVE_INFINITY ? recent : recent.filter((n) => visibleIds.has(n.id));
  const liveId = fresh && shown <= order.length ? order[Math.min(shown, order.length) - 1] : null;

  // Les anciennes notifications sont au-dessus, hors de l’écran : on les voit en remontant la liste.
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxH(el.clientHeight));
    ro.observe(el);
    setBoxH(el.clientHeight);
    return () => ro.disconnect();
  }, []);
  // Calage sur le haut des notifications récentes (la plus récente, l’avocat, en tête) :
  // caler en bas coupait le haut de la liste dès qu’elle dépassait l’écran.
  const recentRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = boxRef.current;
    const r = recentRef.current;
    if (!el || !r) return;
    el.scrollTop += r.getBoundingClientRect().top - el.getBoundingClientRect().top;
  }, [boxH, visible.length, older.length]);

  const renderGroup = (g: ReturnType<typeof groupsOf>[number]) => {
    const isOpen = open === g.key || g.items.length === 1;
    const head = g.items[0];
    return (
      <section key={g.key} className={`lk-ng${isOpen ? " open" : ""}${g.items.length > 1 && !isOpen ? " stacked" : ""}`}>
        {isOpen && g.items.length > 1 && (
          <div className="lk-nghead">
            <b>{g.app === "messages" || g.app === "whatsup" ? head.from : appName(g.app)}</b>
            <button onClick={() => setOpen(null)}>Afficher moins</button>
          </div>
        )}
        {(isOpen ? g.items : [head]).map((n) => (
          <button
            key={n.id}
            className={`lk-card${full === n.id ? " full" : ""}${n.hint ? " hint" : ""}${liveId === n.id ? " live" : ""}`}
            aria-expanded={isOpen ? full === n.id : false}
            onClick={() => {
              if (!isOpen) return setOpen(g.key);
              if (n.link) {
                unlockAudio();
                onOpen(n.link);
                return;
              }
              setFull(full === n.id ? null : n.id);
            }}
          >
            <span className="ic"><AppIcon id={n.app} /></span>
            <span className="nb">
              <span className="h"><b>{typo(n.from)}</b><small>{notifAge(n.m, nowMin)}</small></span>
              <span className="b">{typo(n.text)}</span>
              {!isOpen && g.items.length > 1 && <span className="more">{g.items.length - 1} autre{g.items.length > 2 ? "s" : ""} notification{g.items.length > 2 ? "s" : ""}</span>}
            </span>
          </button>
        ))}
        {!isOpen && g.items.length > 1 && <i className="lk-s1" aria-hidden />}
        {!isOpen && g.items.length > 2 && <i className="lk-s2" aria-hidden />}
      </section>
    );
  };

  return (
    <div className="lk-notifs" ref={boxRef} aria-label="Notifications">
      {older.length > 0 && (
        <div className="lk-older">
          <h3>Centre de notifications</h3>
          {groupsOf(older).map(renderGroup)}
        </div>
      )}
      <div className="lk-recent" ref={recentRef} style={older.length ? { minHeight: boxH } : undefined}>
        {groupsOf(visible).map(renderGroup)}
      </div>
    </div>
  );
}

// ————————————————————————————————— Fiche médicale (bouton « Urgence »)

/** Remplie par Max lui-même. Pas de date de naissance : ce serait le code du téléphone (SYS-28). */
function MedicalId({ onClose }: { onClose: () => void }) {
  const rows: [string, string][] = [
    ["Pathologies", "Aucune"],
    ["Remarques médicales", "Tachycardie après 52 cafés (urgences du CHU, mars 2022). Le Dr Vandamme dit « moins de café »."],
    ["Allergies et réactions", "La synergie."],
    ["Médicaments", "Aucun"],
    ["Groupe sanguin", "O+"],
    ["Donneur d’organes", "Oui"],
    ["Langue principale", "Français"],
  ];
  return (
    <div className="lk-med-bg" role="dialog" aria-label="Fiche médicale">
      <div className="lk-medsheet">
        <header>
          <span />
          <h3>Fiche médicale</h3>
          <button onClick={onClose}>OK</button>
        </header>
        <div className="lk-medbody">
          <div className="lk-medid">
            <span className="lk-medav" aria-hidden>MD</span>
            <b>Maxime Duroc</b>
          </div>
          <dl>
            {rows.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{typo(v)}</dd></div>
            ))}
          </dl>
          <h4>Contacts d’urgence</h4>
          <dl>
            <div><dt>Partenaire</dt><dd>❤️ Camille<span className="num">06 39 98 31 22</span></dd></div>
            <div><dt>Mère</dt><dd>Maman 🙏<span className="num">06 39 98 52 61</span></dd></div>
          </dl>
        </div>
      </div>
    </div>
  );
}

// ————————————————————————————————— Appareil photo (depuis l’écran verrouillé ou le centre de contrôle)

/** Vue de la cellule (photo du lot 9 des médias, repli dessiné), zoom, HDR, déclencheur, miniature. */
export function CameraView({ onClose }: { onClose: () => void }) {
  const { state } = useGame();
  const ok = useImage(CAMERA_VIEW);
  const [flash, setFlash] = useState(false);
  const [shots, setShots] = useState(0);
  const [zoom, setZoom] = useState<0.5 | 1 | 2>(1);
  const [mode, setMode] = useState<"PHOTO" | "VIDÉO" | "PORTRAIT">("PHOTO");
  const warned = useRef(false);
  const shoot = () => {
    setFlash(true);
    vibrate(10);
    setTimeout(() => setFlash(false), 160);
    setShots((n) => n + 1);
    // Bible §2.7 : stockage à 98 %, surtout des photos de Biscotte.
    if (shots === 1 && !warned.current) {
      warned.current = true;
      setTimeout(() => {
        void sysAlert({
          title: "Stockage presque plein",
          message: "Vous pouvez gérer votre stockage dans Réglages.",
          actions: [
            { id: "ok", label: "OK" },
            { id: "reglages", label: "Réglages", bold: true },
          ],
        }).then((r) => {
          if (r === "reglages" && state.phoneUnlocked) {
            onClose();
            window.location.hash = "#/reglages";
          }
        });
      }, 450);
    }
  };
  const scale = zoom === 0.5 ? 1 : zoom === 1 ? 1.32 : 2.1;
  return (
    <div className="lk-cam" role="dialog" aria-label="Appareil photo">
      <div className="cam-top">
        <span className="cam-flashic" aria-label="Flash automatique">
          <svg width="14" height="20" viewBox="0 0 7 11" aria-hidden><path d="M4.2 0L0 6.2h2.7L2.1 11 7 4.3H4.2z" fill="currentColor" /></svg>
        </span>
        <span className="cam-hdr">HDR</span>
        <span className="cam-live" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" fill="currentColor" /><circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="1.6 2.2" /></svg>
        </span>
      </div>
      <div className="cam-view" aria-hidden>
        <div className="cam-scene" style={{ transform: `scale(${scale})` }}>
          {ok === true ? <img src={CAMERA_VIEW} alt="" draggable={false} /> : <CellSketch />}
        </div>
        <span className="cam-grain" />
        <span className="cam-grid" />
        <div className="cam-zoom" role="group" aria-label="Zoom">
          {([0.5, 1, 2] as const).map((z) => (
            <button key={z} className={zoom === z ? "on" : ""} onClick={() => setZoom(z)} aria-pressed={zoom === z}>
              {zoom === z ? (z === 0.5 ? "0,5×" : `${z}×`) : z === 0.5 ? ",5" : String(z)}
            </button>
          ))}
        </div>
      </div>
      <div className="cam-modes" role="tablist" aria-label="Mode">
        {(["VIDÉO", "PHOTO", "PORTRAIT"] as const).map((m) => (
          <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)}>{m}</button>
        ))}
      </div>
      <div className="cam-bar">
        <span className={`cam-thumb${shots ? " has" : ""}`} aria-label={shots ? `${shots} photo${shots > 1 ? "s" : ""} prise${shots > 1 ? "s" : ""}` : undefined}>
          {shots > 0 && (ok === true ? <img key={shots} src={CAMERA_VIEW} alt="" /> : <span key={shots} className="cam-thumbfb" />)}
        </span>
        <button className={`cam-shutter${mode === "VIDÉO" ? " rec" : ""}`} aria-label={mode === "VIDÉO" ? "Filmer" : "Prendre une photo"} onClick={shoot}><i /></button>
        <span className="cam-flip" aria-hidden>
          <svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 12a8 8 0 0113.7-5.6M20 12a8 8 0 01-13.7 5.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /><path d="M18 3v4h-4M6 21v-4h4" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </div>
      <button className="cam-home" aria-label="Fermer l’appareil photo" onClick={onClose}><i /></button>
      {flash && <div className="cam-flash" aria-hidden />}
    </div>
  );
}

/** Repli dessiné de la cellule, si la photo du lot 9 manque. */
function CellSketch() {
  return (
    <svg viewBox="0 0 300 460" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="cam-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9cdc4" />
          <stop offset="1" stopColor="#8b918a" />
        </linearGradient>
      </defs>
      <rect width="300" height="460" fill="url(#cam-wall)" />
      <rect y="250" width="300" height="130" fill="#3f6b5c" />
      <rect y="380" width="300" height="80" fill="#4b4d4c" />
      <rect x="110" y="140" width="84" height="230" rx="3" fill="#56708a" stroke="#2e3e4e" strokeWidth="3" />
      <rect x="138" y="170" width="28" height="30" fill="#e2dca8" />
      <rect x="122" y="248" width="40" height="8" rx="2" fill="#2d3a46" />
      <rect x="0" y="330" width="80" height="48" fill="#6d716e" />
      <rect x="80" y="22" width="140" height="22" rx="3" fill="#dfe8e2" />
    </svg>
  );
}
