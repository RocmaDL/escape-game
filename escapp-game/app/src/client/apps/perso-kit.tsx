"use client";

// Briques communes des applis perso (Galerie, Notes, Wallette, Horloge, Rappels, Fichiers,
// OùT’es, Dictaphone, Appareil photo) :
//  - un petit état local par appareil (favoris, suppressions, photos prises, mémos enregistrés),
//    gardé dans localStorage avec repli silencieux ;
//  - le déverrouillage par code (album Masquées, note verrouillée), qui reconstruit le code du
//    jPhone à partir de la fiche médicale servie après le déverrouillage : aucun code n’est écrit
//    dans le JS client ;
//  - une vignette d’image avec repli propre quand un fichier n’est pas encore produit.
import { useState, useSyncExternalStore, type CSSProperties } from "react";
import type { ClientState, HealthItem, Item } from "@/shared/types";
import type { PersoItem } from "@/shared/perso";
import { calendarOf, fmtClock } from "@/shared/fiction-date";
import { fictionMin } from "../game";
import { hud, sysPrompt } from "../ui/alert";

// ————————————————————————————————— données servies

/** Élément « perso » du serveur, par identifiant et genre (« library », « wallet »…). */
export function persoItem<K extends PersoItem["kind"]>(state: ClientState, id: string, kind: K): Extract<PersoItem, { kind: K }> | undefined {
  const it = state.items[id] as Item | undefined;
  return it && it.kind === kind ? (it as Extract<PersoItem, { kind: K }>) : undefined;
}

// ————————————————————————————————— état local

export interface LocalShot {
  id: string;
  /** Date de fiction « AAAA-MM-JJ HH:MM ». */
  at: string;
  /** Recadrage de la photo de la cellule (0-1). */
  x: number;
  y: number;
  zoom: number;
}

export interface LocalMemo {
  id: string;
  title: string;
  at: string;
  sec: number;
}

export interface LocalNote {
  id: string;
  /** Date de fiction de la dernière modification (« AAAA-MM-JJ HH:MM »). */
  at: string;
  text: string;
}

export interface LocalAlarm {
  id: string;
  time: string;
  label: string;
}

interface PersoLocal {
  /** Notes écrites par les joueurs sur ce téléphone. */
  notes: LocalNote[];
  /** Alarmes ajoutées dans Horloge. */
  newAlarms: LocalAlarm[];
  favs: Record<string, boolean>;
  /** Supprimées par le joueur : id → instant (ms) de suppression. */
  deleted: Record<string, number>;
  shots: LocalShot[];
  memos: LocalMemo[];
  /** Cases cochées (Rappels, Notes) : clé → état. */
  checks: Record<string, boolean>;
  /** Alarmes activées ou non (Horloge). */
  alarms: Record<string, boolean>;
}

const EMPTY: PersoLocal = { notes: [], newAlarms: [], favs: {}, deleted: {}, shots: [], memos: [], checks: {}, alarms: {} };
let local: PersoLocal = EMPTY;
let loadedKey = "";
const listeners = new Set<() => void>();

function storageKey() {
  if (typeof window === "undefined") return "";
  const code = /\/p\/([^/]+)/.exec(window.location.pathname)?.[1] ?? "x";
  return `afw:perso:${code}`;
}

function ensureLoaded() {
  const k = storageKey();
  if (!k || k === loadedKey) return;
  loadedKey = k;
  try {
    const raw = window.localStorage.getItem(k);
    local = raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<PersoLocal>) } : EMPTY;
  } catch {
    local = EMPTY;
  }
}

export function updateLocal(fn: (s: PersoLocal) => PersoLocal) {
  ensureLoaded();
  local = fn(local);
  try {
    window.localStorage.setItem(loadedKey, JSON.stringify(local));
  } catch {
    /* stockage indisponible : l’état reste en mémoire pour cette session */
  }
  listeners.forEach((l) => l());
}

export function useLocal(): PersoLocal {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => {
      ensureLoaded();
      return local;
    },
    () => EMPTY,
  );
}

// ————————————————————————————————— code du jPhone

let unlockedUntil = 0;

/** Code JJMMAA tiré de la fiche médicale (Santé), livrée seulement une fois le téléphone ouvert. */
function phoneCode(state: ClientState): string | null {
  const h = state.items.health as HealthItem | undefined;
  const born = h?.medical?.find((r) => /naissance/i.test(r.label))?.value;
  const m = born && /(\d{2})\/(\d{2})\/\d{2}(\d{2})/.exec(born);
  return m ? `${m[1]}${m[2]}${m[3]}` : null;
}

/** Demande le code du jPhone (album masqué, note verrouillée). Reste ouvert 10 minutes. */
export async function askCode(state: ClientState, title = "Saisissez le code du jPhone"): Promise<boolean> {
  if (Date.now() < unlockedUntil) return true;
  const { id, value } = await sysPrompt({
    title,
    message: "La reconnaissance faciale n’est pas disponible.",
    input: { placeholder: "Code", secure: true },
    actions: [{ id: "annuler", label: "Annuler", style: "cancel" }, { id: "ok", label: "OK", bold: true }],
  });
  if (id !== "ok") return false;
  const want = phoneCode(state);
  if (want && value.replace(/\D/g, "") === want) {
    unlockedUntil = Date.now() + 10 * 60_000;
    return true;
  }
  hud({ icon: "x", text: "Code incorrect" });
  return false;
}

// ————————————————————————————————— vignettes

/** Image avec repli : si le fichier manque (pas encore produit), une vignette sobre aux couleurs du titre. */
export function Thumb({ src, alt = "", className, style, label }: { src: string; alt?: string; className?: string; style?: CSSProperties; label?: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <span className={`pk-missing ${className ?? ""}`} style={{ ...style, background: tint(label ?? alt ?? src) }} role="img" aria-label={alt || undefined}><PhotoGlyph /></span>;
  return <img src={src} alt={alt} className={className} style={style} loading="lazy" decoding="async" draggable={false} onError={() => setBroken(true)} />;
}

function PhotoGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5.5 16.5l4-4.5 3 3 2-2 4 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="15.5" cy="9.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

/** Dégradé stable tiré d’un texte (repli des vignettes, couvertures absentes). */
export function tint(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const a = h % 360;
  const b = (a + 40 + (h >> 8) % 60) % 360;
  return `linear-gradient(${135 + (h % 90)}deg, hsl(${a} 22% 30%), hsl(${b} 26% 18%))`;
}

/** Date de fiction « AAAA-MM-JJ H:MM » de l’instant serveur `t` (photos, mémos, notes créés en jeu). */
export function nowStamp(state: ClientState, t: number): string {
  const m = fictionMin(state, t);
  const c = calendarOf(Math.floor(m / 1440));
  return `${c.y}-${String(c.mo).padStart(2, "0")}-${String(c.d).padStart(2, "0")} ${fmtClock(m)}`;
}

/** Nombre à la française : « 4 812 » (espace fine insécable). */
export const fmtInt = (n: number) => n.toLocaleString("fr-FR").replace(/[\s  ]/g, " ");

/** Pluriel simple : « 1 photo », « 3 photos ». */
export const plural = (n: number, one: string, many = `${one}s`) => `${fmtInt(n)} ${n > 1 ? many : one}`;
