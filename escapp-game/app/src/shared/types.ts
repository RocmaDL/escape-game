// Types partagés entre le serveur et le navigateur.
// Tout ce qui est ici décrit la « projection » : ce qu’un appareil a le droit de voir.
// Les réponses des énigmes, les aides non demandées et le contenu des enveloppes fermées
// n’apparaissent jamais dans ces types : ils vivent dans src/server/scenario (server-only).

import type { ClockJump } from "./clock";

export const PLAYER_COLORS = ["#56b4e9", "#e69f00", "#cc79a7", "#009e73"] as const;
export const PLAYER_COLOR_NAMES = ["Bleu ciel", "Orange", "Rose", "Vert"] as const;
export const MAX_PLAYERS = 4;

export type GameStatus = "lobby" | "playing" | "trial" | "ended";

/**
 * Toutes les applis du téléphone. Le registre (client/apps/registry.tsx) associe chaque
 * identifiant à son écran ; icônes et noms : client/ui/icons.tsx.
 * - applis du jeu (14) : celles des énigmes et de la vie de Max ;
 * - applis perso (audit 03) : un fichier client/apps/<id>.tsx chacune ;
 * - applis de décor (audit 01, SYS-30) : un seul écran crédible chacune, client/apps/decor/<id>.tsx,
 *   sans champ de code ni rien qui ressemble à une énigme, rien de daté entre 23 h et 2 h 30.
 */
export const APP_IDS = [
  // jeu
  "messages", "whatsup", "gmaille", "instagrim", "facebouc", "navigateur", "reglages", "mapz", "galerie", "telephone",
  "notes", "sante", "meteo", "calendrier",
  // perso (audit 03 §2.7 et §3.10 ; appareil photo et calculette existent déjà dans le centre de contrôle)
  "wallette", "horloge", "rappels", "fichiers", "outes", "dictaphone", "appareil", "calculatrice",
  // décor (audit 01 SYS-30 et SYS-31 ; marques de la bible §6.4)
  "jstore", "linkedout", "tchims", "spotifaille", "ubaireats", "hiboulingo", "creditnord", "doctoliste",
  "stravaille", "bonrecoin", "candycrouche", "trains", "boussole", "lavoix",
] as const;

export type AppId = (typeof APP_IDS)[number];

export interface PublicPlayer {
  id: string;
  name: string;
  color: number;
  initial: string;
  connected: boolean;
  joinedAt: number;
}

export type Attachment =
  | { type: "image"; media: string; caption?: string; item?: string }
  | { type: "video"; video: string }
  | { type: "doc"; doc: string }
  | { type: "article"; article: string }
  | { type: "story"; story: string };

interface BaseItem {
  id: string;
  /** Instant (ms, horloge serveur) où l’élément est arrivé dans le téléphone. */
  t: number;
}

export interface MsgItem extends BaseItem {
  kind: "msg";
  thread: string;
  /** « me » = le héros ; sinon le nom affiché de l’expéditeur. */
  from: string;
  text?: string;
  at: string;
  att?: Attachment[];
  tag?: "hint" | "trial" | "reply" | "question";
  /** Joueur qui a écrit ce message « au nom du héros » (fils partagés). */
  by?: string;
  /** Message vocal : le fichier est servi par /media/audio:<id du message>. */
  voice?: { duration: string; transcript: string };
}

export interface RequestItem extends BaseItem {
  kind: "request";
  thread: string;
  puzzle: string;
  prompt: string;
  at: string;
  input: { kind: "digits"; length: number } | { kind: "text"; placeholder: string };
  solved?: { by: string; value: string; t: number };
}

export interface MailItem extends BaseItem {
  kind: "mail";
  from: string;
  fromAddr: string;
  subject: string;
  at: string;
  body: string[];
  att?: Attachment[];
  signature?: string;
}

export interface StoryFrame {
  media: string;
  caption?: string;
  sticker?: string;
}

export interface StoryItem extends BaseItem {
  kind: "story";
  account: string;
  at: string;
  frames: StoryFrame[];
}

