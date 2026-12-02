"use client";

/**
 * Installation en PWA (audit 08, §1) : un vrai écran avant le salon quand le jeu tourne dans un
 * onglet de navigateur mobile, avec les étapes de l’appareil, et un rappel discret au salon.
 *
 * Garder la partie à travers l’installation. Sur iPhone, Safari et l’appli installée ont deux
 * stockages séparés : rien de ce que le jeu a rangé dans Safari ne passe dans l’appli. On choisit
 * donc un `start_url` propre à la partie : sur /p/<code>, le lien du manifeste devient
 * /api/manifest/<code>?moi=<joueur>, et l’appli installée s’ouvre sur /p/<code>?app=1&moi=…
 * GameRoot reprend alors la place du joueur si elle est libre (onglet Safari fermé). Pourquoi
 * pas le presse-papiers seul : il demande une confirmation à chaque lecture sur iOS et peut être
 * écrasé entre-temps. Il reste en secours (« Copier le code »), et l’accueil de l’appli installée
 * propose « Coller » dans le champ du code.
 * Sur Android, Chrome et l’appli installée partagent le stockage : rien à faire de plus.
 */
import "./install.css";
import { useEffect, useState, useSyncExternalStore } from "react";
import { isStandalone } from "./push";
import { typo } from "./ui/typo";

// ————————————————————————————————— Appareil

export type InstallPlatform = "ios-safari" | "ios-other" | "android" | "other" | "desktop";

export function installPlatform(): InstallPlatform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent;
  const ipadOs = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || ipadOs) return /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/.test(ua)) return /Chrome\//.test(ua) && !/SamsungBrowser|Firefox|OPR\//.test(ua) ? "android" : "other";
  if (/Mobile|Opera Mini|IEMobile/.test(ua)) return "other";
  return "desktop";
}

/** Le jeu tourne dans un onglet de navigateur de téléphone (pas installé, pas sur ordinateur). */
export function inMobileTab() {
  return typeof window !== "undefined" && !isStandalone() && installPlatform() !== "desktop";
}

const SKIP = "afw:install:skip";
export function installSkipped() {
  try {
    return sessionStorage.getItem(SKIP) === "1";
  } catch {
    return false;
  }
}
export function skipInstall() {
  try {
    sessionStorage.setItem(SKIP, "1");
  } catch {
    /* rien */
  }
}

/** Faut-il montrer l’écran d’installation avant le salon ? Jamais sur ordinateur. */
export function shouldOfferInstall() {
  return inMobileTab() && !installSkipped();
}

// ————————————————————————————————— Invite native de Chrome (Android)

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// L’événement part tôt, parfois avant le montage de l’écran : on l’attrape dès le chargement.
let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const bipListeners = new Set<() => void>();
const bipEmit = () => bipListeners.forEach((l) => l());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    bipEmit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    bipEmit();
  });
}
function useInstallPrompt() {
  const snap = useSyncExternalStore(
    (l) => {
      bipListeners.add(l);
      return () => bipListeners.delete(l);
    },
    () => (installed ? "installed" : deferred ? "ready" : "none"),
    () => "none",
  );
  return snap as "installed" | "ready" | "none";
}

// ————————————————————————————————— Manifeste propre à la partie

/** Pointe le manifeste de la page vers la partie en cours (et le joueur, s’il est connu). */
export function useGameManifest(code: string, playerId?: string) {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) return;
    const before = link.getAttribute("href") ?? "/manifest.webmanifest";
    link.setAttribute("href", `/api/manifest/${encodeURIComponent(code)}${playerId ? `?moi=${encodeURIComponent(playerId)}` : ""}`);
    return () => link.setAttribute("href", before);
  }, [code, playerId]);
}

// ————————————————————————————————— Illustrations (dessinées, sans capture d’Apple)

