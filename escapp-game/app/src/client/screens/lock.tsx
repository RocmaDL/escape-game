"use client";

// Écran verrouillé façon iOS 18 : heure en grand, widgets, notifications groupées par appli,
// lampe et appareil photo, glisser vers le haut puis code à 6 chiffres.
import "./lock.css";
import { useEffect, useRef, useState } from "react";
import type { AppId } from "@/shared/types";
import { battery, fictionTime, playerById, useGame, useTicker } from "../game";
import { playError, playUnlock, unlockAudio, vibrate } from "../sound";
import { Keypad, StatusBar, useKeyboardDigits } from "../ui/common";
import { AppIcon, APP_NAMES } from "../ui/icons";
import { setSys, useSys, Wallpaper } from "../ui/ios";

interface LNotif {
  id: string;
  app: AppId;
  from: string;
  text: string;
  at: string;
  hint?: boolean;
  link?: string;
}

export function LockScreen({ leaving = false }: { leaving?: boolean }) {
  const { state, act, toast, now } = useGame();
  useTicker(10000);
  const sys = useSys();
  const [mode, setMode] = useState<"lock" | "code">("lock");
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(0);
  const [openGroup, setOpenGroup] = useState<string | null>("messages");
  const [full, setFull] = useState<string | null>("ln-avocat");
  const [sos, setSos] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const start = useRef<{ y: number; id: number } | null>(null);
  const hintsLen = useRef(state.lockScreen.hints.length);
  const unlocker = playerById(state, state.unlockedBy);

  useEffect(() => {
    if (leaving) {
      playUnlock();
      vibrate(20);
    }
  }, [leaving]);

  // Une aide de l’avocat arrive pendant qu’on tape le code : bannière en haut.
  useEffect(() => {
    const h = state.lockScreen.hints;
    if (h.length > hintsLen.current) {
      setBanner(h[h.length - 1]);
      setFull(`h${h.length - 1}`);
      const t = setTimeout(() => setBanner(null), 7000);
      hintsLen.current = h.length;
      return () => clearTimeout(t);
    }
    hintsLen.current = h.length;
  }, [state.lockScreen.hints]);

  // Le code saisi vit aussi dans une référence : deux touches dans le même rendu ne se
  // perdent pas, et l’envoi se fait hors de la fonction de mise à jour de setState
  // (React la rejoue en développement : le code partait deux fois, SYS-06).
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
      // iOS n’écrit rien pour un envoi freiné (« slow ») : les points tremblent, c’est tout.
      if (r.error !== "slow") setErr(r.error === "wrong" ? "Code incorrect" : r.message);
      if (r.error === "wrong" || r.error === "slow") {
        if (r.error === "wrong") playError();
        vibrate([40, 60, 40]);
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
      setTimeout(() => setCodeBoth(""), 250);
    }
  };
  const onKey = (d: string) => {
    unlockAudio();
    setErr("");
    if (mode === "lock") setMode("code");
    const prev = codeRef.current;
    if (prev.length >= 6) return;
    const nc = prev + d;
    setCodeBoth(nc);
    if (nc.length === 6) void submit(nc);
  };
  const onDel = () => {
    if (!codeRef.current) {
      setMode("lock");
      setErr("");
      setSys({ pending: null });
      return;
    }
    setCodeBoth(codeRef.current.slice(0, -1));
  };
  useKeyboardDigits(!state.phoneUnlocked && !leaving, onKey, onDel);
  useEffect(() => {
    if (sys.pending) setMode("code");
  }, [sys.pending]);

  const hint = async () => {
    const r = await act({ type: "hint" });
    if (!r.ok) toast({ text: r.message, tone: "info" });
  };

  // Notifications regroupées par appli (Messages en premier : l’avocat écrit à 7:02).
  const all: LNotif[] = [
    ...state.lockScreen.hints.map((h, i) => ({ id: `h${i}`, app: "messages" as AppId, from: "Numéro inconnu", text: h, at: "maintenant", hint: true })).reverse(),
    ...state.lockScreen.notifications,
  ];
  const groups: [AppId, LNotif[]][] = [];
  for (const n of all) {
    const g = groups.find(([a]) => a === n.app);
    if (g) g[1].push(n);
    else groups.push([n.app, [n]]);
  }

  const onDown = (e: React.PointerEvent) => {
    if (mode !== "lock" || leaving) return;
    if ((e.target as HTMLElement).closest(".lk-notifs, .lk-round, .teamx")) return;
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
    if (dy > 80) {
      unlockAudio();
      setMode("code");
    }
    setDrag(0);
  };

  const time = fictionTime(state, now());
  const lvl = battery(state, now());
  return (
    <div className={`screen lockx${leaving ? " leave" : ""}${mode === "code" ? " coding" : ""}`} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <Wallpaper variant="lock" dim={mode === "code" ? 0.4 : 0} />
      <StatusBar />
      {leaving && <span className="sr" role="status">Téléphone déverrouillé par {unlocker?.name ?? "le groupe"}</span>}
      {banner && mode === "code" && (
        <button className="lk-banner" onClick={() => { setBanner(null); setMode("lock"); setCode(""); }}>
          <span className="ic"><AppIcon id="messages" /></span>
          <span className="nb"><span className="h"><b>Numéro inconnu</b><small>maintenant</small></span><span className="b">{banner}</span></span>
        </button>
      )}

      {mode === "lock" ? (
        <div className="lk-main" style={drag ? { transform: `translateY(${-drag * 0.6}px)`, opacity: Math.max(0.2, 1 - drag / 260) } : undefined}>
          <div className="lk-top">
            <span className={`lk-padlock${leaving ? " open" : ""}`} aria-hidden>
              <svg width="18" height="22" viewBox="0 0 18 22"><rect x="1" y="9" width="16" height="12" rx="3.5" fill="#fff" /><path d="M4.5 9V6a4.5 4.5 0 019 0v3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" className="shk" /></svg>
            </span>
            <div className="lk-date">samedi 28 novembre</div>
            <div className="lk-time num">{time}</div>
            <div className="lk-widgets" aria-label="Widgets">
              <span className="lw"><Rain /><b>9°</b></span>
              <span className="lw lw-ring" style={{ ["--p" as string]: `${lvl}%` }}><i /><b>{lvl}</b></span>
              <span className="lw wide"><small>DIM.</small><b>Mamie 🎂</b></span>
            </div>
          </div>

          <div className="lk-notifs" aria-label="Notifications">
            {groups.map(([app, ns]) => {
              const isOpen = openGroup === app || ns.length === 1;
              return (
                <section key={app} className={`ngroup${isOpen ? " open" : ""}`}>
                  {isOpen && ns.length > 1 && (
                    <div className="ng-head">
                      <b>{APP_NAMES[app]}</b>
                      <span><button onClick={() => setOpenGroup(null)}>Afficher moins</button></span>
                    </div>
                  )}
                  {(isOpen ? ns : ns.slice(0, 1)).map((n) => (
                    <button
                      key={n.id}
                      className={`ncard${full === n.id ? " full" : ""}${n.hint ? " hint" : ""}`}
                      aria-expanded={isOpen ? full === n.id : false}
                      onClick={() => {
                        if (!isOpen) return setOpenGroup(app);
                        if (n.link) {
                          unlockAudio();
                          setSys({ pending: n.link, nc: false, cc: false });
                          return;
                        }
                        setFull(full === n.id ? null : n.id);
                      }}
                    >
                      <span className="ic"><AppIcon id={n.app} /></span>
                      <span className="nb">
                        <span className="h"><b>{n.from}</b><small>{n.at}</small></span>
                        <span className="b">{n.text}</span>
                        {!isOpen && ns.length > 1 && <span className="more">{ns.length - 1} autre{ns.length > 2 ? "s" : ""} notification{ns.length > 2 ? "s" : ""}</span>}
                      </span>
                    </button>
                  ))}
                  {!isOpen && ns.length > 1 && <i className="stack1" aria-hidden />}
                  {!isOpen && ns.length > 2 && <i className="stack2" aria-hidden />}
                </section>
              );
            })}
          </div>

          <div className="lk-bottom">
            <button className={`lk-round${sys.torch ? " on" : ""}`} aria-pressed={sys.torch} aria-label="Lampe torche" onClick={() => { unlockAudio(); setSys({ torch: !sys.torch }); vibrate(10); }}>
              <svg width="18" height="26" viewBox="0 0 20 26" aria-hidden><path fill="currentColor" d="M4 1h12v5l-3 4v14a1.5 1.5 0 01-1.5 1.5h-3A1.5 1.5 0 017 24V10L4 6z" /><circle cx="10" cy="14" r="1.6" fill={sys.torch ? "#fff" : "#555"} /></svg>
            </button>
            <button className="lk-swipe" onClick={() => { unlockAudio(); setMode("code"); }}>Balayez vers le haut pour ouvrir</button>
            <button className="lk-round" aria-label="Appareil photo" onClick={() => { unlockAudio(); setSys({ cam: true, cc: false, nc: false }); }}>
              <svg width="26" height="22" viewBox="0 0 24 22" aria-hidden><path fill="currentColor" d="M3 6h4l2-3h6l2 3h4a1.5 1.5 0 011.5 1.5v11A1.5 1.5 0 0121 20H3a1.5 1.5 0 01-1.5-1.5v-11A1.5 1.5 0 013 6z" /><circle cx="12" cy="12.5" r="4" fill="#444" /></svg>
            </button>
          </div>
          <div className="lk-homebar" aria-hidden><i /></div>
        </div>
      ) : (
        <div className="lk-code">
          <span className="lk-padlock" aria-hidden>
            <svg width="16" height="20" viewBox="0 0 18 22"><rect x="1" y="9" width="16" height="12" rx="3.5" fill="#fff" /><path d="M4.5 9V6a4.5 4.5 0 019 0v3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </span>
          <h2>Saisissez le code</h2>
          <div className={`dots${shake ? " shake" : ""}`} role="img" aria-label={`${code.length} chiffres saisis sur 6`}>
            {Array.from({ length: 6 }).map((_, i) => <i key={i} className={i < code.length ? "on" : ""} />)}
          </div>
          <p className="code-err" role="alert">{err}</p>
          <Keypad
            onKey={onKey}
            onDelete={onDel}
            deleteLabel={code ? "Effacer" : "Annuler"}
            left={<button className="key txt" onClick={() => setSos(true)}>Urgence</button>}
          />
          <button className="lk-help" onClick={hint}>Besoin d’aide ?</button>
          <div className="lk-homebar" aria-hidden><i /></div>
        </div>
      )}

      {sys.torch && <div className="lk-torch" aria-hidden />}
      {sos && (
        <div className="lk-alert-bg" role="alertdialog" aria-label="Appel d’urgence">
          <div className="lk-alert">
            <b>Appel d’urgence</b>
            <p>Vous êtes déjà au commissariat. Les secours sont derrière la porte, avec un café froid.</p>
            <button onClick={() => setSos(false)}>OK</button>
          </div>
        </div>
      )}
    </div>
  );
}

