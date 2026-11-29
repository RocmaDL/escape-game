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
    case "reglages":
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
    case "app":
    case "systeme":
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
  dossier: "",
  meteo: "Météo",
  calendrier: "Calendrier",
  notes: "Notes",
  sante: "Santé",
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
