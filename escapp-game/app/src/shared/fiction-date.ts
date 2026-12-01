// Dates de la fiction, partagées par le serveur et le navigateur (aucun import : ce fichier
// se teste tel quel avec `node scripts/fiction-date-test.mjs`).
//
// La partie se joue le samedi 28 novembre 2026 ; l’horloge démarre à 7:02 (voir clock.ts).
// Le contenu date ses éléments avec un libellé `at`. Formats compris :
//
//   « 7:02 »                       aujourd’hui (samedi 28)
//   « Hier 19:20 », « Avant-hier »  vendredi 27, jeudi 26 (heure facultative)
//   « Lun. 21:10 », « Mardi »       le dernier lundi, mardi… avant aujourd’hui (dim. 22 → ven. 27)
//   « 2024-09-01 15:42 »            date absolue (format conseillé pour tout souvenir ancien)
//   « 2024-09-01 », « 2024-09-01T15:42 », « 01/09/2024 15:42 », « 14 mars 2024 », « 1er janvier »
//   « Il y a 3 h », « Il y a 2 sem. », « L’an dernier »   relatifs au lancement (sam. 28, 7:02)
//   « »                            heure de livraison, remplie par le serveur (projection.ts)
//
// Les libellés affichés suivent iOS, toujours relatifs au samedi 28 novembre :
//   listes (Messages, Récents)  « 7:02 » · « Hier » · « Mardi » · « 12/03/2025 »
//   séparateurs iMessage        « Aujourd’hui 7:02 » · « Lundi 21:10 » · « Sam. 14 mars à 7:00 » · « 14 mars 2024 à 7:00 »
//   puces WhatsUp               « Aujourd’hui » · « Hier » · « Lundi » · « 14 mars » · « 14 mars 2024 »
//   Gmaille                     « 7:02 » · « 26 nov. » · « 12/03/2025 »
//   détail                      « samedi 16 mars 2024 à 15:42 »
//   réseaux sociaux             « à l’instant » · « 12 min » · « 3 h » · « 4 j » · « 2 sem. » · « 14 mars »

/** Heure affichée au lancement de la partie (minutes depuis minuit) : 7:02. */
export const CLOCK_START_MIN = 7 * 60 + 2;

const DAY = 1440;
/** Samedi 28 novembre 2026 à 0:00, en UTC (on calcule des jours de calendrier, pas des fuseaux). */
const GAME_DAY_MS = Date.UTC(2026, 10, 28);

/** Une date de la fiction. */
export interface FictionDate {
  /** Minutes depuis le samedi 28 novembre 2026 à 0:00 (négatif = avant ; midi si l’heure est inconnue). */
  m: number;
  /** L’heure de la journée est-elle connue ? */
  timed: boolean;
}

export const WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"] as const;
const WEEKDAYS_SHORT = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
export const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"] as const;
const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** « 7:02 », « 21:10 » : heures sans zéro devant, comme la barre d’état d’iOS en français. */
export function fmtClock(min: number): string {
  const m = ((Math.floor(min) % DAY) + DAY) % DAY;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pad = (n: number) => String(n).padStart(2, "0");

// ————————————————————————————————— calendrier

/** Jour de calendrier d’un décalage en jours (0 = samedi 28 novembre 2026). */
export function calendarOf(day: number): { y: number; mo: number; d: number; wd: number } {
  const dt = new Date(GAME_DAY_MS + day * 86_400_000);
  return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate(), wd: dt.getUTCDay() };
}

/** Décalage en jours (0 = samedi 28 novembre 2026) d’une date de calendrier. */
export function dayFromCalendar(y: number, mo: number, d: number): number {
  return Math.round((Date.UTC(y, mo - 1, d) - GAME_DAY_MS) / 86_400_000);
}

function at(day: number, min: number | null): FictionDate {
  return { m: day * DAY + (min ?? 12 * 60), timed: min !== null };
}

/** Jour (décalage) d’une date de fiction. */
export function dayOf(fd: FictionDate): number {
  return Math.floor(fd.m / DAY);
}

// ————————————————————————————————— lecture