const Rain = () => (
  <svg width="22" height="20" viewBox="0 0 24 22" aria-hidden>
    <path d="M7 12a4.5 4.5 0 01.6-8.9A6 6 0 0118.7 6 3.5 3.5 0 0118 13H7z" fill="#fff" />
    <path d="M8 16l-1.5 3M12.5 16L11 19M17 16l-1.5 3" stroke="#7fc6ff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Appareil photo : vue de la cellule, déclencheur, flash. La mémoire est pleine. */
export function CameraView({ onClose }: { onClose: () => void }) {
  const { state, now } = useGame();
  useTicker(30000);
  const [flash, setFlash] = useState(false);
  const [msg, setMsg] = useState("");
  const [n, setN] = useState(0);
  const msgs = [
    "Mémoire pleine : 4 812 photos de Biscotte.",
    "Toujours pleine. Biscotte ne se supprime pas.",
    "Le planton vous regarde. Il n’aime pas les flashs.",
  ];
  return (
    <div className="lk-cam" role="dialog" aria-label="Appareil photo">
      <div className="cam-top">
        <span>⚡︎ Auto</span>
        <span className="cam-live">● {fictionTime(state, now())}</span>
      </div>
      <div className="cam-view" aria-hidden>
        <svg viewBox="0 0 300 460" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="cam-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6a6458" />
              <stop offset="1" stopColor="#3a3832" />
            </linearGradient>
            <linearGradient id="cam-beam" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffe7a8" stopOpacity="0.45" />
              <stop offset="1" stopColor="#ffe7a8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="300" height="460" fill="url(#cam-wall)" />
          <rect y="300" width="300" height="160" fill="#2c2a26" />
          <polygon points="18,28 92,28 150,300 0,300" fill="url(#cam-beam)" />
          <rect x="22" y="18" width="78" height="36" rx="2" fill="#9ec6e8" />
          <rect x="22" y="18" width="78" height="36" fill="none" stroke="#1a1a1c" strokeWidth="4" />
          <path d="M22 36h78" stroke="#1a1a1c" strokeWidth="3" />
          <rect x="188" y="168" width="96" height="28" rx="3" fill="#5c5348" />
          <rect x="188" y="196" width="100" height="70" rx="4" fill="#4a4036" />
          <path d="M188 210h100" stroke="#2a241e" strokeWidth="6" />
          <rect x="196" y="150" width="28" height="22" rx="2" fill="#efe6d4" transform="rotate(-6 210 161)" />
          <circle cx="210" cy="161" r="6" fill="#c9843a" />
          <text x="204" y="174" fontSize="5" fill="#5a4630">Biscotte</text>
          <rect x="16" y="118" width="70" height="46" rx="2" fill="#d8d2c4" />
          <text x="24" y="138" fontSize="8" fontWeight="700" fill="#3a342c">SILENCE</text>
          <text x="24" y="150" fontSize="6" fill="#3a342c">après 22 h</text>
          <rect x="118" y="150" width="52" height="120" rx="3" fill="#242428" />
          <rect x="128" y="168" width="32" height="8" rx="1" fill="#3a3a40" />
          <ellipse cx="70" cy="340" rx="16" ry="6" fill="#1a1917" />
          <rect x="58" y="312" width="24" height="28" rx="3" fill="#e8e4dc" />
          <rect x="64" y="306" width="12" height="8" rx="2" fill="#c8c4bc" />
          {[70, 140, 210].map((x) => <rect key={x} x={x} y="0" width="7" height="460" fill="#0c0c0e" opacity="0.72" />)}
        </svg>
        <span className="cam-grid" />
      </div>
      <div className="cam-modes"><span>VIDÉO</span><b>PHOTO</b><span>PORTRAIT</span></div>
      <div className="cam-bar">
        <button className="cam-thumb" aria-label="Fermer l’appareil photo" onClick={onClose}>✕</button>
        <button className="cam-shutter" aria-label="Prendre une photo" onClick={() => { setFlash(true); vibrate(10); setTimeout(() => setFlash(false), 180); setMsg(msgs[n % msgs.length]); setN(n + 1); }}><i /></button>
        <span className="cam-thumb" aria-hidden>↺</span>
      </div>
      {msg && <p className="cam-msg" role="status">{msg}</p>}
      {flash && <div className="cam-flash" aria-hidden />}
    </div>
  );
}
