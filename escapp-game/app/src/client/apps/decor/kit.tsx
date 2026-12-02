"use client";

// Briques communes des applis de décor : écran sombre (le jPhone de Max est en mode sombre),
// barre d’onglets façon iOS, pictogrammes, pastille d’initiales. Styles : decor.css (préfixe dc-).
// Chaque appli garde son propre fichier et sa propre feuille (préfixe à elle).
import type { CSSProperties, ReactNode } from "react";
import { StatusBar } from "../../ui/common";
import { typo } from "../../ui/typo";

/** Typographie française des textes de la fiction (espaces insécables). */
export const t = typo;

/** Pictogrammes des barres d’onglets et des boutons (grille 24 × 24, un seul tracé plein). */
export const GLYPH = {
  home: "M12 3.2l9 7.6-1.3 1.5L18 10.9V20a1 1 0 01-1 1h-3.8v-6h-2.4v6H7a1 1 0 01-1-1v-9.1l-1.7 1.4L3 10.8z",
  search: "M10.5 3.5a7 7 0 015.6 11.2l4.6 4.6-1.4 1.4-4.6-4.6A7 7 0 1110.5 3.5zm0 2a5 5 0 100 10 5 5 0 000-10z",
  library: "M4 4h2v16H4zm4 0h2v16H8zm4.2.6l1.9-.6 5 15.3-1.9.6z",
  bell: "M12 3a6 6 0 00-6 6v3.6L4.3 15.5V17h15.4v-1.5L18 12.6V9a6 6 0 00-6-6zm-2.3 15.5a2.4 2.4 0 004.6 0z",
  briefcase: "M9 4h6a1.5 1.5 0 011.5 1.5V7H20a1.5 1.5 0 011.5 1.5V18A1.5 1.5 0 0120 19.5H4A1.5 1.5 0 012.5 18V8.5A1.5 1.5 0 014 7h3.5V5.5A1.5 1.5 0 019 4zm.5 2v1h5V6z",
  people: "M8.5 5a3.2 3.2 0 110 6.4 3.2 3.2 0 010-6.4zm7.5 1a2.7 2.7 0 110 5.4A2.7 2.7 0 0116 6zM2.5 19c.4-3.4 2.8-5.6 6-5.6s5.6 2.2 6 5.6zm13.2 0a7.6 7.6 0 00-1.8-4.6 5 5 0 011.9-.4c2.7 0 4.7 1.9 5.1 5z",
  plus: "M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z",
  plusSquare: "M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm6 4v4H7v2h4v4h2v-4h4v-2h-4V7z",
  user: "M12 3.5a4.2 4.2 0 110 8.4 4.2 4.2 0 010-8.4zM4 20.5c.6-4.1 3.8-6.6 8-6.6s7.4 2.5 8 6.6z",
  ticket: "M3 6.5A1.5 1.5 0 014.5 5h15A1.5 1.5 0 0121 6.5V9a2.5 2.5 0 000 5v2.5a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 16.5V14a2.5 2.5 0 000-5zm11 .5v2h1.6V7zm0 4v2h1.6v-2zm0 4v2h1.6v-2z",
  info: "M12 2.8a9.2 9.2 0 110 18.4 9.2 9.2 0 010-18.4zM11 10v7h2v-7zm0-4v2h2V6z",
  card: "M4 5h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2zm-.2 3.5v2h16.4v-2zM6 14v1.6h5V14z",
  chat: "M12 3.5c-5 0-9 3.3-9 7.4 0 2.3 1.3 4.4 3.3 5.8L5.7 21l4.4-2.3c.6.1 1.3.2 1.9.2 5 0 9-3.3 9-7.4s-4-8-9-8z",
  heart: "M12 20.5S3 15 3 8.9A4.6 4.6 0 0112 7a4.6 4.6 0 019 1.9c0 6.1-9 11.6-9 11.6z",
  map: "M9 4l6 2.2 5.4-2v14.6L15 21l-6-2.2-5.4 2V6.2zm.8 2.4v10.8l4.4 1.6V8z",
  trophy: "M7 3h10v2h3.5v2.5A4.5 4.5 0 0116.6 12a5 5 0 01-3.6 2.9V18h3v2.5H8V18h3v-3.1A5 5 0 017.4 12 4.5 4.5 0 013.5 7.5V5H7zm-1.5 4v.5A2.5 2.5 0 007 9.9V7zm13 0H17v2.9a2.5 2.5 0 001.5-2.4z",
  book: "M4 4.5C6.6 3.6 9.6 3.8 12 5.6c2.4-1.8 5.4-2 8-1.1V19c-2.6-.9-5.6-.7-8 1.1-2.4-1.8-5.4-2-8-1.1z",
  arrows: "M7 4l4 4H8v6H6V8H3zm10 16l-4-4h3v-6h2v6h3z",
  calendar: "M7 2.5h2V4h6V2.5h2V4h2.5A1.5 1.5 0 0121 5.5v14a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 19.5v-14A1.5 1.5 0 014.5 4H7zM5 9v10h14V9z",
  doc: "M6 2.5h8l5 5v14H6zm7.5 1.5v4.5H18zM8.5 12v1.6h7V12zm0 3.4V17h7v-1.6z",
  gift: "M4 8h16v4H4zm1 5h6v8H5zm8 0h6v8h-6zM12 7.6C10.4 4 6.6 3.4 6.6 5.7 6.6 7.5 10 8 12 8c2 0 5.4-.5 5.4-2.3 0-2.3-3.8-1.7-5.4 1.9z",
  list: "M4 5h2v2H4zm4 0h12v2H8zm-4 6h2v2H4zm4 0h12v2H8zm-4 6h2v2H4zm4 0h12v2H8z",
  compass: "M12 2.8a9.2 9.2 0 110 18.4 9.2 9.2 0 010-18.4zm4 5.2l-6 2.4-2 5.6 6-2.4z",
  play: "M8 5l11 7-11 7z",
  pause: "M7 5h3.5v14H7zm6.5 0H17v14h-3.5z",
  more: "M5 10.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm7 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm7 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3z",
  chevron: "M9 5l7 7-7 7-1.4-1.4 5.6-5.6-5.6-5.6z",
  back: "M15 5l-7 7 7 7 1.4-1.4L10.8 12l5.6-5.6z",
  receipt: "M5 2.5l2 1.5 2-1.5 2 1.5 2-1.5 2 1.5 2-1.5 2 1.5V21.5l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5zM8 8v1.6h8V8zm0 3.5v1.6h8v-1.6zm0 3.5v1.6h5V15z",
  bolt: "M13.5 2L5 13.5h5.5L9.5 22 19 10h-5.5z",
  record: "M12 4a8 8 0 110 16 8 8 0 010-16zm0 4a4 4 0 100 8 4 4 0 000-8z",
  settings: "M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zm8 4.6v-2.2l-2.3-.5-.6-1.4 1.3-2-1.6-1.6-2 1.3-1.4-.6L13 3.8h-2.2l-.5 2.3-1.4.6-2-1.3-1.6 1.6 1.3 2-.6 1.4-2.3.5v2.2l2.3.5.6 1.4-1.3 2 1.6 1.6 2-1.3 1.4.6.5 2.3H13l.5-2.3 1.4-.6 2 1.3 1.6-1.6-1.3-2 .6-1.4z",
  euro: "M14.8 5.5c1.3 0 2.4.3 3.4.9l-.8 1.8a5 5 0 00-2.6-.7 4.1 4.1 0 00-3.9 2.5H16v1.6h-5.5a5 5 0 000 .8h5.5V14h-5.1a4.1 4.1 0 003.9 2.5c1 0 1.9-.2 2.6-.7l.8 1.8c-1 .6-2.1.9-3.4.9a6.2 6.2 0 01-6.1-4.5H5V12.4h1.4v-.8H5V10h1.7a6.2 6.2 0 016.1-4.5z",
} as const;
export type GlyphName = keyof typeof GLYPH;

