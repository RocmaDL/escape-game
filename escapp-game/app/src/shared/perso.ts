// Données des applis « perso » (audit 03 §3 et §4) : Galerie, Wallette, Horloge, Rappels,
// Fichiers, OùT’es, Dictaphone, Réglages, Météo. Le contenu vit côté serveur
// (server/scenario/extra/perso.ts) ; le navigateur ne fait que l’afficher.
// Toutes les dates suivent shared/fiction-date.ts (de préférence « AAAA-MM-JJ HH:MM »).
// Règle : rien n’horodate une action de Max entre 0:30 et 7:00 (bible §10.1).

import type { DocBlock } from "./types";

interface Base {
  id: string;
  /** Instant serveur de livraison (rempli par la projection). */
  t: number;
}

// ————————————————————————————————— Galerie

export interface Memory {
  key: string;
  title: string;
  /** Sous-titre en capitales sur la tuile (« JUILLET 2024 »). */
  sub: string;
  /** Id de l’élément de couverture (sinon le premier). */
  cover?: string;
  /** Ids des photos et vidéos, dans l’ordre du diaporama. */
  ids: string[];
  /** Musique du diaporama (piste de client/sound.ts), sinon silencieux. */
  music?: "dance";
}

export interface LibraryItem extends Base {
  kind: "library";
  /** Total annoncé par année (photos réelles comprises) : le reste est dans Nuage+, non téléchargé. */
  years: Record<string, number>;
  /** Vidéos annoncées par année (réelles comprises). */
  videoYears: Record<string, number>;
  /** Ligne d’état sous la Bibliothèque (« Synchronisation en pause… »). */
  sync: string[];
  memories: Memory[];
  albums: { name: string; ids: string[] }[];
  shared: { name: string; owner: string; ids: string[]; note?: string }[];
  /** Personnes et animaux (jamais de visage net : vêtements, mains, animaux). */
  people: { key: string; name: string; cover?: string; pos?: string; ids: string[] }[];
  /** Lieux, avec une position sur la carte schématique (0-100). */
  places: { name: string; sub?: string; x: number; y: number; ids: string[] }[];
}

// ————————————————————————————————— Wallette

export interface WalletCard {
  id: string;
  type: "payment" | "badge" | "transit" | "loyalty" | "ticket" | "insurance";
  name: string;
  /** Petit libellé en haut à droite de la carte. */
  label?: string;
  /** Fond CSS de la carte et couleur du texte. */
  bg: string;
  fg?: string;
  number?: string;
  /** Champs du recto (libellé, valeur). */
  fields?: { label: string; value: string }[];
  /** Détails (verso, « … »). */
  back?: { label: string; value: string }[];
  status?: string;
  expired?: boolean;
  code?: "qr" | "barcode";
  stamps?: { n: number; of: number };
}

export interface WalletItem extends Base {
  kind: "wallet";
  cards: WalletCard[];
  payments: { card: string; at: string; merchant: string; amount: string; place?: string; status?: string; icon?: string }[];
}

// ————————————————————————————————— Horloge

export interface ClockItem extends Base {
  kind: "clock";
  alarms: { time: string; label: string; days: string; on: boolean }[];
  /** Villes, décalage en minutes par rapport à Valmont. */
  cities: { name: string; offset: number }[];
  timers: { label: string; sec: number }[];
  sound: string;
}

// ————————————————————————————————— Rappels

export interface Reminder {
  title: string;
  note?: string;
  /** Échéance (date de fiction) ; « Aujourd’hui » accepté. */
  due?: string;
  done?: boolean;
  flag?: boolean;
  recur?: string;
  sub?: string[];
}

export interface RemindersItem extends Base {
  kind: "reminders";
  lists: { id: string; name: string; color: string; icon: string; shared?: string; items: Reminder[] }[];
}

// ————————————————————————————————— Fichiers

export interface FileDoc {
  title: string;
  header: string;
  subheader?: string;
  blocks: DocBlock[];
  stamp?: string;
  signature?: string;
}

