// Types partagés entre le serveur et le navigateur.
// Tout ce qui est ici décrit la « projection » : ce qu’un appareil a le droit de voir.
// Les réponses des énigmes, les aides non demandées et le contenu des enveloppes fermées
// n’apparaissent jamais dans ces types : ils vivent dans src/server/scenario (server-only).

import type { ClockJump } from "./clock";
import type { PersoItem } from "./perso";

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
  /** Message vocal : le fichier est servi par /media/audio:<id du message>.
   * `offline` (phase 2, communication) : fichier jamais téléchargé sur ce jPhone (stockage saturé). */
  voice?: { duration: string; transcript: string; offline?: boolean };
  // ——— Champs facultatifs prévus pour la phase 2 (audit 02, P1-2), tous rétrocompatibles.
  /** Non lu au déverrouillage (nuit passée sans toucher au téléphone). */
  unread?: boolean;
  /** Réactions d’autrui, visibles sur la bulle. */
  reactions?: { emoji: string; from: string }[];
  /** Id du message cité (bloc de citation au-dessus du texte). */
  replyTo?: string;
  /** « Vous avez supprimé ce message » / « Ce message a été supprimé ». */
  deleted?: "me" | "them";
  /** Ligne système de groupe (« Kelly vous a ajouté »). */
  system?: string;
  /** Aperçu de lien ; `media` doit être servi par allowedMedia (engine.ts). */
  link?: { url: string; site: string; title: string; desc?: string; media?: string };
  /** « Transféré » (1) / « Transféré plusieurs fois » (5). */
  forwarded?: 1 | 5;
  edited?: boolean;
  /** Bulle d’appel WhatsUp. */
  call?: { video?: boolean; missed?: boolean; dur?: string };
  poll?: { q: string; options: { label: string; votes: number; mine?: boolean }[] };
  /** Emoji seul, en grand. */
  big?: boolean;
  /** « Non distribué » (point d’exclamation rouge). */
  failed?: boolean;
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
  // ——— Phase 2 (audit 02, P1-16 à P1-19), facultatif.
  read?: boolean;
  box?: "inbox" | "sent" | "drafts" | "trash" | "spam";
  to?: string;
  labels?: string[];
  /** Échanges précédents du fil (repliés). */
  thread?: { from: string; fromAddr: string; at: string; body: string[] }[];
  layout?: "plain" | "newsletter" | "receipt" | "invite" | "notif";
  // ——— Phase 2, communication : mails HTML (rendus par gmaille.tsx), facultatif.
  /** Bandeau de marque d’un mail HTML (couleur, mot-logo en texte). */
  brand?: { name: string; color: string; fg?: string; mark?: string };
  /** Corps mis en page (remplace `body` à l’écran ; `body` sert à l’aperçu et à la recherche). */
  blocks?: MailBlock[];
  /** Pièces jointes de décor (nom et poids), sans contenu à ouvrir. */
  files?: { name: string; size: string }[];
  cc?: string;
}

/** Bloc d’un mail HTML (phase 2, communication). */
export type MailBlock =
  | { k: "hero"; title: string; sub?: string; bg?: string; fg?: string; emoji?: string; media?: string }
  | { k: "h"; text: string }
  | { k: "p"; text: string }
  | { k: "small"; text: string }
  | { k: "btn"; label: string; color?: string }
  | { k: "kv"; rows: [string, string][] }
  | { k: "items"; items: { name: string; detail?: string; price: string; emoji?: string }[]; total?: [string, string] }
  | { k: "event"; title: string; date: string; time?: string; place?: string; rsvp?: "oui" | "non" | "peut-être" }
  | { k: "card"; initials: string; color: string; title: string; text: string; media?: string }
  | { k: "code"; text: string }
  | { k: "quote"; text: string; from?: string }
  | { k: "list"; items: string[] }
  | { k: "hr" };

export interface StoryFrame {
  media: string;
  caption?: string;
  /** Autocollant posé par l’application (ne pas l’ajouter s’il est déjà dans l’image). */
  sticker?: string;
  /** [Social 2] Story « texte sur fond » (media vide) : basculée en image à l’intégration. */
  slide?: PostSlide;
}