export interface PostItem extends BaseItem {
  kind: "post";
  author: string;
  group?: string;
  at: string;
  text: string;
  media?: string;
  likes: number;
  commentsCount: number;
  comments: PostComment[];
  // ——— [A2 Social] champs optionnels (Instagrim / Facebouc)
  /** Appli où s’affiche la publication (défaut : facebouc). */
  app?: "facebouc" | "instagrim";
  /** Compte Instagrim de l’auteur. */
  handle?: string;
  /** Diapositives supplémentaires d’un carrousel (texte sur fond coloré, ou média). */
  slides?: PostSlide[];
  location?: string;
  /** « Aimé par … » */
  likedBy?: string;
  tagged?: string[];
  /** Ordre dans le fil (plus grand = plus récent). */
  rank?: number;
  reel?: boolean;
  shares?: number;
  /** Réactions Facebouc affichées (emoji). */
  reactions?: string[];
}

export interface PostComment {
  author: string;
  text: string;
  at?: string;
  likes?: number;
  reply?: boolean;
}

export interface PostSlide {
  media?: string;
  text?: string;
  bg?: string;
  emoji?: string;
}

export interface ArticleItem extends BaseItem {
  kind: "article";
  site: string;
  section: string;
  title: string;
  date: string;
  lead?: string;
  byline?: string;
  body: string[];
  media?: string;
  mediaCaption?: string;
  url: string;
}

export interface PhotoItem extends BaseItem {
  kind: "photo";
  album: string;
  at: string;
  title: string;
  media: string;
}

export interface VideoFrame {
  media: string;
  sub?: string;
  ms: number;
}

export interface VideoItem extends BaseItem {
  kind: "video";
  album?: string;
  title: string;
  at: string;
  duration: string;
  poster: string;
  frames: VideoFrame[];
  audioOnly?: boolean;
  /** Une vraie vidéo MP4 existe (servie par /media/video:<id>) ; sinon, diaporama de frames. */
  mp4?: boolean;
}

export type DocBlock =
  | { k: "p"; text: string }
  | { k: "h"; text: string }
  | { k: "kv"; rows: [string, string][] }
  | { k: "list"; items: string[] }
  | { k: "quote"; text: string };

export interface DocItem extends BaseItem {
  kind: "doc";
  title: string;
  header: string;
  subheader?: string;
  blocks: DocBlock[];
  stamp?: string;
  signature?: string;
  /** « typewriter » seulement pour les pièces réellement tapées à la machine (PV). */
  face?: "official" | "typewriter" | "medical";
}

export interface NoteItem extends BaseItem {
  kind: "note";
  title: string;
  at: string;
  body: string[];
  /** [A3] dossier Notes (« Notes » par défaut), note épinglée. */
  folder?: string;
  pinned?: boolean;
}

export interface WifiItem extends BaseItem {
  kind: "wifi";
  where: string;
  networks: { name: string; locked: boolean; strength: 1 | 2 | 3 }[];
}

export interface GpsItem extends BaseItem {
  kind: "gps";
  from: string;
  departure: string;
  duration: string;
  arrival: string;
  note: string;
}

export interface HealthItem extends BaseItem {
  kind: "health";
  /** Pas d’hier (vendredi 27). */
  yesterday: number;
  /** Pas par heure d’hier (compatibilité : voir `byHour`). */
  hours: { h: string; steps: number }[];
  /** Tendance, phrase sobre façon iOS. */
  comment: string;
  /** Historique jour par jour (date AAAA-MM-JJ), du plus ancien au plus récent. */
  days?: { date: string; steps: number; km?: number; floors?: number; note?: string }[];
  /** Pas par heure pour certains jours (clé : date AAAA-MM-JJ) ; null = aucune donnée. Jamais à la minute. */
  byHour?: Record<string, { h: string; steps: number | null }[]>;
  /** Autres mesures du résumé (sommeil, fréquence cardiaque, caféine…). */
  rows?: { label: string; value: string; color?: string }[];
}

export type Item =
  | MsgItem
  | RequestItem
  | MailItem
  | StoryItem
  | PostItem
  | ArticleItem
  | PhotoItem
  | VideoItem
  | DocItem
  | NoteItem
  | WifiItem
  | GpsItem
  | HealthItem
  | CalendarItem
  | WeatherItem
  | PostCommentsItem;