export interface FilesItem extends Base {
  kind: "files";
  quota: string;
  folders: { name: string; loc: "nuage" | "local"; color?: string }[];
  files: { id: string; name: string; folder: string; at: string; size: string; type: "pdf" | "doc" | "ppt" | "xls" | "img" | "zip" | "txt"; doc?: FileDoc; tags?: string[] }[];
}

// ————————————————————————————————— OùT’es

export interface Spot {
  id: string;
  name: string;
  where: string;
  /** Date de fiction de la dernière position (jamais entre 0:30 et 7:00). */
  when: string;
  /** Position sur la carte de Valmont (0-100). */
  x: number;
  y: number;
  icon: string;
  color?: string;
  battery?: number;
  offline?: boolean;
  note?: string;
}

export interface FindItem extends Base {
  kind: "findmy";
  people: Spot[];
  devices: Spot[];
  objects: Spot[];
  /** Lieux dessinés sur la carte (repères). */
  landmarks: { name: string; x: number; y: number }[];
}

// ————————————————————————————————— Dictaphone

export interface MemosItem extends Base {
  kind: "memos";
  memos: { id: string; title: string; at: string; dur: string; cloud?: boolean; fav?: boolean; folder?: string }[];
}

// ————————————————————————————————— Réglages

export interface SettingsRow {
  label: string;
  value?: string;
  /** Icône carrée (fond, glyphe de ui/ios.tsx ou caractère). */
  icon?: { bg: string; g?: string; char?: string };
  /** Page ouverte au toucher (id). */
  to?: string;
  /** Interrupteur (état initial). */
  toggle?: boolean;
  sub?: string;
  badge?: number;
  /** Ligne d’action (texte bleu ou rouge). */
  action?: "blue" | "red";
  /** Coche (liste de choix). */
  check?: boolean;
}

export interface SettingsPage {
  id: string;
  title: string;
  /** Écran spécial dessiné par le client (wifi, batterie, stockage, temps d’écran). */
  special?: "wifi" | "battery" | "storage" | "screentime" | "account";
  /** Texte d’en-tête (grande icône et paragraphe, comme les pages iOS). */
  intro?: { icon?: { bg: string; g?: string; char?: string }; title: string; text: string };
  groups: { header?: string; footer?: string; rows: SettingsRow[] }[];
}

export interface SettingsItem extends Base {
  kind: "settings";
  account: { name: string; sub: string; email: string; initials: string };
  /** Bandeau en tête de Réglages (efface la pastille de l’icône). */
  banner?: { title: string; text: string; to: string };
  pages: SettingsPage[];
  storage: { used: string; total: string; parts: { label: string; size: number; color: string }[]; apps: { name: string; size: string; note?: string }[] };
  battery: { hours: (number | null)[]; health: string; usage: { app: string; pct: number; note?: string }[]; note: string };
  screentime: { avg: string; yesterday: string; byHour: number[]; apps: { app: string; time: string }[]; pickups: string; notifs: string; notifTop: string };
  wifiKnown: { name: string; note?: string }[];
}

// ————————————————————————————————— Météo

export type Sky = "soleil" | "eclaircie" | "nuage" | "pluie" | "averse" | "orage" | "brouillard" | "vent" | "lune" | "nuit-nuage" | "neige";

export interface ForecastCity {
  name: string;
  /** « Ma position » pour la ville courante. */
  sub?: string;
  /** Décalage horaire en minutes par rapport à Valmont. */
  offset: number;
  now: number;
  sky: Sky;
  skyLabel: string;
  hi: number;
  lo: number;
  summary: string;
  alert?: { title: string; text: string; source: string };
  /** Prévisions heure par heure : jour (0 = samedi 28), heure locale, température. */
  hours: { d: number; h: number; t: number; sky: Sky; rain?: number }[];
  sun?: { rise: string; set: string };
  days: { d: string; lo: number; hi: number; sky: Sky; rain?: number }[];
  cards?: { title: string; value: string; note: string }[];
  /** Fond de la carte (dégradé CSS). */
  bg: string;
}

export interface ForecastItem extends Base {
  kind: "forecast";
  cities: ForecastCity[];
}

export type PersoItem = LibraryItem | WalletItem | ClockItem | RemindersItem | FilesItem | FindItem | MemosItem | SettingsItem | ForecastItem;
