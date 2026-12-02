// Pictogrammes d’interface façon « SF Symbols » (pleins, angles doux), pour remplacer les
// emojis qui servaient d’icônes : actions d’OùT’es, Santé, lieux de Mapz, Dictaphone,
// Fichiers, Navigateur… Les emojis écrits par les personnages (messages, posts, noms
// d’appareils) restent du texte. Tous les tracés sont dessinés ici, sur une grille 24 × 24,
// en `currentColor`.
import type { CSSProperties } from "react";

export type SymName =
  | "fork-knife" | "wineglass" | "cross" | "pill" | "building" | "house" | "briefcase" | "person" | "heart" | "heart-o"
  | "pin" | "flag" | "wind" | "castle" | "sparkles" | "tooth" | "paw" | "bread" | "cart" | "wrench" | "shield" | "moon"
  | "key" | "candle" | "car" | "tram" | "walk" | "run" | "kayak" | "phone" | "compass" | "bell" | "speaker" | "flame"
  | "bed" | "mic" | "trash" | "cloud" | "play" | "pause" | "back15" | "fwd15" | "restore" | "headphones" | "watch"
  | "iphone" | "ipad" | "backpack" | "glasses" | "folder" | "globe" | "pushpin" | "star" | "block" | "lock" | "bolt" | "steps";

