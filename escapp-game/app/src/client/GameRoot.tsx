"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { CallScreen } from "./apps/phone";
import { preloadApps, renderApp } from "./apps/registry";
import { GameProvider, useGame } from "./game";
import { api, clearIdentity, getRecent, getSessionIdentity, readSession, setIdentity, subscribeSession, type Identity } from "./identity";
import { go, useRoute } from "./router";
import { ConnBanner, EndScreen, FictionBanners, PeerToasts, TeamPill, TeamSheet, Toasts } from "./screens/overlays";
import { ControlCenter, DeviceButtons, DynamicIsland, HomeBar, NotificationCenter, PhoneStage, ScreenshotLayer, SystemGestures, TimerWatcher, VolumeHud } from "./screens/system";
import { Spotlight } from "./screens/spotlight";
import { AppSwitcher } from "./screens/switcher";
import { EpilogueCover, pressSide, SleepLayer, TrialCover } from "./screens/timeskip";
import { SfxBridge } from "./sfx-bridge";
import { PhoneHome } from "./screens/home";
import { CameraView, LockScreen } from "./screens/lock";
import { Prologue } from "./screens/phone";
import { fetchInfo, FullScreen, Lobby, ProfileForm, ReclaimList, type PublicInfo } from "./screens/session";
import { InstallScreen, shouldOfferInstall, useGameManifest } from "./install";
import { keepScreenOn, setIconBadge } from "./push";
import { startTutorial, Tutorial, tutorialPending } from "./screens/tutorial";
import { typo } from "./ui/typo";
import { ItemViewer } from "./ui/media";
import { AlertHost } from "./ui/alert";
import { getSys, setSys, useSys } from "./ui/ios";
import { currentMusic, getVolume, stopMusic } from "./sound";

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
    // Appli tout juste installée depuis Safari (iPhone) : elle n’a pas le stockage de Safari,
    // mais le manifeste de la partie lui a passé l’id du joueur (install.tsx). On reprend sa
    // place dès qu’elle est libre, c’est-à-dire une fois l’onglet Safari fermé.
    const moi = new URLSearchParams(location.search).get("moi");
    const mine = moi ? info.players.find((p) => p.id === moi) : undefined;
    if (mine && !mine.connected) {
      const r = await api<{ playerId: string; token: string }>(`/api/games/${code}/reclaim`, { method: "POST", body: JSON.stringify({ playerId: mine.id }) });
      if (r.ok) {
        const id = { code, playerId: r.playerId, token: r.token, name: mine.name, color: mine.color };
        setIdentity(id);
        window.history.replaceState(null, "", `/p/${code}${location.hash}`);
        setPhase({ k: "in", id });
        return;
      }
    }
    if (mine && mine.connected && !info.full) {
      setPhase({ k: "join", info, error: `${mine.name} est encore ouvert dans le navigateur. Ferme cet onglet : ta place se libère en quelques secondes.` });
      window.setTimeout(() => void resolveRef.current(), 5000);
      return;
    }
    if (info.full) setPhase({ k: "full", info });
    else setPhase({ k: "join", info });
  }, [code]);

  const resolveRef = useRef(resolve);
  resolveRef.current = resolve;
  useEffect(() => {
    void resolve();
  }, [resolve]);

  // Onglet de navigateur sur téléphone : l’écran d’installation passe avant le profil.
  const [installGate, setInstallGate] = useState(false);
  useEffect(() => setInstallGate(shouldOfferInstall()), []);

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
  // Le manifeste de la page pointe sur cette partie : l’appli installée d’ici s’ouvrira dessus.
  useGameManifest(code, shown.k === "in" ? shown.id.playerId : undefined);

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

  // Sur ordinateur, le téléphone a ses boutons sur la tranche (volume, bouton latéral).
  const shell = (child: React.ReactNode) => (
    <div className="stage">
      <div className="device-wrap">
        <main className="device">{child}</main>
        <DeviceButtons onSide={pressSide} />
      </div>
      <p className="stage-note">L’Afterwork se joue sur téléphone. Sur ordinateur, il s’affiche dans un cadre de téléphone.</p>
    </div>
  );

  if (shown.k === "loading") return shell(<Connecting />);
  if (shown.k === "join" && installGate) return shell(<InstallScreen code={code} onSkip={() => setInstallGate(false)} />);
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
    <GameProvider identity={shown.id} onUnauthorized={onUnauthorized} fallback={<Connecting />}>
      <GameShell
        onLeft={() => {
          clearIdentity(code, shown.id.playerId);
          router.push("/");
        }}
      />
    </GameProvider>,
  );
}

/**
 * Attente du premier état. Si elle dure, on le dit et on propose de réessayer : en partie à
 * l’aveugle, un rechargement restait muet sur ce spinner (connexions du navigateur prises par
 * d’autres onglets de la partie).
 */
