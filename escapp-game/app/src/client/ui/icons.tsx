"use client";

import type { AppId } from "@/shared/types";

// Icônes d’applications parodiques (reprises des maquettes) : l’idée de couleur et de
// silhouette, jamais le logo original.

const Handset = ({ fill = "#fff" }: { fill?: string }) => (
  <path fill={fill} d="M19.5 14.5c-2.2 1-4 3.7-3.5 6.5 1.4 7.6 6.4 15.2 12.9 20.7 6 5 12.7 7.8 17.2 6.3 2.2-.8 4-3 4-5.3 0-1-.6-1.9-1.5-2.4l-6.3-3.4c-1-.5-2.3-.4-3.1.4l-2.2 2c-3.8-1.9-7.2-5-9.4-8.8l2.1-2.1c.8-.8 1-2 .5-3l-3.6-6.3c-.5-.9-1.4-1.4-2.4-1.3z" />
);

export function AppIcon({ id }: { id: AppId | "app" | "systeme" }) {
  switch (id) {
    case "whatsup":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#27b84d" /><path d="M30 12.5c-10 0-18 7.3-18 16.5 0 3.7 1.3 7.2 3.6 10L13.5 47.5l9-3.6c2.2.8 4.5 1.2 7 1.2 10 0 18-7.3 18-16.5S40 12.5 30 12.5z" fill="#fff" /><path d="M22.5 33l7.5-7.5 7.5 7.5" fill="none" stroke="#27b84d" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      );
    case "instagrim":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#c8318a" /><rect x="13" y="13" width="34" height="34" rx="11" fill="none" stroke="#fff" strokeWidth="3.8" /><circle cx="30" cy="30" r="8.5" fill="none" stroke="#fff" strokeWidth="3.8" /><circle cx="27.5" cy="28.5" r="1.3" fill="#fff" /><circle cx="32.5" cy="28.5" r="1.3" fill="#fff" /><path d="M27 33.2h6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /><circle cx="40" cy="20" r="2.4" fill="#fff" /></svg>
      );
    case "galerie":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#f4f4f6" /><g transform="translate(30 30)">{["#ff453a", "#ff9f0a", "#ffd60a", "#30d158", "#0a84ff", "#bf5af2"].map((c, i) => <ellipse key={c} rx="6" ry="11" cy="-10.5" fill={c} opacity=".92" transform={`rotate(${i * 60})`} />)}</g></svg>
      );
    case "mapz":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#e7eee2" /><rect x="6" y="8" width="18" height="13" rx="3" fill="#bcdcae" /><rect x="34" y="38" width="20" height="14" rx="3" fill="#cfe3f3" /><path d="M0 34L60 24M22 0l8 60M44 0l-4 60" stroke="#fff" strokeWidth="4" fill="none" /><path d="M9 46c10-3 14-14 24-16s11-8 13-13" fill="none" stroke="#0a84ff" strokeWidth="4.5" strokeLinecap="round" /><circle cx="46" cy="16" r="6.5" fill="#ff453a" /><circle cx="46" cy="16" r="2.4" fill="#fff" /></svg>
      );
    case "gmaille":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#fff" /><rect x="11" y="16" width="38" height="28" rx="4.5" fill="#fff" stroke="#e5453b" strokeWidth="3.8" /><path d="M12.5 18.5L30 32l17.5-13.5" fill="none" stroke="#e5453b" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round" /></svg>
      );
    case "messages":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#30d158" /><path d="M30 13.5c-10.5 0-19 6.8-19 15.3 0 4.5 2.4 8.5 6.2 11.3L15 47.5l9-4.3c1.9.5 3.9.8 6 .8 10.5 0 19-6.8 19-15.3S40.5 13.5 30 13.5z" fill="#fff" /></svg>
      );
    case "navigateur":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#0a6cff" /><circle cx="30" cy="30" r="17" fill="none" stroke="#fff" strokeWidth="3" /><path d="M39 21l-5.5 12.5L21 39l5.5-12.5z" fill="#fff" /><circle cx="30" cy="30" r="2" fill="#0a6cff" /></svg>
      );
    case "facebouc":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#2d6cdf" /><rect x="14" y="14" width="32" height="32" rx="10" fill="#fff" /><circle cx="24.5" cy="26.5" r="2.5" fill="#2d6cdf" /><circle cx="35.5" cy="26.5" r="2.5" fill="#2d6cdf" /><ellipse cx="30" cy="37" rx="4.8" ry="3.6" fill="#2d6cdf" /><path d="M16 16l-4-6M44 16l4-6" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
      );
    // Les notifications du système (batterie, mises à jour de jOS) portent l’icône de Réglages, comme sur iOS.
    case "reglages":
    case "systeme":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#8e8e93" /><g transform="translate(30 30)" fill="#fff"><circle r="12" />{[0, 45, 90, 135, 180, 225, 270, 315].map((r) => <rect key={r} x="-3" y="-18" width="6" height="8" rx="2" transform={`rotate(${r})`} />)}<circle r="5" fill="#8e8e93" /></g></svg>
      );
    case "meteo":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-meteo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a6fa5" /><stop offset="1" stopColor="#7e9cc4" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-meteo)" /><circle cx="23" cy="22" r="8" fill="#ffd60a" opacity=".55" /><path d="M19 40a7.5 7.5 0 01.6-15 10 10 0 0119 3.6A6 6 0 0137.5 40z" fill="#fff" /><path d="M22 45l-2 5M30 45l-2 5M38 45l-2 5" stroke="#cfe8ff" strokeWidth="2.6" strokeLinecap="round" /></svg>
      );
    case "calendrier":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#fff" /><text x="30" y="17" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#ff3b30" fontFamily="-apple-system, system-ui, sans-serif">SAM.</text><text x="30" y="47" textAnchor="middle" fontSize="29" fontWeight="300" fill="#111" fontFamily="-apple-system, system-ui, sans-serif">28</text></svg>
      );
    case "telephone":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#30d158" /><Handset /></svg>
      );
    case "notes":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#fff" /><rect width="60" height="16" fill="#ffd60a" /><path d="M10 26h40M10 34h40M10 42h28" stroke="#c7c7cc" strokeWidth="2" /></svg>
      );
    case "sante":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#fff" /><path d="M30 46S12 35 12 23.5C12 17 16.5 13 21.5 13c3.6 0 6.6 2 8.5 5 1.9-3 4.9-5 8.5-5 5 0 9.5 4 9.5 10.5C48 35 30 46 30 46z" fill="#ff2d55" /></svg>
      );
    // ——— Applis perso et de décor : silhouettes parodiques, jamais le logo réel. Le reflet
    //     commun (léger dégradé du haut) est posé en CSS sur l’accueil (home.css, .ico::after).
    case "wallette":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#111214" /><rect x="11" y="13" width="38" height="14" rx="4" fill="#2f8f5b" /><rect x="11" y="20" width="38" height="14" rx="4" fill="#e0a526" /><rect x="11" y="27" width="38" height="14" rx="4" fill="#d9534a" /><path d="M9 34h42v12a4 4 0 01-4 4H13a4 4 0 01-4-4z" fill="#2a2b30" /><path d="M9 34c7 0 9 6 21 6s14-6 21-6" fill="none" stroke="#3a3b42" strokeWidth="1.6" /></svg>
      );
    case "horloge":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#0b0b0c" /><circle cx="30" cy="30" r="21" fill="#f4f4f5" />{Array.from({ length: 12 }).map((_, i) => <rect key={i} x="29.3" y="11.5" width="1.4" height="3.4" rx=".6" fill="#1c1c1e" transform={`rotate(${i * 30} 30 30)`} />)}<path d="M30 30V18.5" stroke="#1c1c1e" strokeWidth="2.6" strokeLinecap="round" /><path d="M30 30l9 5" stroke="#1c1c1e" strokeWidth="2.6" strokeLinecap="round" /><path d="M30 30l-6.5 11" stroke="#ff9f0a" strokeWidth="1.2" strokeLinecap="round" /><circle cx="30" cy="30" r="2" fill="#ff9f0a" /></svg>
      );
    case "rappels":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#fff" />{[["#0a84ff", 17], ["#ff453a", 30], ["#ff9f0a", 43]].map(([c, y]) => <g key={String(y)}><circle cx="15" cy={Number(y)} r="5" fill="none" stroke={String(c)} strokeWidth="2.4" /><circle cx="15" cy={Number(y)} r="2.2" fill={String(c)} /><rect x="24" y={Number(y) - 1.2} width="24" height="2.4" rx="1.2" fill="#d1d1d6" /></g>)}</svg>
      );
    case "fichiers":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#fff" /><path d="M10 19a4 4 0 014-4h10l4 4h18a4 4 0 014 4v19a4 4 0 01-4 4H14a4 4 0 01-4-4z" fill="#1e8cff" /><path d="M10 25h40v17a4 4 0 01-4 4H14a4 4 0 01-4-4z" fill="#44a6ff" /></svg>
      );
    case "outes":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-outes" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4cd964" /><stop offset="1" stopColor="#25a244" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-outes)" /><circle cx="30" cy="30" r="19" fill="none" stroke="#fff" strokeWidth="2.4" opacity=".55" /><circle cx="30" cy="30" r="11" fill="none" stroke="#fff" strokeWidth="2.4" opacity=".8" /><circle cx="30" cy="30" r="4.5" fill="#fff" /></svg>
      );
    case "dictaphone":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#0b0b0c" />{[6, 12, 20, 28, 16, 24, 10, 18, 8].map((h, i) => <rect key={i} x={9 + i * 5} y={30 - h / 2} width="2.6" height={h} rx="1.3" fill="#ff3b30" />)}</svg>
      );
    case "appareil":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-cam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d8d8dc" /><stop offset="1" stopColor="#9d9da3" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-cam)" /><rect x="9" y="19" width="42" height="26" rx="5" fill="#2c2c2e" /><path d="M22 19l3-5h10l3 5z" fill="#2c2c2e" /><circle cx="30" cy="32" r="9" fill="#48484a" /><circle cx="30" cy="32" r="5.5" fill="#1c1c1e" /><circle cx="44" cy="24" r="1.6" fill="#ffd60a" /></svg>
      );
    case "calculatrice":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#1c1c1e" /><circle cx="20" cy="20" r="8" fill="#5a5a5f" /><circle cx="40" cy="20" r="8" fill="#ff9f0a" /><circle cx="20" cy="40" r="8" fill="#5a5a5f" /><circle cx="40" cy="40" r="8" fill="#ff9f0a" /><path d="M36 20h8M40 16v8M36 40h8M36 37h8" stroke="#fff" strokeWidth="2" strokeLinecap="round" /><path d="M16.5 40h7" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>
      );
    case "jstore":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-js" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1fb2ff" /><stop offset="1" stopColor="#0b5fe6" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-js)" /><path d="M33.5 20v15.5a7.5 7.5 0 01-13.4 4.6" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><circle cx="33.5" cy="12.5" r="3.4" fill="#fff" /><path d="M15 47h30" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" opacity=".9" /></svg>
      );
    case "linkedout":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-lo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1577d1" /><stop offset="1" stopColor="#0a5aa8" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-lo)" /><text x="27" y="38.5" textAnchor="middle" fontSize="24" fontWeight="800" letterSpacing="-1.2" fill="#fff" fontFamily="-apple-system, system-ui, sans-serif">out</text><path d="M44 22.5l5.5 5.5-5.5 5.5M49 28H40" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" opacity=".85" /></svg>
      );
    case "tchims":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-tc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6a6fe0" /><stop offset="1" stopColor="#464ab0" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-tc)" /><circle cx="42" cy="21" r="5.5" fill="#bfc2f7" /><path d="M34 45c.5-7.5 3.6-12 8-12s7.5 4.5 8 12z" fill="#bfc2f7" /><rect x="9" y="16" width="28" height="28" rx="6" fill="#fff" /><path d="M16 24h14M23 24v13" stroke="#5558c4" strokeWidth="4.2" strokeLinecap="round" /></svg>
      );
    case "spotifaille":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#121212" /><circle cx="30" cy="30" r="19" fill="#2ebd59" /><path d="M23 38V22l15-3v16" fill="none" stroke="#121212" strokeWidth="3" strokeLinejoin="round" /><circle cx="20.5" cy="38.5" r="3.5" fill="#121212" /><circle cx="35.5" cy="35.5" r="3.5" fill="#121212" /><path d="M41 11l-4 9 5 2-5 9" fill="none" stroke="#121212" strokeWidth="1.6" strokeLinejoin="round" /></svg>
      );
    case "ubaireats":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#0f0f10" /><path d="M15.5 22.5h29l-2.3 22.3a3 3 0 01-3 2.7H20.8a3 3 0 01-3-2.7z" fill="#06c167" /><path d="M23 22.5v-2.5a7 7 0 0114 0v2.5" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" /><path d="M26 29.5v6.5a2 2 0 002 2v5M30 29.5v5M24 29.5v5" fill="none" stroke="#0f0f10" strokeWidth="1.9" strokeLinecap="round" /><path d="M35.5 43v-13.5c2.6.6 3.8 3.4 3.8 6.6 0 2-1.2 3.4-3.8 3.6" fill="none" stroke="#0f0f10" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /><text x="30" y="15.5" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#fff" letterSpacing=".3" fontFamily="-apple-system, system-ui, sans-serif">Ubair</text></svg>
      );
    case "hiboulingo":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#5bb82a" /><path d="M14 44c0-14 6-26 16-26s16 12 16 26z" fill="#7ed957" /><circle cx="23" cy="30" r="7" fill="#fff" /><circle cx="37" cy="30" r="7" fill="#fff" /><circle cx="24" cy="31" r="3.2" fill="#1c1c1e" /><circle cx="36" cy="31" r="3.2" fill="#1c1c1e" /><path d="M27 37l3 3 3-3z" fill="#ff9f0a" /><path d="M16 20l6 5M44 20l-6 5" stroke="#3f8f1a" strokeWidth="3" strokeLinecap="round" /></svg>
      );
    case "creditnord":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-cn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d4f86" /><stop offset="1" stopColor="#0c2747" /></linearGradient><linearGradient id="ic-cn-or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6dc94" /><stop offset="1" stopColor="#c99a3e" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-cn)" /><circle cx="30" cy="27" r="15.5" fill="none" stroke="#e8c56a" strokeWidth="1.2" opacity=".45" /><path d="M30 8.5l3.6 15 15 3.5-15 3.6L30 45.5l-3.6-14.9-15-3.6 15-3.5z" fill="url(#ic-cn-or)" /><path d="M30 8.5l3.6 15L30 27zM48.6 27l-15 3.6L30 27zM30 45.5l-3.6-14.9L30 27zM11.4 27l15-3.5L30 27z" fill="#8a6420" opacity=".35" /><text x="30" y="55" textAnchor="middle" fontSize="6.4" fontWeight="700" letterSpacing="1.4" fill="#e8c56a" fontFamily="-apple-system, system-ui, sans-serif">NORDIQUE</text></svg>
      );
    case "doctoliste":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#1f6fc5" /><rect x="14" y="16" width="32" height="30" rx="5" fill="#fff" /><path d="M14 24h32" stroke="#1f6fc5" strokeWidth="2" /><path d="M30 29v11M24.5 34.5h11" stroke="#1f6fc5" strokeWidth="3.6" strokeLinecap="round" /><path d="M22 13v6M38 13v6" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
      );
    case "stravaille":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff6a2b" /><stop offset="1" stopColor="#e94a0c" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-st)" /><path d="M16 44c3-9 15-4 18-12s-9-9-6-15 12-3 14-3" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeDasharray="0.1 6.2" /><circle cx="16" cy="44" r="4" fill="#fff" /><path d="M41 10.5v11" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /><path d="M42 11h8l-2.2 3 2.2 3h-8z" fill="#fff" /></svg>
      );
    case "bonrecoin":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff8a3d" /><stop offset="1" stopColor="#f2580c" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-br)" /><path d="M14 17.5a3.5 3.5 0 013.5-3.5h13.2c1 0 1.9.4 2.5 1l12 12a3.5 3.5 0 010 5L32.5 44.7a3.5 3.5 0 01-5 0l-12.4-12.4A3.5 3.5 0 0114 29.8z" fill="#fff" /><circle cx="21.5" cy="21.5" r="3" fill="#f2580c" /><text x="32.5" y="35.5" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#f2580c" transform="rotate(45 32.5 31)" fontFamily="-apple-system, system-ui, sans-serif">bR</text></svg>
      );
    case "candycrouche":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><defs><linearGradient id="ic-cc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5ba8" /><stop offset="1" stopColor="#8b3fd9" /></linearGradient></defs><rect width="60" height="60" fill="url(#ic-cc)" /><path d="M11 22l9 4-2 8-9 2zM49 38l-9-4 2-8 9-2z" fill="#ffe066" /><circle cx="30" cy="30" r="11" fill="#ffb020" /><path d="M22 26c5 4 11 4 16 0M22 34c5-4 11-4 16 0" fill="none" stroke="#fff" strokeWidth="2" opacity=".8" /></svg>
      );
    case "trains":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#1b3a8a" /><rect x="17" y="12" width="26" height="30" rx="8" fill="#fff" /><rect x="21" y="17" width="18" height="10" rx="2.5" fill="#1b3a8a" /><circle cx="23" cy="34" r="2.4" fill="#e63946" /><circle cx="37" cy="34" r="2.4" fill="#e63946" /><path d="M20 49l5-7M40 49l-5-7" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /></svg>
      );
    case "boussole":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#0b0b0c" /><circle cx="30" cy="30" r="20" fill="none" stroke="#fff" strokeWidth="1.6" />{Array.from({ length: 24 }).map((_, i) => <rect key={i} x="29.5" y="11" width="1" height={i % 6 === 0 ? 4 : 2} fill="#fff" transform={`rotate(${i * 15} 30 30)`} />)}<path d="M30 17l4 13h-8z" fill="#ff3b30" /><path d="M30 43l-4-13h8z" fill="#f4f4f5" /></svg>
      );
    case "lavoix":
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#f6f1e8" /><rect y="0" width="60" height="9" fill="#c8102e" /><text x="30" y="45" textAnchor="middle" fontSize="34" fontWeight="700" fill="#c8102e" fontFamily="Georgia, 'Times New Roman', serif">V</text></svg>
      );
    case "app":
    default:
      return (
        <svg viewBox="0 0 60 60" aria-hidden><rect width="60" height="60" fill="#0b0b0d" /><rect x="-10" y="26" width="80" height="12" fill="#ffd60a" transform="rotate(-24 30 32)" /><path d="M20 46l10-26 10 26M23.8 38h12.4" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      );
  }
}