const F = { fill: "currentColor" } as const;
const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function paths(n: SymName) {
  switch (n) {
    case "fork-knife": return <><path {...F} d="M6 2.5a.9.9 0 011.8 0V7h.9V2.5a.9.9 0 011.8 0V8a3 3 0 01-2 2.8V20.5a1.2 1.2 0 01-2.4 0V10.8A3 3 0 014.2 8V2.5a.9.9 0 011.8 0V7H6z" /><path {...F} d="M15.5 2.6c2.4.6 3.8 3.3 3.8 6.9 0 1.6-.6 2.7-1.6 3.2v7.8a1.2 1.2 0 01-2.4 0V3.3a.7.7 0 01.2-.7z" /></>;
    case "wineglass": return <><path {...F} d="M6.5 3h11l.3 4.5A5.8 5.8 0 0113.2 13v5.5h3a1 1 0 010 2H7.8a1 1 0 010-2h3V13a5.8 5.8 0 01-4.6-5.5z" /></>;
    case "cross": return <path {...F} d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z" />;
    case "pill": return <><g transform="rotate(-45 12 12)"><rect {...S} x="3.5" y="8.5" width="17" height="7" rx="3.5" /><path {...F} d="M12 8.5h5a3.5 3.5 0 010 7h-5z" /></g></>;
    case "building": return <><path {...F} d="M5 21V4.5A1.5 1.5 0 016.5 3h7A1.5 1.5 0 0115 4.5V9h2.5A1.5 1.5 0 0119 10.5V21h1a.8.8 0 010 1.6H4A.8.8 0 014 21z" /><path fill="#000" opacity=".35" d="M7.5 6h2v2h-2zm3.5 0h2v2h-2zm-3.5 4h2v2h-2zm3.5 0h2v2h-2zm-3.5 4h2v2h-2zm3.5 0h2v2h-2zm5 0h1.5v2H16z" /></>;
    case "house": return <path {...F} d="M12 3.2l9 7.4a.9.9 0 01-1.1 1.4l-.9-.7V20a1.5 1.5 0 01-1.5 1.5H15v-6h-6v6H6.5A1.5 1.5 0 015 20v-8.7l-.9.7A.9.9 0 013 10.6z" />;
    case "briefcase": return <><path {...F} d="M9 4.5A1.5 1.5 0 0110.5 3h3A1.5 1.5 0 0115 4.5V6h4.5A1.5 1.5 0 0121 7.5v4.2l-7 1.6v-.8h-4v.8l-7-1.6V7.5A1.5 1.5 0 014.5 6H9zm1.6 0V6h2.8V4.5z" /><path {...F} d="M3 13.4l7 1.5v.6h4v-.6l7-1.5v5.1a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 18.5z" /></>;
    case "person": return <><circle {...F} cx="12" cy="7.5" r="4" /><path {...F} d="M4 20.5c.6-4.4 3.8-7 8-7s7.4 2.6 8 7a1 1 0 01-1 1H5a1 1 0 01-1-1z" /></>;
    case "heart": return <path {...F} d="M12 20.5s-8.5-5.2-8.5-11.2A4.8 4.8 0 0112 6.3a4.8 4.8 0 018.5 3c0 6-8.5 11.2-8.5 11.2z" />;
    case "heart-o": return <path {...S} d="M12 20s-8-5-8-10.7A4.5 4.5 0 0112 6.6a4.5 4.5 0 018 2.7C20 15 12 20 12 20z" />;
    case "pin": return <><path {...F} d="M12 22s-7-6.6-7-12a7 7 0 0114 0c0 5.4-7 12-7 12z" /><circle cx="12" cy="10" r="2.6" fill="#000" opacity=".35" /></>;
    case "flag": return <><path {...S} d="M6 21.5V3" /><path {...F} d="M7 3.5h11.5l-2.8 4.3 2.8 4.3H7z" /></>;
    case "wind": return <path {...S} d="M3 9h10.5a2.8 2.8 0 10-2.8-2.8M3 13h15a2.8 2.8 0 11-2.8 2.8M3 17h7" />;
    case "castle": return <path {...F} d="M3.5 4h2.5v2.5h2V4h2.5v4H14V4h2.5v2.5h2V4H21v6.5l-1.5 1.2V21h-5v-4a2.5 2.5 0 00-5 0v4h-5v-9.3L3 10.5z" />;
    case "sparkles": return <><path {...F} d="M10 3l1.6 4.9L16.5 9.5l-4.9 1.6L10 16l-1.6-4.9L3.5 9.5l4.9-1.6z" /><path {...F} d="M18 13l.9 2.6 2.6.9-2.6.9L18 20l-.9-2.6-2.6-.9 2.6-.9z" /></>;
    case "tooth": return <path {...F} d="M7.5 3c1.8 0 2.8.8 4.5.8S14.7 3 16.5 3C19 3 20.5 5 20.5 8c0 2.5-1 3.8-1.6 6.2-.6 2.6-.9 6.8-2.9 6.8-1.8 0-1.6-5.5-4-5.5s-2.2 5.5-4 5.5c-2 0-2.3-4.2-2.9-6.8C4.5 11.8 3.5 10.5 3.5 8c0-3 1.5-5 4-5z" />;
    case "paw": return <><ellipse {...F} cx="12" cy="16" rx="4.6" ry="4" /><ellipse {...F} cx="6" cy="10.5" rx="2" ry="2.5" /><ellipse {...F} cx="18" cy="10.5" rx="2" ry="2.5" /><ellipse {...F} cx="9.3" cy="6" rx="2" ry="2.6" /><ellipse {...F} cx="14.7" cy="6" rx="2" ry="2.6" /></>;
    case "bread": return <path {...F} d="M7 5h10a4 4 0 012 7.5V19a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 015 19v-6.5A4 4 0 017 5z" />;
    case "cart": return <><path {...S} d="M2.5 3.5h2.6l2.4 11h10.3l2.2-7.5H6.2" /><circle {...F} cx="9" cy="19" r="1.8" /><circle {...F} cx="17" cy="19" r="1.8" /></>;
    case "wrench": return <path {...F} d="M20.6 6.3l-3.3 3.3-2.5-.4-.4-2.5 3.3-3.3a5.5 5.5 0 00-7 6.9L3.4 17.6a2.1 2.1 0 003 3l7.3-7.3a5.5 5.5 0 006.9-7z" />;
    case "shield": return <path {...F} d="M12 2.5l8 3v6.2c0 4.9-3.4 8.6-8 9.8-4.6-1.2-8-4.9-8-9.8V5.5z" />;
    case "moon": return <path {...F} d="M14.5 3a8.5 8.5 0 105.9 14.6A7 7 0 0114.5 3z" />;
    case "key": return <><circle {...S} cx="7.5" cy="14.5" r="4" /><path {...S} d="M10.5 11.5l9-9M16 6l2.5 2.5M13.5 8.5l2 2" /></>;
    case "candle": return <><path {...F} d="M12 2.5c1.6 2 2.2 3.3 2.2 4.4a2.2 2.2 0 01-4.4 0c0-1.1.6-2.4 2.2-4.4z" /><rect {...F} x="9" y="10.5" width="6" height="11" rx="1.2" /></>;
    case "car": return <><path {...F} d="M6.2 6.5A2 2 0 018.1 5h7.8a2 2 0 011.9 1.5l1.3 4.5h.4a1.5 1.5 0 011.5 1.5V17a1 1 0 01-1 1h-1v1.5a1 1 0 01-2 0V18H7v1.5a1 1 0 01-2 0V18H4a1 1 0 01-1-1v-4.5A1.5 1.5 0 014.5 11h.4zM7 11h10l-1-3.6H8z" /><circle cx="7" cy="14.5" r="1.4" fill="#000" opacity=".35" /><circle cx="17" cy="14.5" r="1.4" fill="#000" opacity=".35" /></>;
    case "tram": return <><path {...F} d="M7.5 5h9A2.5 2.5 0 0119 7.5v8a2.5 2.5 0 01-2.5 2.5h-9A2.5 2.5 0 015 15.5v-8A2.5 2.5 0 017.5 5zM7 8v4h10V8z" /><path {...S} d="M8 18l-2 3.5M16 18l2 3.5M9 2.5h6" /></>;
    case "walk": return <><circle {...F} cx="13" cy="4" r="2" /><path {...S} strokeWidth="2.3" d="M12.5 7.5L10 13l3 3 1 5M10.5 9l-3 2 .5 3M12.5 8l2.5 3.5 3 1M10 13l-2 7" /></>;
    case "run": return <><circle {...F} cx="15" cy="4" r="2" /><path {...S} strokeWidth="2.3" d="M7 9.5l4-2 4 1.5 1.5 3.5 3 1M11 7.5l-1.5 6 4 3-1 4.5M9.5 13.5L7 17H3.5" /></>;
    case "kayak": return <><circle {...F} cx="12" cy="6" r="2" /><path {...S} d="M3 16c3 2 15 2 18 0M4 5l16 13M9.5 10.5L12 9l2.5 2" /></>;
    case "phone": return <path {...F} d="M6.2 3.2c.6-.3 1.4-.1 1.8.5l2 3.3c.3.6.2 1.3-.2 1.8L8.5 10a12 12 0 005.5 5.5l1.2-1.3c.5-.5 1.2-.5 1.8-.2l3.3 2c.6.4.8 1.2.5 1.8-.8 1.6-2.4 2.8-4.3 2.5C10 19.3 4.7 14 3.7 7.5c-.3-1.9.9-3.5 2.5-4.3z" />;
    case "compass": return <><circle {...S} cx="12" cy="12" r="9" /><path {...F} d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3z" /></>;
    case "bell": return <><path {...F} d="M12 3a6 6 0 00-6 6v3.4c0 .8-.3 1.6-.8 2.2L4 16.2V17h16v-.8l-1.2-1.6c-.5-.6-.8-1.4-.8-2.2V9a6 6 0 00-6-6z" /><path {...F} d="M9.5 18.5h5a2.5 2.5 0 01-5 0z" /></>;
    case "speaker": return <><path {...F} d="M3.5 9h3.8L12 5v14l-4.7-4H3.5z" /><path {...S} d="M15.5 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" /></>;
    case "flame": return <path {...F} d="M12.5 2c.6 3-1.3 4.6-2.7 6.3C8.4 10 7 11.8 7 14.5a5 5 0 0010 0c0-1.7-.7-3-1.5-4 .1 1.3-.4 2.3-1.3 2.7.5-3.9-1.3-8.1-1.7-11.2z" />;
    case "steps": return <><path {...F} d="M7 3c1.9 0 3 2 3 4.6 0 1.8-.5 3.3-.8 4.4H5.4C5 10.8 4 9.3 4 7.2 4 4.8 5.2 3 7 3zM5.5 13.6h3.7v1.6a1.9 1.9 0 01-3.7 0z" /><path {...F} d="M17 7c1.8 0 3 1.8 3 4.2 0 2.1-1 3.6-1.4 4.8h-3.8c-.3-1.1-.8-2.6-.8-4.4C14 9 15.1 7 17 7zM14.8 17.6h3.7v1.6a1.9 1.9 0 01-3.7 0z" /></>;
    case "bed": return <><path {...F} d="M2.5 6.5a1 1 0 012 0v6h17a1 1 0 011 1V19a1 1 0 01-2 0v-1.5H4.5V19a1 1 0 01-2 0z" /><circle {...F} cx="8" cy="9.5" r="2" /><path {...F} d="M11 8.5h7a3 3 0 013 3H11z" /></>;
    case "mic": return <><rect {...F} x="8.5" y="2.5" width="7" height="12" rx="3.5" /><path {...S} d="M5 11a7 7 0 0014 0M12 18v3.5" /></>;
    case "trash": return <><path {...F} d="M9 2.5h6l.6 1.5H20a1 1 0 010 2H4a1 1 0 010-2h4.4z" /><path {...F} d="M5.5 7.5h13l-1 12.2a2 2 0 01-2 1.8h-7a2 2 0 01-2-1.8z" /></>;
    case "cloud": return <path {...F} d="M7 19a4.5 4.5 0 01-.8-8.9 6 6 0 0111.6-1A4.9 4.9 0 0117.5 19z" />;
    case "play": return <path {...F} d="M7 4.5v15a1 1 0 001.5.9l12-7.5a1 1 0 000-1.8l-12-7.5A1 1 0 007 4.5z" />;
    case "pause": return <><rect {...F} x="6" y="4.5" width="4" height="15" rx="1.2" /><rect {...F} x="14" y="4.5" width="4" height="15" rx="1.2" /></>;
    case "back15": return <><path {...S} d="M4.5 12a7.5 7.5 0 107.5-7.5H8.5" /><path {...F} d="M9 1.5v6L5 4.5z" /><text x="12" y="15.6" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="currentColor" fontFamily="-apple-system, system-ui, sans-serif">15</text></>;
    case "fwd15": return <><path {...S} d="M19.5 12A7.5 7.5 0 1112 4.5h3.5" /><path {...F} d="M15 1.5v6l4-3z" /><text x="12" y="15.6" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="currentColor" fontFamily="-apple-system, system-ui, sans-serif">15</text></>;
    case "restore": return <path {...S} d="M9 5L4.5 9.5 9 14M4.5 9.5H15a5 5 0 010 10h-3" />;
    case "headphones": return <><path {...S} d="M4 15v-3a8 8 0 0116 0v3" /><rect {...F} x="3" y="13" width="5" height="8" rx="2" /><rect {...F} x="16" y="13" width="5" height="8" rx="2" /></>;
    case "watch": return <><path {...F} d="M8.5 2h7l.6 3H7.9zM7.9 19h8.2l-.6 3h-7z" /><rect {...F} x="5.5" y="5" width="13" height="14" rx="3.5" /><path stroke="#000" strokeOpacity=".4" strokeWidth="1.6" strokeLinecap="round" fill="none" d="M12 9v3.5l2 1.5" /></>;
    case "iphone": return <><rect {...F} x="6" y="2" width="12" height="20" rx="3" /><rect x="10" y="3.3" width="4" height="1.3" rx=".65" fill="#000" opacity=".4" /></>;
    case "ipad": return <><rect {...F} x="3.5" y="2.5" width="17" height="19" rx="2.5" /><rect x="5" y="4" width="14" height="16" rx="1" fill="#000" opacity=".3" /></>;
    case "backpack": return <><path {...S} d="M9 5V4a3 3 0 016 0v1" /><path {...F} d="M7.5 5h9A3.5 3.5 0 0120 8.5V19a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 19V8.5A3.5 3.5 0 017.5 5z" /><rect x="8" y="13" width="8" height="5" rx="1.2" fill="#000" opacity=".3" /></>;
    case "glasses": return <><circle {...S} cx="6.5" cy="14" r="3.8" /><circle {...S} cx="17.5" cy="14" r="3.8" /><path {...S} d="M10.3 13.5a2 2 0 013.4 0M2.7 13l1.3-5M21.3 13L20 8" /></>;
    case "folder": return <path {...F} d="M2.5 6A1.5 1.5 0 014 4.5h5.2l2 2.2H20A1.5 1.5 0 0121.5 8.2v10.3A1.5 1.5 0 0120 20H4a1.5 1.5 0 01-1.5-1.5z" />;
    case "globe": return <><circle {...S} cx="12" cy="12" r="9" /><path {...S} d="M3 12h18M12 3c2.5 2.6 3.6 5.6 3.6 9s-1.1 6.4-3.6 9c-2.5-2.6-3.6-5.6-3.6-9S9.5 5.6 12 3z" /></>;
    case "pushpin": return <><path {...F} d="M8.5 2.5h7l-1 1.8v4.6l3 3.6v1.5h-11v-1.5l3-3.6V4.3z" /><path {...S} d="M12 14v7.5" /></>;
    case "star": return <path {...F} d="M12 2.8l2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3-4.6-4.4 6.3-.8z" />;
    case "block": return <><circle {...S} cx="12" cy="12" r="8.5" /><path {...S} d="M6 6l12 12" /></>;
    case "lock": return <><rect {...F} x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path {...S} strokeWidth="2.2" d="M8 10.5V8a4 4 0 018 0v2.5" /></>;
    case "bolt": return <path {...F} d="M13.5 2L5 13.5h6L10 22l9-12h-6z" />;
  }
}