function Connecting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="loading" role="status">
      <div className="conn-wait">
        <div className="spinner" style={{ margin: "0 auto 10px" }} />
        {typo("Connexion à la partie…")}
        {slow && (
          <>
            <p>{typo("La connexion tarde. Si d’autres onglets de cette partie sont ouverts, fermez-les.")}</p>
            <button className="btn sec2" onClick={() => window.location.reload()}>{typo("Réessayer")}</button>
          </>
        )}
      </div>
    </div>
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
  // Tutoriel accompagné (audit 08, §2) : lancé au déverrouillage vu en direct, jamais pour un
  // joueur arrivé en retard ; repris après un rechargement de la page.
  const late = useRef(lateBanner);
  const [tuto, setTuto] = useState(() => {
    try {
      return tutorialPending(identity.code, identity.playerId);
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
  // Le curseur de volume du centre de contrôle part du volume réel (enregistré par sound.ts).
  useEffect(() => {
    setSys({ volume: getVolume() });
  }, []);
  // Un appel passe devant la recherche, le sélecteur et les centres.
  useEffect(() => {
    if (callVisible) setSys({ spotlight: false, switcher: false, nc: false, cc: false });
  }, [callVisible]);
  useEffect(() => {
    if (call && call.state !== "ended") {
      if (currentMusic() === "dance") stopMusic(0.3);
      setSys({ cam: false });
    }
  }, [call]);

  // Audience et fin vécues en direct : le téléphone se verrouille (saut dans le temps), puis
  // l’épilogue passe sur l’écran verrouillé avant la carte « La vérité » (timeskip.tsx).
  const prevStatus = useRef<string | null>(null);
  const [trialAnimate, setTrialAnimate] = useState(false);
  const [epiDone, setEpiDone] = useState(() => state.status === "ended");
  useEffect(() => {
    const p = prevStatus.current;
    prevStatus.current = state.status;
    const calm = { nc: false, cc: false, spotlight: false, switcher: false, asleep: false, idle: false, cam: false };
    if (state.status === "trial" && p !== "trial") {
      setTrialAnimate(p === "playing");
      setSys({ ...calm, cover: "trial" });
    } else if (state.status === "ended" && p !== "ended") {
      if (p === "trial" || p === "playing") {
        setEpiDone(false);
        setSys({ ...calm, cover: "epilogue" });
      } else setEpiDone(true);
    }
  }, [state.status]);

  const leave = async () => {
    await g.act({ type: "leave" });
    onLeft();
  };

  // Les applis chargées à la demande (décor) se préchargent une fois le téléphone ouvert.
  useEffect(() => {
    if (state.phoneUnlocked) preloadApps();
  }, [state.phoneUnlocked]);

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
      if (!late.current && state.status === "playing" && startTutorial(identity.code, identity.playerId)) setTuto(true);
      const t = setTimeout(() => setUnlockAnim(false), 1100);
      wasUnlocked.current = true;
      return () => clearTimeout(t);
    }
    wasUnlocked.current = state.phoneUnlocked;
  }, [state.phoneUnlocked]);

  // Écran réel toujours allumé pendant la partie (audit 08, §3).
  const live = state.status !== "lobby" && state.status !== "ended";
  useEffect(() => (live ? keepScreenOn() : undefined), [live]);

  // Pastille de l’icône (audit 08, §3) : ce qui est arrivé pendant que l’appli était en
  // arrière-plan (notifications de la fiction qui sonnent, messages du groupe). Les pastilles
  // « vécues » de la nuit (2 847 mails…) restent dans le faux téléphone : sur l’icône réelle,
  // elles ne diraient rien. Remise à zéro au retour dans l’appli.
  const [hiddenAt, setHiddenAt] = useState<number | null>(null);
  const nowRef = useRef(g.now);
  nowRef.current = g.now;
  useEffect(() => {
    const on = () => setHiddenAt(document.visibilityState === "hidden" ? nowRef.current() : null);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  const badgeCount = hiddenAt === null ? 0 : state.notifications.filter((n) => !n.silent && n.t > hiddenAt).length + state.chat.filter((m) => m.by !== state.you.id && m.t > hiddenAt).length;
  useEffect(() => setIconBadge(badgeCount), [badgeCount]);
  useEffect(() => () => setIconBadge(0), []);

  // Pas de veille simulée pendant un appel (le testeur l’a vue éteindre l’écran en pleine
  // conversation avec Jojo : l’appel « terminé » côté serveur s’affiche encore jusqu’au bout).
  // L’écran d’appel rallume tout, et le compteur d’inactivité repart à sa fermeture.
  useEffect(() => {
    if (callVisible) {
      const s = getSys();
      if (s.asleep || s.idle) setSys({ asleep: false, idle: false });
      return () => {
        window.dispatchEvent(new Event("pointerdown"));
      };
    }
  }, [callVisible]);

  if (state.status === "lobby") {
    return (
      <>
        <Lobby onInstall={() => setInstall(true)} onLeave={leave} />
        {install && <InstallScreen code={state.code} mode="sheet" onSkip={() => setInstall(false)} />}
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
  const showEnd = state.status === "ended" && epiDone && !endHidden;
  const covered = sys.cover !== null || sys.asleep;
  const overlayOpen = !!team || callVisible || showEnd || covered;
  const onHome = unlocked && !inApp && !overlayOpen && route[0] !== "call";

  return (
    <>
      {unlocked && <PhoneStage route={route} home={<PhoneHome entering={unlockAnim} />} renderApp={(r) => <PhoneRouter route={r} />} />}
      {(!unlocked || unlockAnim) && (
        <div className="lock-layer" style={{ position: "absolute", inset: 0, zIndex: 60, pointerEvents: unlocked ? "none" : undefined }}>
          <LockScreen leaving={unlocked} />
        </div>
      )}
      <DynamicIsland
        hidden={callVisible || fullView}
        unlocking={unlockAnim}
        showVerdict={state.status === "ended" && endHidden}
        onOpenEnd={() => setEndHidden(false)}
        onOpenCall={() => { setCallMin(null); go("#/call"); }}
      />
      <SystemGestures inApp={inApp && !fullView && !overlayOpen} allowTop={!fullView && !overlayOpen} unlocked={unlocked} onHome={onHome} />
      {inApp && !fullView && !overlayOpen && <HomeBar />}
      {lateBanner && (
        <button className="toast late-banner" onClick={() => { setLateBanner(false); sessionStorage.setItem(prologueKey, "1"); setTeam("journal"); }}>
          Tu arrives en cours de partie. <b style={{ color: "#ffd60a" }}>Voir le journal</b>
        </button>
      )}
      {!team && !callVisible && !fullView && !covered && <TeamPill onOpen={() => setTeam("journal")} />}
      {callVisible && <CallScreen onMinimize={() => { setCallMin(call!.id); if (route[0] === "call") window.location.replace("#/telephone"); }} />}
      {sys.cover === "trial" && state.status === "trial" && <TrialCover animate={trialAnimate} />}
      {sys.cover === "epilogue" && state.status === "ended" && <EpilogueCover onDone={() => setEpiDone(true)} />}
      {showEnd && (
        <EndScreen
          onPhone={() => { setEndHidden(true); setSys({ cover: null }); }}
          onJournal={() => { setEndHidden(true); setSys({ cover: null }); setTeam("journal"); }}
          onNew={() => { window.location.href = "/?nouvelle=1"; }}
        />
      )}
      {team && <TeamSheet initialTab={team} onClose={() => setTeam(null)} />}
      {tuto && unlocked && state.status === "playing" && (
        <Tutorial teamOpen={!!team} callVisible={callVisible} hidden={fullView || showEnd || unlockAnim} onEnd={() => setTuto(false)} />
      )}
      {unlocked && <FictionBanners currentHash={hash} />}
      {unlocked && <Spotlight />}
      {unlocked && <AppSwitcher currentApp={inApp ? route[0] : ""} />}
      <NotificationCenter />
      <ControlCenter />
      {sys.cam && (
        <div style={{ position: "absolute", inset: 0, zIndex: 96 }}>
          <CameraView onClose={() => setSys({ cam: false })} />
        </div>
      )}
      <SleepLayer active={(state.status === "playing" || (state.status === "ended" && endHidden)) && !callVisible} />
      {sys.brightness < 0.99 && <div className="dimmer" style={{ opacity: (1 - sys.brightness) * 0.85 }} aria-hidden />}
      {sys.torch && unlocked && <div className="torch-glow" aria-hidden />}
      <ScreenshotLayer />
      <VolumeHud />
      {/* Alertes, feuilles d’actions et HUD de la fiction (ui/alert.tsx). */}
      <AlertHost />
      <TimerWatcher />
      <SfxBridge />
      <PeerToasts />
      <Toasts />
      <ConnBanner onJournal={() => setTeam("journal")} />
    </>
  );
}

/** Toutes les applis passent par le registre (apps/registry.tsx) ; « view » est la visionneuse de pièces. */
function PhoneRouter({ route }: { route: string[] }) {
  const app = route[0];
  if (app === undefined || app === "" || app === "call") return null;
  if (app === "view") return <ItemViewer refId={route.slice(1).join("/")} />;
  return renderApp(route) ?? <UnknownApp />;
}

function UnknownApp() {
  useEffect(() => {
    window.location.replace("#/");
  }, []);
  return null;
}