export const APP_NAMES: Record<AppId, string> = {
  messages: "Messages",
  whatsup: "WhatsUp",
  gmaille: "Gmaille",
  instagrim: "Instagrim",
  facebouc: "Facebouc",
  navigateur: "Navigateur",
  reglages: "Réglages",
  mapz: "Mapz",
  galerie: "Galerie",
  telephone: "Téléphone",
  meteo: "Météo",
  calendrier: "Calendrier",
  notes: "Notes",
  sante: "Santé",
  wallette: "Wallette",
  horloge: "Horloge",
  rappels: "Rappels",
  fichiers: "Fichiers",
  outes: "OùT’es",
  dictaphone: "Dictaphone",
  appareil: "Appareil photo",
  calculatrice: "Calculette",
  jstore: "jStore",
  linkedout: "LinkedOut",
  tchims: "Tchims",
  spotifaille: "Spotifaille",
  ubaireats: "Ubair Eats",
  hiboulingo: "Hiboulingo",
  creditnord: "Crédit Nordique",
  doctoliste: "Doctoliste",
  stravaille: "Stravaille",
  bonrecoin: "Le Bon Recoin",
  candycrouche: "Candy Crouche",
  trains: "Trains du Nord",
  boussole: "Boussole",
  lavoix: "La Voix",
};