const TIME = String.raw`(?:,?\s*(?:à\s*)?(\d{1,2})\s*[:h]\s*(\d{2}))?`;
const WD_NAMES = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const WD_RE = new RegExp(String.raw`^(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi|dim|lun|mar|mer|jeu|ven|sam)\.?(?=[\s,]|$)${TIME}\s*$`, "i");
const MONTH_KEYS: [string, number][] = [
  ["janvier", 1], ["janv", 1], ["février", 2], ["fevrier", 2], ["févr", 2], ["fevr", 2], ["mars", 3], ["avril", 4], ["avr", 4],
  ["mai", 5], ["juin", 6], ["juillet", 7], ["juil", 7], ["août", 8], ["aout", 8], ["septembre", 9], ["sept", 9],
  ["octobre", 10], ["oct", 10], ["novembre", 11], ["nov", 11], ["décembre", 12], ["decembre", 12], ["déc", 12], ["dec", 12],
];
const MONTH_ALT = MONTH_KEYS.map(([k]) => k).sort((a, b) => b.length - a.length).join("|");
const TEXT_DATE_RE = new RegExp(String.raw`^(?:(?:${WD_NAMES.join("|")}|dim|lun|mar|mer|jeu|ven|sam)\.?\s+)?(1er|\d{1,2})\s+(${MONTH_ALT})\.?(?:\s+(\d{4}))?${TIME}\s*$`, "i");

function hm(h?: string, m?: string): number | null {
  if (h === undefined || m === undefined) return null;
  const H = Number(h);
  const M = Number(m);
  if (H > 23 || M > 59) return null;
  return H * 60 + M;
}

/** Dernière occurrence (au plus tard aujourd’hui) d’un jour et d’un mois sans année. */
function latestYear(mo: number, d: number): number {
  return mo > 11 || (mo === 11 && d > 28) ? 2025 : 2026;
}

const cache = new Map<string, FictionDate | null>();

/** Lit un libellé `at` de la fiction. Renvoie null s’il est vide ou incompris. */
export function parseFictionDate(raw: string | null | undefined): FictionDate | null {
  if (!raw) return null;
  const hit = cache.get(raw);
  if (hit !== undefined) return hit;
  const r = parse(raw);
  if (cache.size > 2000) cache.clear();
  cache.set(raw, r);
  return r;
}