export interface Thread {
  id: string;
  app: "messages" | "whatsup";
  title: string;
  initials: string;
  color: string;
  group?: boolean;
  members?: string;
  /** Contact de l’annuaire (server/scenario/contacts.ts) pour un fil à deux ; absent pour un groupe ou un expéditeur. */
  contact?: string;
}

export interface EnvelopePiece {
  id: string;
  title: string;
  /** Référence vers un élément du téléphone : id d’item, « thread:… » ou « profile:… ». */
  ref: string;
  app: AppId;
  viewers: string[];
}

export interface ClientEnvelope {
  n: number;
  open: boolean;
  title?: string;
  subtitle?: string;
  openedBy?: string | null;
  openedAt?: number;
  pieces?: EnvelopePiece[];
}

export type JournalKind =
  | "join"
  | "start"
  | "discovery"
  | "code"
  | "envelope"
  | "call"
  | "lawyer"
  | "chat"
  | "hint"
  | "system"
  | "ending";

export interface JournalEntry {
  id: string;
  t: number;
  kind: JournalKind;
  by?: string | null;
  text: string;
  value?: string;
  ok?: boolean;
  link?: string;
}

export interface ChatMsg {
  id: string;
  t: number;
  by: string;
  text: string;
  react?: string;
}

export interface CallLine {
  id: string;
  who: "them" | "me" | "sys";
  text: string;
  t: number;
}

export interface ClientCall {
  id: string;
  contact: string;
  contactName: string;
  direction: "in" | "out";
  state: "ringing" | "active" | "ended";
  leaderId: string | null;
  startedAt: number;
  answeredAt?: number;
  endedAt?: number;
  endedReason?: "hangup" | "missed" | "declined" | "done";
  lines: CallLine[];
  options: { id: string; label: string }[];
  input?: { placeholder: string };
}

export interface CallLogEntry {
  id: string;
  contact: string;
  contactName: string;
  direction: "in" | "out";
  missed: boolean;
  /** Instant serveur de l’appel (0 pour l’historique d’avant la partie). */
  t: number;
  /** Date de la fiction (voir shared/fiction-date.ts) ; remplie par le serveur pour les appels de la partie. */
  at?: string;
  /** Appels regroupés (« Maman (14) »). */
  count?: number;
  /** « refusé » pour un appel entrant refusé. */
  label?: string;
}

export interface ContactPhone {
  label: "mobile" | "domicile" | "travail" | "principal";
  /** Toujours dans les plages de fiction : 06 39 98 xx xx ou 03 53 01 xx xx. */
  number: string;
}

/** Fiche de l’annuaire unique (server/scenario/contacts.ts). */
export interface Contact {
  id: string;
  /** Nom affiché, tel que Max l’a enregistré. */
  name: string;
  initials: string;
  color: string;
  /** Note de la fiche (« De garde aux urgences »). */
  subtitle: string;
  callable: boolean;
  phones: ContactPhone[];
  email?: string;
  /** Photo de contact : identifiant de média servi par /media/<id> (sinon les initiales). */
  avatar?: string;
  favorite?: boolean;
  /** Fil de conversation avec ce contact (Messages ou WhatsUp). */
  thread?: string;
  /** A un compte WhatsUp (les fixes et Mamie Josette n’en ont pas). */
  whatsup?: boolean;
  /** Alerte iOS à la place de l’appel : titre, texte. */
  unreachable?: [string, string];
}

export interface FictionNotif {
  id: string;
  t: number;
  app: AppId | "systeme";
  title: string;
  body: string;
  link: string;
  /** Les bannières « silencieuses » vont seulement dans le centre de notifications. */
  silent?: boolean;
}

export interface DepositionQuestion {
  id: string;
  q: string;
  options: { id: string; label: string }[];
}

export interface ClientDeposition {
  available: boolean;
  questions: DepositionQuestion[];
  attempts: number;
  solved: boolean;
  lastVerdict?: { t: number; kind: "fausse-fin" | "rejet"; text: string; by: string };
}