export interface StoryItem extends BaseItem {
  kind: "story";
  account: string;
  at: string;
  frames: StoryFrame[];
  /** Story « Amis proches » (anneau vert) — audit 04 §5.1. */
  closeFriends?: boolean;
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
  /** Photo de profil de l’auteur (id de média) — audit 04 §4.1. */
  avatar?: string;
  /** Publication sponsorisée, et son bouton d’action. */
  sponsored?: boolean;
  cta?: string;
  /** Mention de suggestion au-dessus de la publication (« Suggestion pour vous · Groupe public »). */
  suggested?: string;
  /** [Social 2] Lien partagé (carte d’aperçu Facebouc) ; `media` servi par allowedMedia. */
  share?: { url: string; site: string; title: string; media?: string; article?: string };
  /** [Social 2] Carte « Vos souvenirs » de Facebouc (« Il y a 9 ans »). */
  memory?: string;
  /** [Social 2] Événement de vie Facebouc (« En couple avec… »), affiché en carte. */
  life?: string;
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
  // ——— [Social 2] Pages web du Navigateur (audit 04 §7.2), toutes facultatives.
  /** Habillage du site (voir navigateur.tsx). */
  skin?: WebSkin;
  /** Page structurée (forum, annuaire, intranet, boutique, wiki) : remplace `body` à l’affichage. */
  blocks?: WebBlock[];
  /** Commentaires des lecteurs sous l’article. */
  comments?: { who: string; text: string; at?: string; likes?: number }[];
}

export type WebSkin = "voix" | "forum" | "wiki" | "shop" | "intranet" | "jobs" | "sante" | "tuto" | "gouv" | "resto" | "plain";

export type WebBlock =
  | { k: "h"; text: string }
  | { k: "p"; text: string }
  | { k: "post"; who: string; at: string; text: string; badge?: string; op?: boolean }
  | { k: "kv"; rows: [string, string][] }
  | { k: "list"; items: string[]; ordered?: boolean }
  | { k: "notice"; text: string; tone?: "bad" | "info" | "ok" }
  | { k: "ad"; title: string; text: string; cta?: string }
  | { k: "review"; who: string; stars: number; text: string; at?: string }
  | { k: "field"; label: string; value: string; secure?: boolean }
  | { k: "btn"; label: string; alert?: [string, string]; go?: string }
  | { k: "img"; media: string; caption?: string }
  | { k: "price"; label: string; price: string; note?: string };