/** Pictogramme seul (décoratif par défaut). `x`/`y` : position dans un SVG parent. */
export function Sym({ name, size = 20, style, className, x, y, label }: { name: SymName; size?: number; style?: CSSProperties; className?: string; x?: number; y?: number; label?: string }) {
  return (
    <svg width={size} height={size} x={x} y={y} viewBox="0 0 24 24" style={style} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {paths(name)}
    </svg>
  );
}

/**
 * Données venues du serveur (lieux de Mapz, objets d’OùT’es) : leur emoji d’origine devient
 * un pictogramme. Un emoji inconnu donne l’épingle par défaut.
 */
const BY_EMOJI: Record<string, SymName> = {
  "🍔": "fork-knife", "🍝": "fork-knife", "🍽️": "fork-knife", "🍽": "fork-knife", "🥙": "fork-knife", "🍟": "fork-knife", "🍲": "fork-knife", "🍴": "fork-knife",
  "🍸": "wineglass", "🏥": "cross", "💊": "pill", "🏢": "building", "🏠": "house", "💼": "briefcase", "🙏": "person", "🤙": "person",
  "❤️": "heart", "❤": "heart", "📍": "pin", "⛳": "flag", "💨": "wind", "🏰": "castle", "🪩": "sparkles", "🦷": "tooth", "🐾": "paw",
  "🐈": "paw", "🥖": "bread", "🛒": "cart", "🔧": "wrench", "🚓": "shield", "🌙": "moon", "🔑": "key", "🕯️": "candle", "🕯": "candle",
  "📱": "iphone", "🎧": "headphones", "⌚": "watch", "💻": "ipad", "🎒": "backpack",
};
export function symOf(glyph: string | undefined): SymName {
  return (glyph && BY_EMOJI[glyph]) || "pin";
}