export function Glyph({ name, size = 22, color = "currentColor", style }: { name: GlyphName; size?: number; color?: string; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={style}>
      <path d={GLYPH[name]} fill={color} />
    </svg>
  );
}

/** Écran d’une appli de décor : barre d’état, contenu qui défile, barre d’onglets et bas d’écran facultatifs. */
export function DcScreen({ className = "", children, tabs, dock, bg, light }: { className?: string; children: ReactNode; tabs?: ReactNode; dock?: ReactNode; bg?: string; light?: boolean }) {
  return (
    <div className={`screen dc ${className}`} style={bg ? { background: bg } : undefined}>
      <StatusBar light={light} />
      <div className="dc-scroll" data-scroll>
        {children}
        <div className={tabs ? "dc-pad tabs" : "dc-pad"} aria-hidden />
      </div>
      {dock}
      {tabs}
    </div>
  );
}

export interface TabDef<T extends string> {
  id: T;
  label: string;
  icon: GlyphName;
  badge?: number;
}

/** Barre d’onglets d’une appli tierce (verre sombre, couleur d’accent de la marque). */
export function DcTabs<T extends string>({ tabs, value, onChange, accent }: { tabs: TabDef<T>[]; value: T; onChange: (v: T) => void; accent: string }) {
  return (
    <nav className="dc-tabs" role="tablist" style={{ ["--acc" as string]: accent }}>
      {tabs.map((tb) => (
        <button key={tb.id} role="tab" aria-selected={value === tb.id} onClick={() => onChange(tb.id)}>
          <span className="dc-ti">
            <Glyph name={tb.icon} size={25} />
            {tb.badge ? <b className="dc-tb">{tb.badge}</b> : null}
          </span>
          <span>{tb.label}</span>
        </button>
      ))}
    </nav>
  );
}

/** Pastille d’initiales (photo de profil absente, comme pour la plupart des contacts). */
export function Initials({ text, color, size = 40 }: { text: string; color: string; size?: number }) {
  return (
    <span className="dc-av" style={{ width: size, height: size, fontSize: size * 0.4, background: color }} aria-hidden>
      {text}
    </span>
  );
}

/** Montant en euros à la française : « −6,40 € », « +312,40 € », « 1 846,30 € ». */
export function euros(n: number, sign = false): string {
  const abs = Math.abs(n).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
  const s = sign ? (n < 0 ? "−" : "+") : n < 0 ? "−" : "";
  return `${s}${abs}\u00a0€`;
}