export interface PhotoItem extends BaseItem {
  kind: "photo";
  album: string;
  /** Date de prise de vue (format de shared/fiction-date.ts, de préférence « 2024-09-01 15:42 »). */
  at: string;
  title: string;
  media: string;
  // ——— Phase 2 (audit 03 §4), facultatif.
  place?: string;
  cam?: "back" | "front" | "screenshot" | "saved" | "scan" | "pano";
  device?: string;
  exif?: string[];
  file?: string;
  fav?: boolean;
  /** « camille », « jojo », « biscotte »… jamais « julie » avant l’enveloppe 6. */
  people?: string[];
  tags?: string[];
  live?: string[];
  burst?: string[];
  hidden?: boolean;
  deletedDaysLeft?: number;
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
  place?: string;
  fav?: boolean;
  people?: string[];
  tags?: string[];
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
  // ——— Phase 2 (audit 03 §4), facultatif.
  locked?: boolean;
  /** Partagée avec (« Camille »). */
  shared?: string;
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
  /** Phase 2 (audit 03 §3.7) : nuits (total null = aucune donnée), fiche médicale, entraînements. */
  sleep?: { night: string; total: string | null; span?: string }[];
  medical?: { label: string; value: string }[];
  workouts?: { date: string; kind: string; detail: string }[];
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
  | PostCommentsItem
  // Applis perso (phase 2, audit 03) : types dans shared/perso.ts.
  | PersoItem;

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
  // ——— Phase 2 (audit 02, P1-2), facultatif.
  /** Bulles vertes, pas d’accusé de lecture. */
  sms?: boolean;
  /** Expéditeur alphanumérique : pas de réponse possible. */
  noReply?: boolean;
  /** Expéditeur inconnu (filtre iOS). */
  unknown?: boolean;
  filter?: "transactions" | "promotions" | "indesirables";
  muted?: boolean;
  pinned?: boolean;
  archived?: boolean;
  draft?: string;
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
  /** Phase 2 (audit 02 §4.1) : appel WhatsUp, vidéo, durée (« 4 min »). */
  app?: "phone" | "whatsup";
  video?: boolean;
  dur?: string;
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
  /** Phase 2 : fiche complète (date « AAAA-MM-JJ », adresse postale). */
  birthday?: string;
  address?: string;
  /** Phase 2, communication : société ou service, relation (« mère »). */
  company?: string;
  relation?: string;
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

/**
 * Notification d’avant la partie (historique de la nuit et de la veille, centre de
 * notifications, section « Plus tôt ») : server/scenario/extra/night.ts. Aucun secret,
 * rien qui date une action de Max entre 0:30 et 7:00.
 */
export interface NightNotif {
  id: string;
  app: AppId | "systeme";
  title: string;
  body: string;
  /** Date de la fiction (shared/fiction-date.ts) : « Hier 17:45 », « 7:02 ». */
  at: string;
  link?: string;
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
  /** Pastilles « vécues » au déverrouillage, ajoutées aux compteurs de l’accueil (SYS-32). Rien de secret. */
  initialBadges: Partial<Record<AppId, number>>;
  /** Historique de la nuit et de la veille pour le centre de notifications (SYS-50). */
  nightNotifs: NightNotif[];
  /** WhatsUp › Actus : statuts du jour des contacts, servis une fois le téléphone ouvert. */
  waStatus?: WaStatus[];
}

/** Statut WhatsUp d’un contact (texte sur fond de couleur, ou photo déjà servie). */
export interface WaStatus {
  who: string;
  color: string;
  bg: string;
  text: string;
  at: string;
  media?: string;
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
  /** [Social 2] Ouvrir une page trouvée par la recherche du Navigateur (la recherche ne livre rien). */
  | { type: "open"; app: "navigateur"; id: string }
  | { type: "profile"; handle: string }
  | { type: "leave" }
  | { type: "rename"; name: string; color: number };

export interface SearchResult {
  id: string;
  title: string;
  subtitle?: string;
  ref?: string;
  extra?: Record<string, string>;
  // ——— [Social 2] facultatif
  /** Extrait (Navigateur). */
  snippet?: string;
  /** Nature du résultat : page livrable, raccourci d’appli, résultat générique (page injoignable), annonce. */
  kind?: "page" | "app" | "generic" | "ad";
  /** Fiche Mapz détaillée (note, avis, photos, téléphone). */
  place?: PlaceDetail;
}

/** [Social 2] Fiche d’un lieu Mapz, servie par la recherche (jamais en bloc). */
export interface PlaceDetail {
  rating?: number;
  reviewsCount?: number;
  reviews?: { who: string; stars: number; text: string; at: string }[];
  photos?: string[];
  phone?: string;
  hours?: [string, string][];
  /** Page du Navigateur ouverte par « Site web ». */
  site?: string;
  glyph?: string;
  color?: string;
  note?: string;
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
  /** Photo de profil (id de média) — audit 04 §4.1. */
  avatar?: string;
  /** [Social 2] Compte privé que Max ne suit pas : seuls les compteurs s’affichent. */
  private?: boolean;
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
  /** date au format AAAA-MM-JJ ; champs facultatifs de phase 2 (audit 03 §4). */
  events: {
    id: string;
    date: string;
    time?: string;
    title: string;
    place?: string;
    color?: string;
    note?: string;
    cal?: string;
    end?: string;
    allDay?: boolean;
    status?: "declined" | "cancelled";
    recur?: string;
    organizer?: string;
    alert?: string;
  }[];
  calendars?: { id: string; name: string; color: string; shared?: string }[];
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
  /** Phase 2 (audit 03 §3.8), facultatif. */
  cities?: { name: string; now: number; sky: string }[];
  alert?: string;
  summary?: string;
  precip24h?: string;
}
