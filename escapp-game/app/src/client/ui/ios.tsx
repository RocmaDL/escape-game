"use client";

// Briques « iOS » partagées : petit état système (lampe, luminosité…), interrupteur,
// page à grand titre qui se replie au défilement, barre d’onglets, icônes de Réglages,
// fond d’écran dessiné. Styles : ./ios.css.
import "./ios.css";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { back as goBack } from "../router";
import { StatusBar } from "./common";

// ————————————————————————————————— État système local (par appareil, hors serveur)

export interface SysState {
  torch: boolean;
  brightness: number; // 0.35 → 1
  volume: number; // 0 → 1
  dnd: boolean;
  bluetooth: boolean;
  airplane: boolean; // mode Avion (jouet local : la partie continue, comme un Wi-Fi d’hôtel)
  nc: boolean; // centre de notifications ouvert
  cc: boolean; // centre de contrôle ouvert
  lowPower: boolean;
  cam: boolean; // appareil photo par-dessus l’écran
  pending: string | null; // route à ouvrir après le code
  spotlight: boolean; // recherche (glisser vers le bas au milieu de l’accueil)
  switcher: boolean; // sélecteur d’applis (glisser vers le haut et maintenir)
  timerEnd: number | null; // minuteur du centre de contrôle (instant local, ms)
  timerRinging: boolean; // le minuteur sonne
  asleep: boolean; // écran éteint (veille, bouton latéral)
  /** Écran verrouillé posé par-dessus le téléphone déjà ouvert : après la veille, pendant l’audience, à l’épilogue. */
  cover: null | "sleep" | "trial" | "epilogue";
  /** Écran assombri avant la veille (90 s sans toucher). */
  idle: boolean;
}

let sys: SysState = {
  torch: false, brightness: 1, volume: 0.7, dnd: false, bluetooth: true, airplane: false, nc: false, cc: false, lowPower: false, cam: false, pending: null,
  spotlight: false, switcher: false, timerEnd: null, timerRinging: false, asleep: false, cover: null, idle: false,
};
const listeners = new Set<() => void>();

export function getSys(): SysState {
  return sys;
}

export function setSys(patch: Partial<SysState>) {
  sys = { ...sys, ...patch };
  listeners.forEach((l) => l());
}

export function useSys(): SysState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => sys,
    () => sys,
  );
}

export function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

// ————————————————————————————————— Interrupteur

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange?: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`ios-toggle${on ? " on" : ""}`}
      aria-disabled={disabled || undefined}
      onClick={(e) => {
        e.stopPropagation();
        onChange?.(!on);
      }}
    >
      <i />
    </button>
  );
}

// ————————————————————————————————— Page à grand titre

/**
 * Écran iOS standard : barre d’état, barre de navigation (titre compact qui apparaît
 * quand le grand titre passe sous la barre), grand titre, contenu défilant.
 */