export function Ico({ name, size = 20 }: { name: "lock" | "send" | "share" | "plus" | "bell" | "doc" | "play" | "phone" | "hangup" | "search" | "check" | "x" | "copy" | "wifi" | "signal" | "people" | "pin" | "info"; size?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true } as const;
  switch (name) {
    case "lock":
      return <svg {...p}><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" fill="currentColor" /><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>;
    case "send":
      return <svg {...p}><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case "share":
      return <svg {...p}><path d="M12 15V3.5M8.2 7.2L12 3.5l3.8 3.7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M8 10H6.5a2 2 0 00-2 2v6.5a2 2 0 002 2h11a2 2 0 002-2V12a2 2 0 00-2-2H16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
    case "plus":
      return <svg {...p}><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 8.5v7M8.5 12h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
    case "bell":
      return <svg {...p}><path d="M12 3.5a5.5 5.5 0 00-5.5 5.5v3.2c0 .8-.3 1.5-.8 2.1L4.5 16h15l-1.2-1.7c-.5-.6-.8-1.3-.8-2.1V9A5.5 5.5 0 0012 3.5z" fill="currentColor" /><path d="M9.8 18.5a2.3 2.3 0 004.4 0z" fill="currentColor" /></svg>;
    case "doc":
      return <svg {...p}><path d="M6.5 3.5h7.5l4 4V19a1.5 1.5 0 01-1.5 1.5h-10A1.5 1.5 0 015 19V5a1.5 1.5 0 011.5-1.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M8.5 12h7M8.5 15.5h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
    case "play":
      return <svg {...p}><rect x="3.5" y="5.5" width="17" height="13" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M10.5 9.5v5l4-2.5z" fill="currentColor" /></svg>;
    case "phone":
      return <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden><Handset fill="currentColor" /></svg>;
    case "hangup":
      return <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden><g transform="rotate(135 30 30)"><Handset fill="currentColor" /></g></svg>;
    case "search":
      return <svg {...p}><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M15 15l5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
    case "check":
      return <svg {...p}><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case "x":
      return <svg {...p}><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
    case "copy":
      return <svg {...p}><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" fill="none" stroke="currentColor" strokeWidth="2" /></svg>;
    case "wifi":
      return <svg width={size} height={size * 0.75} viewBox="0 0 16 12" aria-hidden><path d="M1.5 4.5a9.5 9.5 0 0113 0M3.8 7a6.2 6.2 0 018.4 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M8 11.8L5.9 9.6a3 3 0 014.2 0z" fill="currentColor" /></svg>;
    case "signal":
      return <svg width={size} height={size * 0.7} viewBox="0 0 17 12" aria-hidden fill="currentColor"><rect x="0" y="8" width="3" height="4" rx=".8" /><rect x="4.7" y="5.5" width="3" height="6.5" rx=".8" /><rect x="9.4" y="3" width="3" height="9" rx=".8" /><rect x="14" y="0" width="3" height="12" rx=".8" /></svg>;
    case "people":
      return <svg {...p}><circle cx="9" cy="8" r="3.5" fill="currentColor" /><path d="M2.5 19c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5z" fill="currentColor" /><circle cx="17" cy="9" r="2.6" fill="currentColor" opacity=".7" /><path d="M16 13.6c2.8.1 4.9 1.8 5.4 5.4h-4.2" fill="currentColor" opacity=".7" /></svg>;
    case "pin":
      return <svg {...p}><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0113 0c0 4.8-6.5 11-6.5 11z" fill="currentColor" /><circle cx="12" cy="10" r="2.4" fill="#000" /></svg>;
    case "info":
      return <svg {...p}><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 11v6M12 7.5v.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>;
  }
}
