"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { MessagesApp } from "./apps/messages";
import { CallScreen, TelephoneApp } from "./apps/phone";
import { FaceboucApp } from "./apps/facebouc";
import { GmailleApp } from "./apps/gmaille";
import { InstagrimApp } from "./apps/instagrim";
import { GalerieApp } from "./apps/galerie";
import { MapzApp } from "./apps/mapz";
import { NavigateurApp } from "./apps/navigateur";
import { NotesApp } from "./apps/notes";
import { ReglagesApp } from "./apps/reglages";
import { SanteApp } from "./apps/sante";
import { MeteoApp } from "./apps/meteo";
import { CalendrierApp } from "./apps/calendrier";
import { GameProvider, useGame } from "./game";
import { api, clearIdentity, getRecent, getSessionIdentity, readSession, setIdentity, subscribeSession, type Identity } from "./identity";
import { go, useRoute } from "./router";
import { ConnBanner, EndScreen, FictionBanners, PeerToasts, TeamPill, TeamSheet, Toasts, TrialScreen } from "./screens/overlays";
import { ControlCenter, DynamicIsland, HomeBar, NotificationCenter, PhoneStage, SystemGestures } from "./screens/system";
import { PhoneHome } from "./screens/home";
import { CameraView, LockScreen } from "./screens/lock";
import { Prologue } from "./screens/phone";
import { fetchInfo, FullScreen, InstallHelp, Lobby, ProfileForm, ReclaimList, type PublicInfo } from "./screens/session";
import { Spinner } from "./ui/common";
import { ItemViewer } from "./ui/media";
import { AlertHost } from "./ui/alert";
import { getSys, setSys, useSys } from "./ui/ios";
import { currentMusic, stopMusic } from "./sound";

type Phase =
  | { k: "loading" }
  | { k: "notfound"; message: string }
  | { k: "join"; info: PublicInfo; error?: string; suggestion?: string; busy?: boolean }
  | { k: "full"; info: PublicInfo }
  | { k: "in"; id: Identity };