export function IosPage({
  title,
  backTo,
  backLabel,
  onBack,
  end,
  large = true,
  children,
  className = "",
  tabbar,
  below,
  bg,
}: {
  title: string;
  backTo?: string;
  backLabel?: string;
  onBack?: () => void;
  end?: ReactNode;
  large?: boolean;
  children: ReactNode;
  className?: string;
  tabbar?: ReactNode;
  /** Contenu fixe sous le grand titre (recherche…), défile avec lui. */
  below?: ReactNode;
  bg?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(!large);
  useEffect(() => {
    const el = ref.current;
    if (!el || !large) return;
    const on = () => setCollapsed(el.scrollTop > 34);
    el.addEventListener("scroll", on, { passive: true });
    return () => el.removeEventListener("scroll", on);
  }, [large]);
  const hasBack = !!(onBack || (backTo && backTo !== "#/"));
  return (
    <div className={`screen ios-page ${className}`} style={bg ? { background: bg } : undefined}>
      <StatusBar />
      <header className={`ios-nav${collapsed ? " solid" : ""}`}>
        {hasBack ? (
          <button className="back" onClick={() => (onBack ? onBack() : goBack(backTo!))}>
            {backLabel ?? "Retour"}
          </button>
        ) : (
          <span />
        )}
        <h2 aria-hidden={large && !collapsed} style={{ opacity: collapsed ? 1 : 0 }}>{title}</h2>
        <span className="end">{end}</span>
      </header>
      <div className="scroll" ref={ref}>
        {large && <h1 className="lt ios-lt">{title}</h1>}
        {below}
        {children}
        <div style={{ height: tabbar ? 96 : 40 }} />
      </div>
      {tabbar}
    </div>
  );
}

// ————————————————————————————————— Barre d’onglets

export function TabBar<T extends string>({ tabs, value, onChange, accent = "var(--action)" }: { tabs: { id: T; label: string; icon: ReactNode }[]; value: T; onChange: (t: T) => void; accent?: string }) {
  return (
    <nav className="ios-tabbar" role="tablist" style={{ ["--accent" as string]: accent }}>
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}>
          <span className="ti" aria-hidden>{t.icon}</span>
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

export function Segmented<T extends string>({ items, value, onChange, label }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="ios-seg" role="tablist" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} role="tab" aria-selected={value === it.id} onClick={() => onChange(it.id)}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

export function SearchField({ value, onChange, placeholder = "Rechercher", label, onFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string; onFocus?: () => void }) {
  return (
    <label className="ios-search">
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M15.5 15.5l5 5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label ?? placeholder} onFocus={onFocus} enterKeyHint="search" />
      {value && (
        <button type="button" aria-label="Effacer la recherche" onClick={() => onChange("")} className="clr">×</button>
      )}
    </label>
  );
}

// ————————————————————————————————— Icônes carrées de Réglages

const G: Record<string, string> = {
  plane: "M21 15.5v-2l-7.5-4.7V4a1.5 1.5 0 00-3 0v4.8L3 13.5v2l7.5-2.3V18l-2 1.5V21l3.5-1 3.5 1v-1.5l-2-1.5v-4.8z",
  wifi: "M12 18.5l-2.2-2.3a3.2 3.2 0 014.4 0zM6.6 13a7.7 7.7 0 0110.8 0l-1.6 1.6a5.4 5.4 0 00-7.6 0zM3.4 9.8a12.2 12.2 0 0117.2 0l-1.6 1.6a9.9 9.9 0 00-14 0z",
  bt: "M11 3l6 5-4.5 4 4.5 4-6 5v-7.5L7.5 16 6.4 14.9 9.6 12 6.4 9.1 7.5 8 11 11.5zM13 7.2v3.1l1.8-1.6zm0 6.5v3.1l1.8-1.5z",
  antenna: "M11 10h2v10h-2zM12 4a6 6 0 016 6h-2a4 4 0 00-8 0H6a6 6 0 016-6zm0 3a3 3 0 013 3h-2a1 1 0 00-2 0H9a3 3 0 013-3z",
  link: "M8.5 14.5l6-6 1.4 1.4-6 6zM6 18a3 3 0 010-4.2l2.1-2.1 1.4 1.4-2.1 2.1a1 1 0 001.4 1.4l2.1-2.1 1.4 1.4-2.1 2.1A3 3 0 016 18zm12-12a3 3 0 010 4.2l-2.1 2.1-1.4-1.4 2.1-2.1a1 1 0 00-1.4-1.4l-2.1 2.1-1.4-1.4 2.1-2.1A3 3 0 0118 6z",
  battery: "M4 8h14a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zm1 2v4h6v-4zM20 10.5h1.2v3H20z",
  gear: "M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zm8 4.6v-2.2l-2.3-.5-.6-1.4 1.3-2-1.6-1.6-2 1.3-1.4-.6L13 3.8h-2.2l-.5 2.3-1.4.6-2-1.3-1.6 1.6 1.3 2-.6 1.4-2.3.5v2.2l2.3.5.6 1.4-1.3 2 1.6 1.6 2-1.3 1.4.6.5 2.3H13l.5-2.3 1.4-.6 2 1.3 1.6-1.6-1.3-2 .6-1.4z",
  access: "M12 3.5a2 2 0 110 4 2 2 0 010-4zM5 8.5l7 1.5 7-1.5.4 1.8-4.9 1.2V14l2 6h-2l-2.5-5-2.5 5h-2l2-6v-2.5L4.6 10.3z",
  sun: "M12 8a4 4 0 110 8 4 4 0 010-8zM11 2.5h2v3h-2zm0 16h2v3h-2zM2.5 11h3v2h-3zm16 0h3v2h-3zM5.1 6.5l1.4-1.4 2.1 2.1-1.4 1.4zm10.3 10.3l1.4-1.4 2.1 2.1-1.4 1.4zM5.1 17.5l2.1-2.1 1.4 1.4-2.1 2.1zM15.4 7.2l2.1-2.1 1.4 1.4-2.1 2.1z",
  flower: "M12 4a3 3 0 013 3 3 3 0 11-3 5 3 3 0 11-3-5 3 3 0 013-3zm0 6.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM11 15h2v6h-2z",
  bell: "M12 3.5a5.5 5.5 0 00-5.5 5.5v3.2c0 .8-.3 1.5-.8 2.1L4.5 16h15l-1.2-1.7c-.5-.6-.8-1.3-.8-2.1V9A5.5 5.5 0 0012 3.5zM9.8 18a2.3 2.3 0 004.4 0z",
  sound: "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15 8.5a5 5 0 010 7l-1.2-1.2a3.3 3.3 0 000-4.6zm2.6-2.6a8.6 8.6 0 010 12.2l-1.2-1.2a6.9 6.9 0 000-9.8z",
  moon: "M14.5 3.5a8.5 8.5 0 105.9 14.6A7 7 0 0114.5 3.5z",
  hourglass: "M6 3h12v2h-1v2.5c0 2-1.6 3.4-3.2 4.5 1.6 1.1 3.2 2.5 3.2 4.5V19h1v2H6v-2h1v-2.5c0-2 1.6-3.4 3.2-4.5C8.6 10.9 7 9.5 7 7.5V5H6zm3 2v2.5c0 1 1 2 3 3.2 2-1.2 3-2.2 3-3.2V5z",
  face: "M4 4h4v2H6v2H4zm12 0h4v4h-2V6h-2zM4 16h2v2h2v2H4zm14 0h2v4h-4v-2h2zM9 9.5h1.5v2H9zm4.5 0H15v2h-1.5zM11.2 10h1.3v3.5h-1.5v-1h.2zM9 15.2l1-1.1c1.1 1 2.9 1 4 0l1 1.1c-1.7 1.6-4.3 1.6-6 0z",
  sos: "M3 9h18v6H3z",
  hand: "M9 4.5a1.3 1.3 0 012.6 0v6h.8V3.8a1.3 1.3 0 012.6 0v6.7h.8V5.6a1.3 1.3 0 012.6 0v8.9c0 3.6-2.6 6.5-6.2 6.5-2.2 0-3.9-1-5.1-2.8l-3-4.5a1.3 1.3 0 012.1-1.5L9 14z",
  person: "M12 4a4 4 0 110 8 4 4 0 010-8zm-7 16c.6-3.6 3.5-6 7-6s6.4 2.4 7 6z",
  grid: "M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z",
  info: "M11 10h2v8h-2zm0-4h2v2h-2z",
  update: "M12 4a8 8 0 017.7 6h-2.1A6 6 0 0012 6V3l-4 3.5L12 10V8a4 4 0 010 8 4 4 0 01-3.9-3H6a6 6 0 1012-1z",
  storage: "M4 6h16v4H4zm0 6h16v6H4zm2 2v2h4v-2z",
  clock: "M12 3.5a8.5 8.5 0 110 17 8.5 8.5 0 010-17zm-1 3.5v6l4.5 2.7 1-1.7-3.5-2V7z",
  key: "M8 10a4 4 0 117.6 1.8L21 17v3h-3v-2h-2v-2h-1.8l-1-1A4 4 0 018 10zm3-1a1 1 0 100 2 1 1 0 000-2z",
  reset: "M12 5V2L8 6l4 4V7a5 5 0 11-5 5H5a7 7 0 107-7z",
};

export function SetIcon({ bg, g, char }: { bg: string; g?: keyof typeof G | string; char?: string }) {
  return (
    <span className="set-ic" style={{ background: bg }} aria-hidden>
      {g && G[g] ? (
        <svg viewBox="0 0 24 24" width="19" height="19"><path d={G[g]} fill="#fff" /></svg>
      ) : (
        <b>{char}</b>
      )}
    </span>
  );
}

// ————————————————————————————————— Fonds d’écran
//
// SYS-38 : sur un vrai téléphone, le fond d’écran est une photo à soi. Les photos attendues
// (non secrètes, donc statiques, produites par l’agent Médias et affichées aussi par lock.tsx
// et home.tsx) : public/system/lock-biscotte.webp (Biscotte, portrait),
// public/system/lock-biscotte-depth.webp (le même cadrage, le chat détouré sur fond
// transparent, pour l’effet de profondeur : l’heure passe derrière ses oreilles) et
// public/system/home-biscotte.webp (facultatif ; sinon la photo de l’écran verrouillé).
// Tant qu’elles manquent, le dessin « Deûle de nuit » ci-dessous sert de repli : les couches
// CSS superposent la photo au dessin, sans JavaScript ni écran vide.

const WP = { lock: "/system/lock-biscotte.webp", depth: "/system/lock-biscotte-depth.webp", home: "/system/home-biscotte.webp" } as const;

/**
 * Fond d’écran. `variant` : écran verrouillé ou accueil ; `tone` : « morning » éclaircit le
 * fond (saut dans le temps de l’audience, épilogue).
 */
export function Wallpaper({ variant = "home", dim = 0, tone = "night" }: { variant?: "home" | "lock"; dim?: number; tone?: "night" | "morning" }) {
  const photo = variant === "lock" ? `url(${WP.lock})` : `url(${WP.home}), url(${WP.lock})`;
  return (
    <div className={`wallpaper ${variant} ${tone}`} aria-hidden>
      <WallpaperArt variant={variant} />
      <div className="wp-photo" style={{ backgroundImage: photo }} />
      {dim > 0 && <div className="wp-dim" style={{ opacity: dim }} />}
    </div>
  );
}

/**
 * Couche de profondeur de l’écran verrouillé (iOS 16+) : le sujet détouré de la photo, posé
 * par-dessus la grande horloge. À placer juste après l’horloge, dans le même conteneur que
 * `<Wallpaper variant="lock" />`. Transparente tant que la photo détourée n’existe pas.
 */
export function WallpaperDepth({ tone = "night" }: { tone?: "night" | "morning" }) {
  return <div className={`wp-depth ${tone}`} style={{ backgroundImage: `url(${WP.depth})` }} aria-hidden />;
}

/** « Deûle de nuit » : fleuve, collines et pluie fine, dans les violets (repli dessiné). */
function WallpaperArt({ variant }: { variant: "home" | "lock" }) {
  return (
    <>
      <svg viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`wp-sky-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={variant === "lock" ? "#151a3d" : "#1b1440"} />
            <stop offset=".45" stopColor={variant === "lock" ? "#3a2a6e" : "#40236a"} />
            <stop offset=".72" stopColor="#c0507e" />
            <stop offset="1" stopColor="#f19a6b" />
          </linearGradient>
          <radialGradient id={`wp-glow-${variant}`} cx=".72" cy=".58" r=".5">
            <stop offset="0" stopColor="#ffd6a0" stopOpacity=".55" />
            <stop offset="1" stopColor="#ffd6a0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`wp-water-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6a77b" stopOpacity=".9" />
            <stop offset="1" stopColor="#2a1c52" />
          </linearGradient>
        </defs>
        <rect width="400" height="860" fill={`url(#wp-sky-${variant})`} />
        <rect width="400" height="860" fill={`url(#wp-glow-${variant})`} />
        <circle cx="288" cy="470" r="46" fill="#ffe3b8" opacity=".85" />
        <path d="M0 520 C 70 470, 130 500, 190 480 S 320 430, 400 470 V 860 H 0 Z" fill="#5b2f6e" />
        <path d="M0 585 C 90 540, 160 590, 240 560 S 350 540, 400 560 V 860 H 0 Z" fill="#3b1f57" />
        <path d="M0 640 C 120 610, 230 660, 400 625 V 860 H 0 Z" fill={`url(#wp-water-${variant})`} />
        <g stroke="#ffe3b8" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round">
          <path d="M250 660h70M262 680h44M240 702h90M270 726h30" />
        </g>
        <path d="M0 760 C 120 720, 260 790, 400 740 V 860 H 0 Z" fill="#1a1035" />
        <g fill="#24164a">
          <rect x="30" y="548" width="16" height="40" />
          <rect x="50" y="530" width="22" height="58" />
          <rect x="76" y="556" width="12" height="32" />
          <rect x="330" y="520" width="18" height="70" />
          <rect x="352" y="540" width="26" height="50" />
        </g>
        <g fill="#ffd98a" opacity=".7">
          <rect x="55" y="540" width="3" height="4" /><rect x="63" y="552" width="3" height="4" /><rect x="335" y="532" width="3" height="4" /><rect x="358" y="552" width="3" height="4" /><rect x="366" y="566" width="3" height="4" />
        </g>
        <g stroke="#fff" strokeOpacity=".16" strokeWidth="1.2" strokeLinecap="round">
          {Array.from({ length: 46 }).map((_, i) => {
            const x = (i * 83) % 400;
            const y = (i * 137) % 760;
            return <path key={i} d={`M${x} ${y} l-6 18`} />;
          })}
        </g>
      </svg>
    </>
  );
}