/** Pictogramme « Partager » d’iOS : un carré ouvert et une flèche vers le haut. */
function ShareGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M8.5 9H7a2 2 0 00-2 2v8a2 2 0 002 2h10a2 2 0 002-2v-8a2 2 0 00-2-2h-1.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M12 2.8v11.4M8.4 6.3L12 2.8l3.6 3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
/** « Sur l’écran d’accueil » : un carré arrondi avec un plus. */
function AddGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M12 8v8M8 12h8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
function DotsGlyph({ vertical = false }: { vertical?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden style={vertical ? { transform: "rotate(90deg)" } : undefined}>
      <circle cx="5.5" cy="12" r="1.8" fill="currentColor" />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
      <circle cx="18.5" cy="12" r="1.8" fill="currentColor" />
    </svg>
  );
}

/** Barre du bas de Safari, le bouton Partager entouré. */
function SafariBar() {
  return (
    <div className="ins-mock ins-safari" aria-hidden>
      <svg width="12" height="20" viewBox="0 0 12 20"><path d="M10 2L2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <span className="ins-url">{typo("afterwork")}</span>
      <span className="ins-hot"><ShareGlyph /></span>
      <span className="ins-dim"><DotsGlyph /></span>
    </div>
  );
}
/** Ligne de la feuille de partage. */
function ShareRow() {
  return (
    <div className="ins-mock ins-row" aria-hidden>
      <span>{typo("Sur l’écran d’accueil")}</span>
      <span className="ins-hot sq"><AddGlyph /></span>
    </div>
  );
}
/** En-tête de la fenêtre d’ajout, « Ajouter » en évidence. */
function AddHeader() {
  return (
    <div className="ins-mock ins-head" aria-hidden>
      <span className="ins-dim">{typo("Annuler")}</span>
      <b>{typo("Écran d’accueil")}</b>
      <span className="ins-hot txt">{typo("Ajouter")}</span>
    </div>
  );
}
/** Menu ⋮ de Chrome et sa ligne « Ajouter à l’écran d’accueil ». */
function ChromeMenu() {
  return (
    <div className="ins-mock ins-row" aria-hidden>
      <span>{typo("Ajouter à l’écran d’accueil")}</span>
      <span className="ins-hot sq"><DotsGlyph vertical /></span>
    </div>
  );
}

// ————————————————————————————————— Écran

interface Step {
  t: string;
  s?: string;
  art: React.ReactNode;
}

const GAIN: Record<Exclude<InstallPlatform, "desktop">, string> = {
  // iOS : l’écran ne reste allumé que si le système gère le verrou d’écran dans une appli installée.
  "ios-safari": "En plein écran, avec les notifications d’appels et de messages. Sur les iPhone récents, l’écran reste allumé.",
  "ios-other": "En plein écran, avec les notifications d’appels et de messages. Sur les iPhone récents, l’écran reste allumé.",
  android: "En plein écran, avec les notifications, les vibrations, et un écran qui ne se met pas en veille.",
  other: "En plein écran, sans barre d’adresse, avec les notifications de la partie.",
};

function stepsFor(p: InstallPlatform): Step[] {
  if (p === "ios-safari") {
    return [
      { t: "Touche Partager", s: "En bas de Safari. Si tu ne le vois pas, touche d’abord ⋯ en bas à droite.", art: <SafariBar /> },
      { t: "Choisis « Sur l’écran d’accueil »", s: "Fais défiler la liste si besoin.", art: <ShareRow /> },
      { t: "Touche « Ajouter »", s: "Puis ouvre L’Afterwork depuis son icône.", art: <AddHeader /> },
    ];
  }
  if (p === "ios-other") {
    return [
      { t: "Touche Partager", s: "Dans la barre d’adresse, en haut ou en bas selon le navigateur.", art: <SafariBar /> },
      { t: "Choisis « Sur l’écran d’accueil »", art: <ShareRow /> },
      { t: "Touche « Ajouter »", s: "Puis ouvre L’Afterwork depuis son icône.", art: <AddHeader /> },
    ];
  }
  return [
    { t: "Ouvre le menu du navigateur", s: p === "android" ? "Les trois points ⋮, en haut à droite." : "Souvent ⋮ ou ≡, près de la barre d’adresse.", art: <ChromeMenu /> },
    { t: "Choisis « Ajouter à l’écran d’accueil »", s: "Parfois appelé « Installer l’appli ». Puis ouvre L’Afterwork depuis son icône.", art: null },
  ];
}