function parse(raw: string): FictionDate | null {
  const s = raw.normalize("NFC").replace(/[’ʼ]/g, "'").replace(/[  ]/g, " ").trim().replace(/\s+/g, " ");
  if (!s) return null;
  const low = s.toLowerCase();
  let m: RegExpExecArray | null;

  // « 7:02 »
  if ((m = /^(\d{1,2})\s*[:h]\s*(\d{2})$/.exec(low))) {
    const t = hm(m[1], m[2]);
    return t === null ? null : at(0, t);
  }
  // ISO « 2024-09-01 15:42 »
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ t](\d{1,2}):(\d{2}))?$/.exec(low))) {
    return at(dayFromCalendar(Number(m[1]), Number(m[2]), Number(m[3])), hm(m[4], m[5]));
  }
  // « 01/09/2024 15:42 »
  if ((m = new RegExp(String.raw`^(\d{1,2})/(\d{1,2})(?:/(\d{2,4}))?${TIME}$`).exec(low))) {
    const mo = Number(m[2]);
    const d = Number(m[1]);
    const y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : latestYear(mo, d);
    return at(dayFromCalendar(y, mo, d), hm(m[4], m[5]));
  }
  // Aujourd’hui, hier, avant-hier
  if ((m = new RegExp(String.raw`^(aujourd'hui|auj\.|ce matin|hier soir|hier|avant-hier)${TIME}$`).exec(low))) {
    const day = m[1].startsWith("avant") ? -2 : m[1].startsWith("hier") ? -1 : 0;
    return at(day, hm(m[2], m[3]) ?? (m[1] === "hier soir" ? 21 * 60 : null));
  }
  // « 14 mars 2024 », « Sam. 14 mars à 7:00 », « 1er janvier »
  if ((m = TEXT_DATE_RE.exec(low))) {
    const d = m[1] === "1er" ? 1 : Number(m[1]);
    const mo = MONTH_KEYS.find(([k]) => k === m![2].toLowerCase())?.[1] ?? 0;
    if (!mo) return null;
    const y = m[3] ? Number(m[3]) : latestYear(mo, d);
    return at(dayFromCalendar(y, mo, d), hm(m[4], m[5]));
  }
  // « Lun. 21:10 », « Mardi » : le dernier jour de ce nom avant aujourd’hui
  if ((m = WD_RE.exec(low))) {
    const key = m[1].toLowerCase();
    const wd = WD_NAMES.findIndex((n) => n === key || n.startsWith(key));
    const today = calendarOf(0).wd;
    const back = (today - wd + 7) % 7 || 7;
    return at(-back, hm(m[2], m[3]));
  }
  // Relatifs au lancement de la partie (samedi 28, 7:02)
  if ((m = /^il y a (\d+|un|une|quelques)\s*(min|minutes?|h|heures?|j|jours?|sem\.?|semaines?|mois|ans?)$/.exec(low))) {
    const n = /^\d/.test(m[1]) ? Number(m[1]) : m[1] === "quelques" ? 3 : 1;
    const u = m[2];
    if (u.startsWith("min")) return { m: CLOCK_START_MIN - n, timed: true };
    if (u === "h" || u.startsWith("heure")) return { m: CLOCK_START_MIN - n * 60, timed: true };
    if (u === "j" || u.startsWith("jour")) return at(-n, null);
    if (u.startsWith("sem")) return at(-7 * n, null);
    if (u === "mois") {
      const c = calendarOf(0);
      const total = c.y * 12 + (c.mo - 1) - n;
      return at(dayFromCalendar(Math.floor(total / 12), (total % 12) + 1, c.d), null);
    }
    return at(dayFromCalendar(2026 - n, 11, 28), null);
  }
  if (low === "l'an dernier" || low === "l'année dernière") return at(dayFromCalendar(2025, 11, 28), null);
  if (low === "le mois dernier") return at(dayFromCalendar(2026, 10, 28), null);
  if (low === "la semaine dernière") return at(-7, null);
  if (low === "cette semaine") return at(-3, null);
  return null;
}

/** Clé de tri (minutes depuis le samedi 28 à 0:00). Un libellé incompris passe avant tout le reste. */
export function dateKey(atLabel: string | FictionDate | null | undefined): number {
  const fd = typeof atLabel === "string" || atLabel == null ? parseFictionDate(atLabel) : atLabel;
  return fd ? fd.m : -1e9;
}

function toFd(v: string | FictionDate | null | undefined): FictionDate | null {
  return typeof v === "string" || v == null ? parseFictionDate(v) : v;
}

// ————————————————————————————————— affichage

/** « 14 mars », « 14 mars 2024 » (année seulement si ce n’est pas 2026). */
function dayMonth(day: number, short = false, forceYear = false): string {
  const c = calendarOf(day);
  const mo = short ? MONTHS_SHORT[c.mo - 1] : MONTHS[c.mo - 1];
  return `${c.d === 1 ? "1er" : c.d} ${mo}${forceYear || c.y !== 2026 ? ` ${c.y}` : ""}`;
}

function numeric(day: number): string {
  const c = calendarOf(day);
  return `${pad(c.d)}/${pad(c.mo)}/${c.y}`;
}

/** Heure « H:MM » d’un libellé, ou « » si elle est inconnue. */
export function fmtTime(v: string | FictionDate | null | undefined): string {
  const fd = toFd(v);
  return fd && fd.timed ? fmtClock(fd.m - dayOf(fd) * DAY) : "";
}

/** Libellé de liste iOS (Messages, Téléphone › Récents) : « 7:02 », « Hier », « Mardi », « 12/03/2025 ». */
export function fmtList(v: string | FictionDate | null | undefined): string {
  const fd = toFd(v);
  if (!fd) return typeof v === "string" ? v : "";
  const day = dayOf(fd);
  if (day === 0) return fd.timed ? fmtTime(fd) : "Aujourd’hui";
  if (day === -1) return "Hier";
  if (day >= -6 && day < 0) return cap(WEEKDAYS[calendarOf(day).wd]);
  return numeric(day);
}