export function GameRoot({ code: rawCode }: { code: string }) {
  const code = rawCode.toUpperCase();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>(() => {
    if (typeof window === "undefined") return { k: "loading" };
    const sess = getSessionIdentity(code);
    return sess ? { k: "in", id: sess } : { k: "loading" };
  });

  const resolve = useCallback(async () => {
    const sess = getSessionIdentity(code);
    if (sess) {
      setPhase({ k: "in", id: sess });
      return;
    }
    const info = await fetchInfo(code);
    if (!info.ok) {
      setPhase({ k: "notfound", message: info.message ?? "Partie introuvable." });
      return;
    }
    // Reprise automatique : une place connue sur cet appareil, et personne d’autre ne l’occupe.
    const recent = getRecent().find((r) => r.code === code && info.players.some((p) => p.id === r.playerId && !p.connected));
    if (recent) {
      setIdentity(recent);
      setPhase({ k: "in", id: recent });
      return;
    }
    if (info.full) setPhase({ k: "full", info });
    else setPhase({ k: "join", info });
  }, [code]);

  useEffect(() => {
    void resolve();
  }, [resolve]);

  // setState pendant l’hydratation peut rester en file. On le rejoue juste
  // après, en forçant la peinture, pour quitter « Connexion à la partie ».
  useEffect(() => {
    const t = window.setTimeout(() => {
      const sess = getSessionIdentity(code);
      if (!sess) return;
      flushSync(() => {
        setPhase((p) => (p.k === "in" && p.id.token === sess.token ? p : { k: "in", id: sess }));
      });
    }, 0);
    return () => window.clearTimeout(t);
  }, [code]);

  // Lecture directe de la session, hors setState : pendant l’hydratation, un
  // setState restait coincé et l’écran ne quittait plus « Connexion à la partie ».
  const session = useSyncExternalStore(subscribeSession, () => readSession(code), () => null);
  const shown: Phase = phase.k === "loading" && session ? { k: "in", id: session } : phase;

  const onUnauthorized = useCallback(() => {
    clearIdentity(code);
    setPhase({ k: "loading" });
    void resolve();
  }, [code, resolve]);

  const reclaim = async (playerId: string) => {
    const r = await api<{ playerId: string; token: string }>(`/api/games/${code}/reclaim`, { method: "POST", body: JSON.stringify({ playerId }) });
    if (r.ok) {
      const id = { code, playerId: r.playerId, token: r.token };
      setIdentity(id);
      setPhase({ k: "in", id });
    } else {
      const info = await fetchInfo(code);
      if (info.ok) setPhase({ k: "join", info, error: r.message });
    }
  };

  const shell = (child: React.ReactNode) => (
    <div className="stage">
      <main className="device">{child}</main>
      <p className="stage-note">L’Afterwork se joue sur téléphone. Sur ordinateur, il s’affiche dans un cadre de téléphone.</p>
    </div>
  );

  if (shown.k === "loading") return shell(<Spinner label="Connexion à la partie…" />);
  if (shown.k === "notfound") {
    return shell(
      <div className="screen app-layer">
        <div className="scroll" style={{ display: "grid", alignContent: "center" }}>
          <h1 className="t1 pad">Partie introuvable</h1>
          <p className="lead pad">{shown.message} Le lien a peut-être expiré, ou le code est mal recopié.</p>
        </div>
        <div className="foot"><button className="btn" onClick={() => router.push("/")}>Retour à l’accueil</button></div>
      </div>,
    );
  }
  if (shown.k === "full") return shell(<FullScreen info={shown.info} onReclaim={reclaim} onHome={() => router.push("/")} />);
  if (shown.k === "join") {
    const info = shown.info;
    return shell(
      <div className="screen">
        <ProfileForm
          title={info.status === "lobby" ? "Rejoindre la partie" : "Rejoindre l’enquête en cours"}
          lead={`Partie ${code}, ${info.players.length} joueur${info.players.length > 1 ? "s" : ""} : ${info.players.map((p) => p.name).join(", ") || "personne pour l’instant"}.${info.status !== "lobby" ? " Le journal te mettra à niveau." : ""}`}
          cta={info.status === "lobby" ? "Entrer dans le salon" : "Rejoindre la partie"}
          taken={info.players.map((p) => p.color)}
          busy={shown.busy}
          error={shown.error}
          suggestion={shown.suggestion}
          onBack={() => router.push("/")}
          onSubmit={async (name, color) => {
            setPhase({ ...shown, busy: true, error: undefined });
            const r = await api<{ playerId: string; token: string; late: boolean; suggestion?: string }>(`/api/games/${code}/join`, { method: "POST", body: JSON.stringify({ name, color }) });
            if (r.ok) {
              const id = { code, playerId: r.playerId, token: r.token, name, color };
              setIdentity(id);
              if (r.late) sessionStorage.setItem(`afw:prologue:${code}:${r.playerId}`, "late");
              setPhase({ k: "in", id });
            } else if (r.error === "full") {
              const fresh = await fetchInfo(code);
              setPhase(fresh.ok ? { k: "full", info: fresh } : { k: "notfound", message: r.message ?? "" });
            } else {
              setPhase({ ...shown, busy: false, error: r.message, suggestion: r.suggestion });
            }
          }}
        />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 90, maxHeight: "30%", overflowY: "auto" }}>
          <ReclaimList info={info} onReclaim={reclaim} />
        </div>
      </div>,
    );
  }
  return shell(
    <GameProvider identity={shown.id} onUnauthorized={onUnauthorized} fallback={<Spinner label="Connexion à la partie…" />}>
      <GameShell
        onLeft={() => {
          clearIdentity(code, shown.id.playerId);
          router.push("/");
        }}
      />
    </GameProvider>,
  );
}