/**
 * Écran d’installation. `gate` : avant le salon, plein écran, « Jouer quand même dans le
 * navigateur » en petit. `sheet` : ouvert depuis le rappel du salon, avec « Fermer ».
 */
export function InstallScreen({ code, onSkip, mode = "gate" }: { code?: string; onSkip: () => void; mode?: "gate" | "sheet" }) {
  const [platform, setPlatform] = useState<InstallPlatform>("other");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const prompt = useInstallPrompt();
  useEffect(() => setPlatform(installPlatform()), []);
  const p = platform === "desktop" ? "other" : platform;
  const native = p === "android" && prompt === "ready";
  const steps = stepsFor(p);

  const install = async () => {
    if (!deferred) return;
    setBusy(true);
    try {
      await deferred.prompt();
      const r = await deferred.userChoice;
      if (r.outcome === "accepted") {
        installed = true;
        deferred = null;
        bipEmit();
      }
    } catch {
      /* invite refusée ou déjà utilisée */
    }
    setBusy(false);
  };
  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* presse-papiers refusé : le code reste affiché */
    }
  };
  const skip = () => {
    skipInstall();
    onSkip();
  };

  return (
    <div className="screen app-layer ins" role={mode === "sheet" ? "dialog" : undefined} aria-label={mode === "sheet" ? "Installer l’appli" : undefined} style={mode === "sheet" ? { zIndex: 80 } : undefined}>
      {mode === "sheet" && <button className="back" onClick={onSkip} style={{ marginLeft: 8 }}>{typo("Salon")}</button>}
      <div className="scroll">
        <div className="ins-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ins-icon" src="/apple-icon" alt="" width={64} height={64} />
          <h1 className="ins-title">{typo("Ajoute L’Afterwork à ton écran d’accueil")}</h1>
          <p className="ins-gain">{typo(GAIN[p])}</p>
        </div>

        {prompt === "installed" ? (
          <div className="ins-done" role="status">
            <b>{typo("C’est installé.")}</b>
            <span>{typo(`Ouvre L’Afterwork depuis ton écran d’accueil${code ? ` : la partie ${code} s’y ouvrira` : ""}.`)}</span>
          </div>
        ) : native ? (
          <div className="pad" style={{ marginTop: 8 }}>
            <button className="btn" onClick={install} disabled={busy}>{typo(busy ? "Un instant…" : "Installer l’appli")}</button>
          </div>
        ) : (
          <ol className="ins-steps">
            {steps.map((s, i) => (
              <li key={s.t}>
                <span className="ins-n num" aria-hidden>{i + 1}</span>
                <div className="ins-txt">
                  <b>{typo(s.t)}</b>
                  {s.s && <span>{typo(s.s)}</span>}
                  {s.art}
                </div>
              </li>
            ))}
          </ol>
        )}

      </div>
      <div className="foot">
        {code && prompt !== "installed" && (
          <div className="ins-code">
            <span>
              {typo("Partie")} <b className="num">{code}</b>{typo(p === "android" ? " : elle t’attendra dans l’appli." : " : l’appli s’ouvrira dessus.")}
            </span>
            {p !== "android" && <button className="link" onClick={copy}>{typo(copied ? "Copié" : "Copier")}</button>}
          </div>
        )}
        {mode === "sheet" ? (
          <button className="btn sec2" onClick={onSkip}>{typo("Fermer")}</button>
        ) : (
          <button className="ins-skip" onClick={skip}>{typo("Jouer quand même dans le navigateur")}</button>
        )}
      </div>
    </div>
  );
}

/** Rappel discret au salon, seulement dans un onglet de téléphone. */
export function InstallReminder({ onOpen }: { onOpen: () => void }) {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(inMobileTab()), []);
  if (!show) return null;
  return (
    <button className="ins-remind" onClick={onOpen}>
      <AddGlyph size={18} />
      <span>{typo("Pour jouer en plein écran, ajoute l’appli à l’écran d’accueil.")}</span>
    </button>
  );
}