/** Les deux morceaux d’un séparateur iMessage : jour (en gras) et heure. */
export function sepParts(v: string | FictionDate | null | undefined): { day: string; time: string } {
  const fd = toFd(v);
  if (!fd) return { day: typeof v === "string" ? v : "", time: "" };
  const day = dayOf(fd);
  const t = fmtTime(fd);
  if (day === 0) return { day: "Aujourd’hui", time: t };
  if (day === -1) return { day: "Hier", time: t };
  if (day >= -6 && day < 0) return { day: cap(WEEKDAYS[calendarOf(day).wd]), time: t };
  const c = calendarOf(day);
  const label = c.y === 2026 ? `${cap(WEEKDAYS_SHORT[c.wd])} ${dayMonth(day)}` : dayMonth(day);
  return { day: label, time: t ? `à ${t}` : "" };
}

/** Séparateur iMessage complet : « Aujourd’hui 7:02 », « Sam. 14 mars à 7:00 », « 14 mars 2024 à 7:00 ». */
export function fmtSeparator(v: string | FictionDate | null | undefined): string {
  const p = sepParts(v);
  return p.time ? `${p.day} ${p.time}` : p.day;
}

/** Puce de jour WhatsUp : « Aujourd’hui », « Hier », « Lundi », « 14 mars », « 14 mars 2024 ». */
export function fmtDayChip(v: string | FictionDate | null | undefined): string {
  const fd = toFd(v);
  if (!fd) return typeof v === "string" ? v : "";
  const day = dayOf(fd);
  if (day === 0) return "Aujourd’hui";
  if (day === -1) return "Hier";
  if (day >= -6 && day < 0) return cap(WEEKDAYS[calendarOf(day).wd]);
  return dayMonth(day);
}

/** Date d’un mail dans la liste Gmaille : « 7:02 », « 26 nov. », « 12/03/2025 ». */
export function fmtMail(v: string | FictionDate | null | undefined): string {
  const fd = toFd(v);
  if (!fd) return typeof v === "string" ? v : "";
  const day = dayOf(fd);
  if (day === 0) return fd.timed ? fmtTime(fd) : "Aujourd’hui";
  if (calendarOf(day).y === 2026) return dayMonth(day, true);
  return numeric(day);
}

/** Date complète d’un détail : « samedi 16 mars 2024 à 15:42 », « hier à 19:20 ». */
export function fmtDetail(v: string | FictionDate | null | undefined, opts: { relative?: boolean } = {}): string {
  const fd = toFd(v);
  if (!fd) return typeof v === "string" ? v : "";
  const day = dayOf(fd);
  const t = fmtTime(fd);
  const c = calendarOf(day);
  let d = `${WEEKDAYS[c.wd]} ${dayMonth(day, false, true)}`;
  if (opts.relative && day === 0) d = "aujourd’hui";
  if (opts.relative && day === -1) d = "hier";
  return t ? `${d} à ${t}` : d;
}

/**
 * Âge façon réseaux sociaux, par rapport à `nowMin` (minutes de fiction depuis le samedi 28 à 0:00,
 * voir clock.ts) : « à l’instant », « 12 min », « 3 h », « 4 j », « 2 sem. », « 14 mars », « 14 mars 2024 ».
 */
export function fmtAgo(v: string | FictionDate | null | undefined, nowMin: number): string {
  const fd = toFd(v);
  if (!fd) return typeof v === "string" ? v : "";
  const diff = nowMin - fd.m;
  if (diff < 1) return "à l’instant";
  if (diff < 60) return `${Math.floor(diff)} min`;
  if (diff < DAY) return `${Math.floor(diff / 60)} h`;
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)} j`;
  if (diff < 5 * 7 * DAY) return `${Math.floor(diff / (7 * DAY))} sem.`;
  return dayMonth(dayOf(fd));
}

/** Date JavaScript locale (année, mois, jour, heure) d’un libellé, pour les calculs de la Galerie. */
export function toLocalDate(v: string | FictionDate | null | undefined): Date | null {
  const fd = toFd(v);
  if (!fd) return null;
  const day = dayOf(fd);
  const c = calendarOf(day);
  const min = fd.m - day * DAY;
  return new Date(c.y, c.mo - 1, c.d, Math.floor(min / 60), min % 60);
}