export interface ClientEnding {
  summary: string;
  epilogue: string[];
  stats: {
    durationMin: number;
    codesTried: number;
    codesWrong: number;
    hintsUsed: number;
    calls: number;
    players: number;
    discoveries: number;
  };
}

export interface LockScreenNotif {
  id: string;
  app: AppId;
  from: string;
  text: string;
  at: string;
  link?: string;
}

export interface ClientHints {
  puzzle: string;
  label: string;
  given: number;
  max: number;
  messages: string[];
}

export interface ClientState {
  code: string;
  version: number;
  serverNow: number;
  status: GameStatus;
  you: { id: string; name: string; color: number; initial: string };
  players: PublicPlayer[];
  startedAt: number | null;
  endedAt: number | null;
  /** Sauts de l’horloge de la fiction (audience à 9:00, fin à 10:00). Voir shared/clock.ts. */
  clock: ClockJump[];
  timeScale: number;
  phoneUnlocked: boolean;
  unlockedBy: string | null;
  unlockedAt: number | null;
  lockScreen: { notifications: LockScreenNotif[]; hints: string[] };
  envelopes: ClientEnvelope[];
  deposition: ClientDeposition;
  items: Record<string, Item>;
  threads: Thread[];
  journal: JournalEntry[];
  chat: ChatMsg[];
  call: ClientCall | null;
  callLog: CallLogEntry[];
  contacts: Contact[];
  notifications: FictionNotif[];
  hints: ClientHints | null;
  ending: ClientEnding | null;
  pushEnabled: boolean;
  /** Fils où un contact est « en train d’écrire ». */
  typing: string[];
  /** Réponses suggérées (barre QuickType) par fil : indice, choix de la déposition. */
  suggestions: Record<string, { id: string; label: string }[]>;
}

// ——— Actions envoyées au serveur ———

export type ClientAction =
  | { type: "start" }
  | { type: "unlock"; code: string }
  | { type: "answer"; request: string; value: string }
  | { type: "say"; thread: string; text: string; choice?: string }
  | { type: "view"; ref: string }
  | { type: "chat"; text: string }
  | { type: "react"; entry: string; emoji: string }
  | { type: "hint" }
  | { type: "call"; contact: string }
  | { type: "call-answer" }
  | { type: "call-decline" }
  | { type: "call-choose"; option: string }
  | { type: "call-input"; value: string }
  | { type: "call-hangup" }
  | { type: "call-takeover" }
  | { type: "accuse"; answers: Record<string, string> }
  | { type: "search"; app: "navigateur" | "mapz" | "instagrim"; q: string }
  | { type: "profile"; handle: string }
  | { type: "leave" }
  | { type: "rename"; name: string; color: number };

export interface SearchResult {
  id: string;
  title: string;
  subtitle?: string;
  ref?: string;
  extra?: Record<string, string>;
}

export interface InstaProfile {
  handle: string;
  name?: string;
  bio: string;
  followers: number;
  followingCount: number;
  following: string[];
  verified?: boolean;
  color: string;
  posts: { media: string; caption: string; at: string }[];
  stories: { media: string; caption: string; at: string }[];
}

export type ActionResult =
  | { ok: true; data?: unknown }
  | { ok: false; error: string; message: string };

// ——— [A2 Social] Suite des commentaires d’une publication (livrée avec elle).
export interface PostCommentsItem extends BaseItem {
  kind: "comments";
  post: string;
  comments: PostComment[];
}

// ——— [A3 Système iOS] Agenda et météo du téléphone (contenu : extra/system.ts).
export interface CalendarItem extends BaseItem {
  kind: "calendar";
  /** date au format AAAA-MM-JJ */
  events: { id: string; date: string; time?: string; title: string; place?: string; color?: string; note?: string }[];
}

export interface WeatherItem extends BaseItem {
  kind: "weather";
  city: string;
  now: number;
  min: number;
  max: number;
  sky: string;
  quip: string;
  hours: { h: string; t: number; sky: "pluie" | "averse" | "nuage" | "orage" | "lune" }[];
  days: { d: string; min: number; max: number; sky: "pluie" | "averse" | "nuage" | "orage" | "lune"; rain: number }[];
  cards: { title: string; value: string; note: string }[];
}