function GameShell({ onLeft }: { onLeft: () => void }) {
  const g = useGame();
  const { state, identity } = g;
  const route = useRoute();
  const [install, setInstall] = useState(false);
  const [team, setTeam] = useState<null | "journal" | "messages">(null);
  const [callMin, setCallMin] = useState<string | null>(null);
  const [endHidden, setEndHidden] = useState(false);
  const prologueKey = `afw:prologue:${identity.code}:${identity.playerId}`;
  const [prologueDone, setPrologueDone] = useState(() => {
    try {
      return !!sessionStorage.getItem(prologueKey);
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const t = setTimeout(() => setLateBanner(false), 12000);
    return () => clearTimeout(t);
  }, []);
  const [lateBanner, setLateBanner] = useState(() => {
    try {
      return sessionStorage.getItem(prologueKey) === "late";
    } catch {
      return false;
    }
  });

  // Les routes « équipe » et « appel » sont des surcouches pilotées par le hash.
  useEffect(() => {
    if (route[0] === "equipe") {
      setTeam(route[1] === "messages" ? "messages" : "journal");
      window.history.replaceState(null, "", "#/");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
    if (route[0] === "call") setCallMin(null);
  }, [route]);

  // Un appel entrant réapparaît même si on avait réduit le précédent.
  const call = state.call;
  const callVisible = !!call && (call.state === "ringing" || callMin !== call.id);
  useEffect(() => {
    if (call && call.state !== "ended") {
      if (currentMusic() === "dance") stopMusic(0.3);
      setSys({ cam: false });
    }
  }, [call]);

  const leave = async () => {
    await g.act({ type: "leave" });
    onLeft();
  };

  // Déverrouillage vu en direct (par soi ou par un autre joueur) : l’animation se joue chez tous.
  const sys = useSys();
  const [unlockAnim, setUnlockAnim] = useState(false);
  const wasUnlocked = useRef(state.phoneUnlocked);
  useEffect(() => {
    if (!wasUnlocked.current && state.phoneUnlocked) {
      const dest = getSys().pending;
      if (dest) {
        go(dest);
        setSys({ pending: null });
      }
      setUnlockAnim(true);
      const t = setTimeout(() => setUnlockAnim(false), 1100);
      wasUnlocked.current = true;
      return () => clearTimeout(t);
    }
    wasUnlocked.current = state.phoneUnlocked;
  }, [state.phoneUnlocked]);

  if (state.status === "lobby") {
    return (
      <>
        <Lobby onInstall={() => setInstall(true)} onLeave={leave} />
        {install && <InstallHelp onClose={() => setInstall(false)} />}
        <Toasts />
        <ConnBanner onJournal={() => setTeam("journal")} />
        <PeerToasts />
      </>
    );
  }

  if (!prologueDone && state.status === "playing" && !state.phoneUnlocked) {
    return (
      <Prologue
        onDone={() => {
          sessionStorage.setItem(prologueKey, "1");
          setPrologueDone(true);
        }}
      />
    );
  }

  const hash = `#/${route.join("/")}`;
  const unlocked = state.phoneUnlocked;
  const inApp = unlocked && route.length > 0 && route[0] !== "call";
  // Visionneuses plein écran (pièce, vidéo, story) : pas de pastille ni de barre par-dessus.
  const fullView = unlocked && (route[0] === "view" || (route[0] === "instagrim" && route[1] === "story"));
  const overlayOpen = !!team || callVisible || state.status === "trial" || (state.status === "ended" && !endHidden);

  return (
    <>
      {unlocked && <PhoneStage route={route} home={<PhoneHome entering={unlockAnim} />} renderApp={(r) => <PhoneRouter route={r} />} />}
      {(!unlocked || unlockAnim) && (
        <div className="lock-layer" style={{ position: "absolute", inset: 0, zIndex: 60, pointerEvents: unlocked ? "none" : undefined }}>
          <LockScreen leaving={unlocked} />
        </div>
      )}
      <DynamicIsland hidden={callVisible || fullView || state.status === "trial"} unlocking={unlockAnim} onOpenCall={() => { setCallMin(null); go("#/call"); }} />
      <SystemGestures inApp={inApp && !fullView && !overlayOpen} allowTop={!fullView && !overlayOpen} unlocked={unlocked} />
      {inApp && !fullView && !overlayOpen && <HomeBar />}
      {lateBanner && (
        <button className="toast late-banner" onClick={() => { setLateBanner(false); sessionStorage.setItem(prologueKey, "1"); setTeam("journal"); }}>
          Tu arrives en cours de partie. <b style={{ color: "#ffd60a" }}>Voir le journal</b>
        </button>
      )}
      {!team && !callVisible && !fullView && <TeamPill onOpen={() => setTeam("journal")} />}
      {callVisible && <CallScreen onMinimize={() => { setCallMin(call!.id); if (route[0] === "call") window.location.replace("#/telephone"); }} />}
      {state.status === "trial" && <TrialScreen />}
      {state.status === "ended" && !endHidden && (
        <EndScreen
          onPhone={() => setEndHidden(true)}
          onJournal={() => { setEndHidden(true); setTeam("journal"); }}
          onNew={() => { window.location.href = "/?nouvelle=1"; }}
        />
      )}
      {state.status === "ended" && endHidden && !team && !callVisible && !fullView && (
        <button className="endpill" onClick={() => setEndHidden(false)} aria-label="Verdict : Max est libre. Revoir la fin">
          <span className="pill">⚖️ Verdict</span>
        </button>
      )}
      {team && <TeamSheet initialTab={team} onClose={() => setTeam(null)} />}
      {unlocked && <FictionBanners currentHash={hash} />}
      <NotificationCenter />
      <ControlCenter />
      {sys.cam && (
        <div style={{ position: "absolute", inset: 0, zIndex: 96 }}>
          <CameraView onClose={() => setSys({ cam: false })} />
        </div>
      )}
      {sys.brightness < 0.99 && <div className="dimmer" style={{ opacity: (1 - sys.brightness) * 0.85 }} aria-hidden />}
      {sys.torch && unlocked && <div className="torch-glow" aria-hidden />}
      {/* Alertes, feuilles d’actions et HUD de la fiction (ui/alert.tsx). */}
      <AlertHost />
      <PeerToasts />
      <Toasts />
      <ConnBanner onJournal={() => setTeam("journal")} />
    </>
  );
}

function PhoneRouter({ route }: { route: string[] }) {
  const [app, a1, a2] = route;
  switch (app) {
    case undefined:
    case "":
    case "call":
      return null;
    case "messages":
      return <MessagesApp app="messages" thread={a1} />;
    case "whatsup":
      return <MessagesApp app="whatsup" thread={a1} />;
    case "gmaille":
      return <GmailleApp id={a1} />;
    case "instagrim":
      return <InstagrimApp sub={a1} arg={a2} />;
    case "facebouc":
      return <FaceboucApp id={a1} />;
    case "navigateur":
      return <NavigateurApp id={a1} />;
    case "reglages":
      return <ReglagesApp sub={a1} />;
    case "mapz":
      return <MapzApp sub={a1} />;
    case "galerie":
      return <GalerieApp sub={a1} arg={a2} />;
    case "telephone":
      return <TelephoneApp />;
    case "notes":
      return <NotesApp id={a1} arg={a2} />;
    case "sante":
      return <SanteApp sub={a1} />;
    case "meteo":
      return <MeteoApp />;
    case "calendrier":
      return <CalendrierApp day={a1} />;
    case "view":
      return <ItemViewer refId={route.slice(1).join("/")} />;
    default:
      return <UnknownApp />;
  }
}

function UnknownApp() {
  useEffect(() => {
    window.location.replace("#/");
  }, []);
  return null;
}
