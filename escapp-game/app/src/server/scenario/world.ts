import "server-only";
import type { AppId, Contact, InstaProfile, LockScreenNotif, Thread } from "@/shared/types";
import { DIRECTORY, publicContact } from "./contacts";

// ——— Conversations
// Phase 2, communication (audit 02 §6, bible §6.1) : `sms` = bulles vertes sans accusé de
// lecture ; `noReply` = expéditeur alphanumérique ; `filter` et `unknown` = filtres iOS ;
// `pinned`, `muted`, `archived` = état des listes. Le fil de Gaëtan reste vide jusqu’à
// l’enveloppe 6 (document : « pour la première fois »).
const SENDER = "#8e8e93";
export const THREADS: Thread[] = [
  // ——— Messages
  { id: "t-avocat", app: "messages", title: "Maître Lacombe-Fontaine", initials: "HL", color: "#6e6e73", contact: "avocat", sms: true },
  { id: "t-maman", app: "messages", title: "Maman 🙏", initials: "M", color: "#cc79a7", contact: "maman", pinned: true },
  { id: "t-josette", app: "messages", title: "Mamie Josette", initials: "J", color: "#ff9f0a", contact: "josette", pinned: true },
  { id: "t-spam", app: "messages", title: "LASAGNES-PROMO", initials: "LP", color: SENDER, sms: true, unknown: true, filter: "promotions" },
  { id: "t-yannick", app: "messages", title: "Yannick · Proxi d’en bas", initials: "YP", color: "#34c759", contact: "yannick", sms: true },
  { id: "t-martine", app: "messages", title: "Martine (maman de Jojo) 🏠", initials: "M", color: "#ff9f0a", contact: "martine", sms: true },
  { id: "t-jb", app: "messages", title: "JB (N+1) 📈", initials: "JB", color: "#0a84ff", contact: "jb" },
  { id: "t-ines", app: "messages", title: "Inès (collègue de Camille)", initials: "I", color: "#64d2ff", contact: "ines", sms: true },
  { id: "t-ex", app: "messages", title: "⚠️ NE PAS RÉPONDRE", initials: "⚠️", color: SENDER, contact: "laura" },
  { id: "t-kev", app: "messages", title: "Kev Barbier ✂️", initials: "KB", color: "#ff453a", contact: "kev", sms: true },
  { id: "t-bank", app: "messages", title: "CREDITNORD", initials: "CN", color: SENDER, sms: true, noReply: true, filter: "transactions" },
  { id: "t-op", app: "messages", title: "Orangina", initials: "O", color: SENDER, sms: true, noReply: true, filter: "transactions" },
  { id: "t-docto", app: "messages", title: "Doctoliste", initials: "D", color: SENDER, sms: true, noReply: true, filter: "transactions" },
  { id: "t-wizh", app: "messages", title: "WIZH", initials: "W", color: SENDER, sms: true, noReply: true, filter: "transactions" },
  { id: "t-ubair", app: "messages", title: "UBAIR EATS", initials: "UE", color: SENDER, sms: true, noReply: true, filter: "transactions" },
  { id: "t-garage", app: "messages", title: "DEULE AUTO", initials: "DA", color: SENDER, sms: true, noReply: true, filter: "transactions" },
  { id: "t-veto", app: "messages", title: "4PATTES", initials: "4P", color: SENDER, sms: true, noReply: true, filter: "transactions" },
  { id: "t-pharma", app: "messages", title: "PHARMABEFFROI", initials: "PB", color: SENDER, sms: true, noReply: true, filter: "transactions" },
  { id: "t-nuage", app: "messages", title: "Nuage+", initials: "N+", color: SENDER, sms: true, noReply: true, filter: "transactions" },
  { id: "t-hyper", app: "messages", title: "HYPERNORDIS", initials: "HN", color: SENDER, sms: true, noReply: true, filter: "promotions" },
  { id: "t-arnaque", app: "messages", title: "+33 6 39 98 90 41", initials: "", color: SENDER, sms: true, unknown: true, filter: "indesirables" },
  // ——— WhatsUp
  { id: "w-camille", app: "whatsup", title: "❤️ Camille", initials: "C", color: "#ff6b81", contact: "camille", pinned: true },
  { id: "w-jojo", app: "whatsup", title: "Jojo le Boss", initials: "J", color: "#ffb340", contact: "jojo", pinned: true },
  { id: "w-disco", app: "whatsup", title: "Synergie Disco Night 🕺", initials: "SD", color: "#bf5af2", group: true, members: "Kelly, Steven, Dédé et 84 autres", muted: true },
  { id: "w-synergies", app: "whatsup", title: "Les Synergies 🔥", initials: "LS", color: "#ff9f0a", group: true, members: "Kelly, Steven, vous" },
  { id: "w-gaetan", app: "whatsup", title: "Gaëtan", initials: "G", color: "#64d2ff", contact: "gaetan" },
  { id: "w-duroc", app: "whatsup", title: "Famille Duroc 🙏", initials: "FD", color: "#cc79a7", group: true, members: "Maman, Tonton Fred, Mamie Josette, vous" },
  { id: "w-delattre", app: "whatsup", title: "Famille Delattre 🌷", initials: "FD", color: "#ff6b81", group: true, members: "Danièle, Francis, Camille, Gaëtan, vous" },
  { id: "w-kelly", app: "whatsup", title: "Kelly Compta 😂", initials: "KC", color: "#ff9f0a", contact: "kelly" },
  { id: "w-steven", app: "whatsup", title: "Steven (stagiaire)", initials: "S", color: "#30d158", contact: "steven" },
  { id: "w-daniele", app: "whatsup", title: "Danièle 🌷", initials: "D", color: "#ff6b81", contact: "daniele" },
  { id: "w-rachid", app: "whatsup", title: "Rachid ex-Synergex 🌱", initials: "R", color: "#34c759", contact: "rachid" },
  { id: "w-seb", app: "whatsup", title: "Seb Five ⚽", initials: "SF", color: "#30d158", contact: "seb" },
  { id: "w-promo", app: "whatsup", title: "Promo 2017 🍻 Les Légendes", initials: "P", color: "#ffd60a", group: true, members: "Baptiste, Hugo, Clémence et 10 autres", muted: true },
  { id: "w-five", app: "whatsup", title: "Five du jeudi ⚽", initials: "5", color: "#30d158", group: true, members: "Seb et 11 autres", muted: true, archived: true },
  { id: "w-nadege", app: "whatsup", title: "Nadège · RH", initials: "N", color: "#5e5ce6", contact: "nadege", archived: true },
  { id: "w-voisins", app: "whatsup", title: "Résidence du Beffroi – Bât. B", initials: "RB", color: "#30d158", group: true, members: "Mme Khelifi, Yannick, M. Vercruysse, vous", muted: true, archived: true },
];

// ——— Contacts : l’annuaire unique vit dans ./contacts.ts (bible §11.1). Chaque fiche y est
// reliée à son fil (Thread.contact) ; Messages, WhatsUp, Téléphone et l’écran d’appel s’en servent.
export const CONTACTS: Contact[] = DIRECTORY.map((c, i) => publicContact(c, i, (id) => THREADS.find((t) => t.contact === id)?.id));

// ——— Écran de verrouillage (public : la date de naissance y est volontairement lisible)
export const LOCK_NOTIFS: LockScreenNotif[] = [
  { id: "ln-avocat", app: "messages", from: "Numéro inconnu", text: "Monsieur, je me présente : Maître Hubert Lacombe-Fontaine, votre avocat commis d’office. Votre situation me semble profondément injuste, et j’ai appris par des voies que je ne saurais dévoiler que vous aviez conservé votre téléphone. Pourriez-vous me confirmer que vous êtes bien Monsieur Maxime Duroc, né à Roubaix le 14 mars 1994 ? Veuillez agréer…", at: "7:02", link: "#/messages/t-avocat" },
  { id: "ln-maman", app: "telephone", from: "Maman 🙏 (14 appels manqués)", text: "« Mon loulou t’es où 😱🙏 »", at: "6:58", link: "#/telephone" },
  { id: "ln-camille", app: "whatsup", from: "❤️ Camille", text: "« T’es rentré ? Réponds stp »", at: "2:14", link: "#/whatsup/w-camille" },
  { id: "ln-jojo", app: "whatsup", from: "Jojo le Boss", text: "« Frérot j’ai trouvé l’amour 😍😍😍 »", at: "6:40", link: "#/whatsup/w-jojo" },
];

// ——— Enveloppes
export interface EnvelopeDef {
  n: number;
  title: string;
  subtitle: string;
  pieces: { id: string; title: string; ref: string; app: AppId }[];
}

export const ENVELOPES: EnvelopeDef[] = [
  {
    n: 1, title: "« C’est peut-être moi »", subtitle: "Ce que la police a contre vous.",
    pieces: [
      { id: "p1-lettre", title: "La lettre de licenciement", ref: "mail-licenciement", app: "gmaille" },
      { id: "p1-story", title: "La story « Le gars est complètement fou »", ref: "story-fou", app: "instagrim" },
      { id: "p1-video", title: "La vidéo du discours, au micro", ref: "vid-micro", app: "whatsup" },
      { id: "p1-objets", title: "Les objets saisis sur vous", ref: "doc-objets", app: "gmaille" },
      { id: "p1-main", title: "L’adresse écrite sur votre main", ref: "ph-main", app: "gmaille" },
      { id: "p1-pv", title: "Le PV d’interpellation", ref: "doc-pv", app: "gmaille" },
      { id: "p1-temoin", title: "Le témoignage de la femme du PDG", ref: "doc-temoignage", app: "gmaille" },
      { id: "p1-camille", title: "La conversation avec Camille", ref: "thread:w-camille", app: "whatsup" },
      { id: "p1-flyer", title: "Le flyer de la soirée", ref: "ph-flyer", app: "whatsup" },
    ],
  },
  {
    n: 2, title: "« C’est une voiture »", subtitle: "Le rapport du légiste change tout. Ou presque.",
    pieces: [
      { id: "p2-legiste", title: "Le rapport du légiste", ref: "doc-legiste", app: "gmaille" },
      { id: "p2-suv", title: "La photo de la voiture", ref: "ph-suv-police", app: "gmaille" },
      { id: "p2-portail", title: "La photo du portail défoncé", ref: "ph-portail", app: "gmaille" },
      { id: "p2-pv", title: "Le PV de la police", ref: "doc-pv-police", app: "gmaille" },
      { id: "p2-avocat", title: "Le message de l’avocat", ref: "thread:t-avocat", app: "messages" },
    ],
  },
  {
    n: 3, title: "« La veuve cache quelque chose »", subtitle: "Des empreintes. Et pas les vôtres.",
    pieces: [
      { id: "p3-empreintes", title: "Le relevé d’empreintes", ref: "doc-empreintes", app: "gmaille" },
      { id: "p3-couloir", title: "La story de 21 h 31", ref: "story-couloir", app: "instagrim" },
      { id: "p3-gerard", title: "Le post « Voisins vigilants »", ref: "fb-gerard", app: "facebouc" },
      { id: "p3-wifi", title: "Les réseaux Wi-Fi captés", ref: "wifi", app: "reglages" },
      { id: "p3-batte", title: "Un vieil article", ref: "art-batte", app: "navigateur" },
    ],
  },
  {
    n: 4, title: "« Le fils et la mafia »", subtitle: "La carte grise du SUV.",
    pieces: [
      { id: "p4-cartegrise", title: "La carte grise du SUV", ref: "doc-cartegrise", app: "messages" },
      { id: "p4-rec", title: "L’enregistrement de 22 h", ref: "vid-rec22", app: "galerie" },
      { id: "p4-article", title: "L’article envoyé par Maman", ref: "art-burger", app: "navigateur" },
      { id: "p4-enzo", title: "Le compte d’Enzo", ref: "profile:enzo.vanderbeck", app: "instagrim" },
    ],
  },
  {
    n: 5, title: "« Qui conduisait ? »", subtitle: "La photo du radar.",
    pieces: [
      { id: "p5-radar", title: "La photo du radar", ref: "ph-radar-flou", app: "messages" },
      { id: "p5-hopital", title: "Le dossier de l’hôpital", ref: "doc-hopital", app: "messages" },
      { id: "p5-dede", title: "Le message de Dédé", ref: "thread:w-disco", app: "whatsup" },
    ],
  },
  {
    n: 6, title: "La vérité", subtitle: "Tout s’éclaire.",
    pieces: [
      { id: "p6-radar", title: "La photo du radar défloutée", ref: "ph-radar-net", app: "whatsup" },
      { id: "p6-expertise", title: "L’expertise du SUV", ref: "doc-expertise", app: "messages" },
      { id: "p6-camille", title: "Le message de Camille", ref: "thread:w-camille", app: "whatsup" },
      { id: "p6-mariage", title: "La photo du mariage", ref: "ph-mariage", app: "galerie" },
      { id: "p6-flyer", title: "Le flyer, relu", ref: "ph-flyer", app: "galerie" },
    ],
  },
];

// ——— Énigmes : réponses réservées au serveur
export interface PuzzleDef {
  id: string;
  label: string;
  /** Réponses déjà normalisées (voir shared/normalize). */
  answers: string[];
  normalizer: "code" | "address" | "time";
  hints: [string, string, string];
}

export const PUZZLES: Record<string, PuzzleDef> = {
  phone: {
    id: "phone", label: "Déverrouiller le téléphone", answers: ["140394"], normalizer: "code",
    hints: [
      "Les notifications en disent parfois plus qu’on ne croit.",
      "Relisez mon premier message : je vous y demande une confirmation.",
      "Votre date de naissance, en 6 chiffres : JJMMAA.",
    ],
  },
  env2: {
    id: "env2", label: "L’heure d’arrivée chez le PDG", answers: ["0135"], normalizer: "time",
    hints: [
      "Votre téléphone sait où vous étiez.",
      "Une story donne l’heure de votre départ, le GPS la durée du trajet.",
      "0 h 30 plus 1 h 05.",
    ],
  },
  env3: {
    id: "env3", label: "La plaque du SUV", answers: ["GZ777LB"], normalizer: "code",
    hints: [
      "Cette voiture jaune ne vous rappelle rien ?",
      "Les stories de votre collègue Kelly sont très instructives.",
      "La story du parking, à 0 h 28 : la plaque est lisible.",
    ],
  },
  video: {
    id: "video", label: "La vidéo du voisin", answers: ["DINGDONGCAM14"], normalizer: "code",
    hints: [
      "Un voisin a peut-être tout vu.",
      "Ce monsieur parle d’une marque de caméra. Votre ami informaticien saura quoi en faire.",
      "Les réseaux Wi-Fi captés par votre téléphone : cherchez la marque, puis appelez Jojo.",
    ],
  },
  env4: {
    id: "env4", label: "Le propriétaire du SUV", answers: ["ENZOVANDERBECK", "VANDERBECKENZO"], normalizer: "code",
    hints: [
      "Qui se cache derrière @labestia ?",
      "Cherchez ce compte dans Instagrim, et regardez qui il suit.",
      "Le nom de famille vous est familier : il est sur votre lettre de licenciement.",
    ],
  },
  env5: {
    id: "env5", label: "L’adresse du radar", answers: ["212BOULEVARDFOCH", "212FOCH"], normalizer: "address",
    hints: [
      "Votre mère vous a envoyé quelque chose d’utile, pour une fois.",
      "Ce fast-food a une adresse.",
      "Cherchez le Burger Titan dans Mapz.",
    ],
  },
  env6: {
    id: "env6", label: "Le visage du conducteur", answers: ["GAETAN", "GAETANDELATTRE", "DELATTREGAETAN"], normalizer: "code",
    hints: [
      "Ce prénom, Julie, vous l’avez déjà lu quelque part.",
      "Relisez vos tout premiers messages de la soirée.",
      "Le message de Camille à 19 h 20. Qui est le mari de Julie ? Donnez son prénom à Jojo.",
    ],
  },
};

export const PUZZLE_ORDER = ["phone", "env2", "env3", "video", "env4", "env5", "env6"] as const;

// ——— Déposition (accusation finale) : bonnes réponses réservées au serveur
export const DEPOSITION = {
  questions: [
    {
      id: "volant", q: "Qui était au volant ?",
      options: [
        { id: "gaetan", label: "Gaëtan Delattre" },
        { id: "veuve", label: "Marie-Christine Vanderbeck" },
        { id: "enzo", label: "Enzo Vanderbeck" },
        { id: "corleoni", label: "La famille Corleoni" },
        { id: "moi", label: "Moi-même" },
      ],
    },
    {
      id: "mobile", q: "Pourquoi ? (le mobile)",
      options: [
        { id: "julie", label: "Julie, sa femme, était la maîtresse du PDG" },
        { id: "heritage", label: "Il voulait l’héritage du PDG" },
        { id: "dette", label: "Il devait de l’argent aux Corleoni" },
        { id: "licenciement", label: "Il venait d’être licencié par le PDG" },
      ],
    },
    {
      id: "cause", q: "Comment le PDG est-il mort ?",
      options: [
        { id: "frein", label: "Un accident : le frein à main oublié" },
        { id: "batte", label: "Un coup de batte" },
        { id: "volontaire", label: "Écrasé volontairement" },
        { id: "lasagnes", label: "Empoisonné aux lasagnes" },
      ],
    },
    {
      id: "presence", q: "Pourquoi étiez-vous sur place ?",
      options: [
        { id: "parler", label: "J’y allais pour lui parler, et je suis arrivé après sa mort" },
        { id: "tuer", label: "J’y allais pour le tuer" },
        { id: "gps", label: "Mon GPS m’a perdu, j’allais au Burger Titan" },
        { id: "rien", label: "Je ne m’en souviens pas" },
      ],
    },
  ],
  answers: { volant: "gaetan", mobile: "julie", cause: "frein", presence: "parler" } as Record<string, string>,
  falseEndings: {
    veuve: "Madame Vanderbeck porte plainte pour diffamation. Elle a gardé la batte.",
    enzo: "Enzo publie une story « jsuis innocent 😭 » vue 2 millions de fois. Vous êtes annulé sur Internet.",
    corleoni: "Don Totò vous fait livrer un tiramisu en cellule, avec un mot : « Sans rancune. » Vous ne le mangez pas.",
    moi: "Le commandant Morel vous remercie chaleureusement. Il pourra jouer au golf dimanche.",
  } as Record<string, string>,
  summary: "Gaëtan était au volant. Julie, sa femme, était la maîtresse du PDG. Il a oublié le frein à main : c’est un accident. Max est libre.",
  reject: "Le procureur va me démolir avec ça. Reprenons.",
  epilogue: [
    "Synergex propose à Max de le réengager. Il refuse.",
    "Jojo et Bruno ouvrent ensemble un food-truck disco, « La Montagne qui danse ».",
    "Enzo rentre de l’hôpital et lance un podcast sur sa « renaissance ».",
    "Camille et Max se retrouvent. Elle lui dit : « La prochaine fois, c’est toi qui gardes le chat. »",
    "Dernier message de l’avocat : « Ce fut un honneur. Montesquieu vous salue. Veuillez agréer… »",
  ],
};

// ——— Instagrim : comptes consultables (servis à la demande, jamais en bloc)
export interface ProfileDef extends InstaProfile {
  /** Condition de découverte : drapeau requis pour que la recherche le trouve. */
  requires?: string;
}

export const PROFILES: ProfileDef[] = [
  {
    handle: "kelly.compta", name: "Kelly 💅", bio: "Compta le jour, stories la nuit 😂😂", followers: 812, followingCount: 1204, following: ["steven.stagiaire", "synergex_officiel"], color: "#ff9f0a",
    posts: [{ media: "selfie-tablier", caption: "Spotted : Max et ses potes en tablier 😂😂", at: "Hier" }], stories: [],
  },
  {
    handle: "steven.stagiaire", name: "Steven | Growth Mindset 🚀", bio: "Stagiaire @Synergex. Je filme tout pour le LinkedIn.", followers: 96, followingCount: 2003, following: ["kelly.compta", "synergex_officiel"], color: "#30d158",
    posts: [{ media: "buffet", caption: "Networking & lasagnes 🤌", at: "Hier" }], stories: [],
  },
  {
    handle: "synergex_officiel", name: "Synergex", bio: "Ensemble, au-delà du possible.", followers: 1310, followingCount: 0, following: [], verified: true, color: "#0a6cff",
    posts: [{ media: "golf", caption: "Golf caritatif ⛳ Au-delà du par.", at: "Il y a 3 sem." }], stories: [],
  },
  {
    handle: "lafamiglia.corleoni", name: "La Famiglia Corleoni", bio: "Traiteur depuis 1987 🤌 Lasagnes à la façon de Nonna. Rien d’autre.", followers: 4021, followingCount: 3, following: ["labestia", "burgertitan.valmont"], color: "#d70015",
    posts: [{ media: "buffet", caption: "Ce soir on régale Synergex 🍝", at: "Hier" }, { media: "rodeo", caption: "Les voitures du personnel. Rien à voir.", at: "Il y a 2 sem." }], stories: [],
  },
  {
    handle: "burgertitan.valmont", name: "Burger Titan Valmont 🍔", bio: "Le plus grand burger du Nord (6 m, sur le toit). Ouvert jusqu’à 4 h.", followers: 2890, followingCount: 12, following: [], color: "#ff453a",
    posts: [{ media: "burger-titan", caption: "Notre statue a survécu à une nouvelle nuit. Pas notre feu rouge.", at: "Aujourd’hui" }], stories: [],
  },
  {
    handle: "labestia", bio: "🟡🟣 Elle rugit. Elle brille. Elle ne s’arrête pas aux feux.", followers: 17, followingCount: 5, following: ["lafamiglia.corleoni", "enzo.vanderbeck", "marzetti_officiel", "chicharoyale.valmont", "burgertitan.valmont"], color: "#ffd60a",
    posts: [
      { media: "bestia-1", caption: "La Bestia au repos 😴", at: "Il y a 3 j" },
      { media: "bestia-2", caption: "Jaune. Violet. Légendaire.", at: "Il y a 1 sem." },
      { media: "bestia-3", caption: "Elle a un prénom. Elle a un compte. Elle a plus d’abonnés que toi (non).", at: "Il y a 2 sem." },
    ],
    stories: [],
    requires: "videoHacked",
  },
  {
    handle: "enzo.vanderbeck", name: "Enzo Vanderbeck", bio: "Entrepreneur. Visionnaire. Enzo parle d’Enzo. 🦁 CEO @chicharoyale.valmont", followers: 212, followingCount: 640, following: ["labestia", "lafamiglia.corleoni", "chicharoyale.valmont"], color: "#bf5af2",
    posts: [
      { media: "enzo-anniv", caption: "Merci papa pour le cadeau 🚗💛💜", at: "Il y a 8 mois" },
      { media: "enzo-famiglia", caption: "La famille c’est sacré 👌🇮🇹 (avec Don Totò et Luca)", at: "Il y a 2 mois" },
      { media: "enzo-nft", caption: "Mon NFT de chat vaut 0,003 €. Enzo croit en Enzo.", at: "Il y a 1 an" },
      { media: "enzo-chicha", caption: "Ouverture du Chicha Royale 💨 Le bar le plus royal du Nord", at: "Il y a 6 mois" },
      { media: "enzo-jetski", caption: "Location de jet-skis à Valmont. (Il n’y a pas de mer à Valmont.)", at: "Il y a 4 mois" },
    ],
    stories: [{ media: "enzo-story", caption: "Je dors dans la Bestia, trop de bonbons 😵", at: "0:15" }],
    requires: "labestiaSeen",
  },
  {
    handle: "jojo_h4ck", name: "Jojo 💻🕺", bio: "Je pirate tout sauf les cœurs (sauf un) 😍", followers: 58, followingCount: 31, following: ["le_maxou"], color: "#ffb340",
    posts: [{ media: "jm-bruno", caption: "Elle ❤️", at: "Hier" }], stories: [],
  },
  {
    handle: "le_maxou", name: "Max", bio: "Chargé de synergie transverse junior. Ou plus.", followers: 143, followingCount: 211, following: ["jojo_h4ck", "kelly.compta"], color: "#56b4e9",
    posts: [{ media: "biscotte-1", caption: "Le chat de ma copine me méprise", at: "Il y a 2 sem." }], stories: [],
  },
];

// ——— Mapz : lieux (recherche côté serveur)
export interface PlaceDef {
  id: string;
  name: string;
  category: string;
  address: string;
  keywords: string[];
  x: number;
  y: number;
}

export const PLACES: PlaceDef[] = [
  { id: "burger", name: "Burger Titan", category: "Fast-food · Ouvert jusqu’à 4 h", address: "212 boulevard Foch, Valmont-sur-Deûle", keywords: ["burger", "titan", "fast", "food", "fastfood", "restaurant", "manger", "radar", "carrefour", "mcdo"], x: 58, y: 40 },
  { id: "colombiere", name: "Domaine de la Colombière", category: "Château · Événements", address: "Route de la Colombière, Valmont-sur-Deûle", keywords: ["colombiere", "domaine", "chateau", "afterwork", "soiree", "fete"], x: 14, y: 72 },
  { id: "magnolias", name: "15 allée des Magnolias", category: "Adresse", address: "15 allée des Magnolias, Valmont-sur-Deûle", keywords: ["magnolias", "allee", "vanderbeck", "pdg", "maison", "15"], x: 82, y: 22 },
  { id: "commissariat", name: "Commissariat central de Valmont", category: "Police · Machine à café en panne depuis 2019", address: "1 place de la République, Valmont-sur-Deûle", keywords: ["commissariat", "police", "cellule", "garde"], x: 44, y: 55 },
  { id: "chu", name: "CHU de Valmont – Urgences", category: "Hôpital", address: "Avenue Pasteur, Valmont-sur-Deûle", keywords: ["chu", "hopital", "urgences", "camille"], x: 66, y: 64 },
  { id: "synergie", name: "Tour Synergie (Synergex)", category: "Bureaux", address: "Parvis de la Synergie, Valmont-sur-Deûle", keywords: ["synergex", "tour", "synergie", "bureau", "travail"], x: 30, y: 30 },
  { id: "famiglia", name: "La Famiglia Corleoni", category: "Traiteur italien · depuis 1987", address: "8 rue des Oliviers, Valmont-sur-Deûle", keywords: ["famiglia", "corleoni", "traiteur", "lasagnes", "italien", "mafia"], x: 24, y: 48 },
  { id: "golf", name: "Golf de Valmont", category: "Golf · Bar du club", address: "Chemin des Greens, Valmont-sur-Deûle", keywords: ["golf", "bar", "club"], x: 88, y: 60 },
  { id: "chicha", name: "Chicha Royale", category: "Bar à chicha · Fermé définitivement", address: "3 rue du Commerce, Valmont-sur-Deûle", keywords: ["chicha", "royale", "bar"], x: 50, y: 18 },
  { id: "levain", name: "Au Levain de Valmont", category: "Boulangerie · ouvert le dimanche", address: "4 rue du Marché, Valmont-sur-Deûle", keywords: ["boulangerie", "levain", "pain", "marche"], x: 38, y: 72 },
  { id: "tram", name: "Tram · station République", category: "Ligne A · ralentie le dimanche", address: "Place de la République, Valmont-sur-Deûle", keywords: ["tram", "ligne", "republique", "mobilite"], x: 46, y: 42 },
  { id: "veto", name: "Clinique des 4 pattes", category: "Vétérinaire · garde le dimanche", address: "18 rue Pasteur, Valmont-sur-Deûle", keywords: ["veterinaire", "veto", "chat", "biscotte", "garde"], x: 72, y: 46 },
];

// ——— Navigateur : articles toujours trouvables par la recherche (hors pièces d’enveloppe)
export const ALWAYS_SEARCHABLE_ARTICLES = ["art-synergex", "art-cafe", "art-dingdong", "art-horoscope", "art-rodeo", "art-tram", "art-levain", "art-meteo", "art-self", "art-veto"];

export const ARTICLE_KEYWORDS: Record<string, string[]> = {
  "art-rodeo": ["rodeo", "suv", "jaune", "violet", "mafia", "corleoni", "voiture", "famiglia"],
  "art-synergex": ["synergex", "enquete", "comptes", "vanderbeck", "pdg", "entreprise", "synergie"],
  "art-cafe": ["cafe", "47", "mourir", "sante"],
  "art-dingdong": ["dingdong", "camera", "cam", "sonnette", "wifi", "video"],
  "art-horoscope": ["horoscope", "poissons", "astro"],
  "art-batte": ["softball", "batte", "hennequin", "marie", "christine", "vanderbeck", "1989"],
  "art-burger": ["burger", "titan", "saute", "suv", "jeune", "feu"],
  "art-final": ["vanderbeck", "tribunal", "affaire", "duroc"],
  "art-tram": ["tram", "horaires", "ligne", "mobilite", "dimanche", "republique"],
  "art-levain": ["boulangerie", "levain", "pain", "dimanche", "ouverte"],
  "art-meteo": ["meteo", "pluie", "vent", "temps", "soir"],
  "art-self": ["self", "menu", "cantine", "frites", "vendredi"],
  "art-veto": ["veterinaire", "veto", "garde", "chat", "biscotte", "pattes"],
};

export const BROWSER_HISTORY = [
  "comment se faire virer avec dignité",
  "synergie transverse définition",
  "peut-on mourir de 47 cafés",
  "Facebouc",
  "chemise à paillettes taille L livraison 2 h",
  "horaires tram valmont",
  "boulangerie ouverte dimanche",
  "météo valmont ce soir",
  "menu du self vendredi",
  "vétérinaire de garde",
];

// ——— Conversation avec l’avocat (réponses par SMS, sans formulaire) [Proposition]
export const LAWYER = {
  wrong: [
    "Je crains que cela ne corresponde à rien dans le dossier, Monsieur Duroc.",
    "Hum. Le juge me rirait au nez. Vérifiez vos sources, je vous prie.",
    "Ce n’est pas ce que j’attendais. Relisez ma demande, posément.",
    "Montesquieu, mon chat, vient de lever un sourcil. Ce n’est jamais bon signe.",
    "Je ne peux rien réclamer avec cela. Fouillez encore votre téléphone.",
  ],
  ack: {
    env2: "Parfait. Je réclame le rapport du légiste sur-le-champ. Ne bougez pas. (Je sais, vous ne pouvez pas.)",
    env3: "Excellent. Je transmets la plaque au parquet. Même le commandant Morel devra s’y plier.",
    env4: "Un nom, enfin. Je demande la carte grise à la préfecture. Ils adorent mes courriers.",
    env5: "Le carrefour du radar, parfait. Je réclame la photo. Les radars, eux, n’oublient rien.",
  } as Record<string, string>,
  idle: [
    "Je prends bonne note. Fouillez votre téléphone, je vous écrirai dès que j’aurai besoin de vous. Veuillez agréer…",
    "Monsieur Duroc, je suis en audience. Je vous lis entre deux objections.",
    "Message reçu. Montesquieu le relit par-dessus mon épaule.",
  ],
  hintAsk: "💡 Un indice, Maître ?",
  hintNone: "Vous avez tout ce qu’il faut, Monsieur Duroc. Faites-moi confiance, et faites-vous confiance.",
  hintWait: "Patience : je travaille encore sur le dossier. Je vous écris très vite.",
  depositionIntro: "Le juge vous entend. Répondez-moi question par question, je lui transmettrai mot pour mot.",
  questionPrefix: (i: number) => `Question ${i + 1} sur 4. `,
  restart: "Reprenons depuis le début, voulez-vous ?",
};

/** Libellé « dans la fiction » de ce que débloque chaque enveloppe (journal). */
export const ENVELOPE_GOT: Record<number, string> = {
  1: "les pièces de la police",
  2: "le rapport du légiste",
  3: "le relevé d’empreintes",
  4: "la carte grise du SUV",
  5: "la photo du radar",
  6: "la photo du radar défloutée",
};

// ——— Réponses automatiques quand on écrit à un contact (pas d’énigme) [Proposition]
export const AUTOREPLY: Record<string, { from: string; lines: string[] } | null> = {
  "t-maman": { from: "Maman", lines: ["Mon loulou !!! 🙏🙏", "Tu manges bien au moins ?", "J’ai allumé un autre cierge 🙏", "Je t’appelle ce soir. Ou maintenant. Ou les deux."] },
  "t-spam": { from: "LASAGNES-PROMO", lines: ["STOP enregistré. Vous avez gagné un an de STOP 🎉"] },
  "w-camille": { from: "Camille", lines: ["Je suis en pleine garde, je te lis dès que je peux ❤️", "Vu. (Je suis avec un patient qui a avalé une télécommande.)"] },
  "w-jojo": { from: "Jojo", lines: ["Appelle-moi frérot, j’écris avec un doigt, j’ai Bruno sur l’autre bras 😍", "Frérot appelle, les messages c’est pour les vieux 📞"] },
  "w-disco": { from: "Kelly", lines: ["😂😂", "Max est vivant ?? 😂😂😂"] },
  "w-synergies": { from: "Steven", lines: ["Je peux mettre ton message sur LinkedIn ?", "Kelly dit 😂"] },
  "w-gaetan": null,
  // Phase 2, communication [Proposition] : le reste du répertoire répond aussi, sans rien sur l’enquête.
  "t-josette": { from: "Mamie Josette", lines: ["QUI EST CE ?", "MAXIME ? TU VIENS DEMAIN ? LE CAKE EST FAIT. BISOUS. MAMIE."] },
  "t-yannick": { from: "Yannick", lines: ["Je vous lis entre deux clients. Votre mère a encore sonné.", "Bien reçu. Le gratin, lui, attend toujours au frais."] },
  "t-martine": { from: "Martine", lines: ["Maxime tu as des nouvelles de Jordan ? Bises", "Je note. Dis-lui de rentrer. Bises"] },
  "t-jb": { from: "JB", lines: ["Je suis en comité. On se fait un quick call plus tard ?", "Bien noté. C’est un sujet."] },
  "t-ex": { from: "Laura", lines: ["Oh ! Coucou toi 🙂 Ça fait longtemps !"] },
  "w-duroc": { from: "Maman", lines: ["Mon loulou !!! 🙏🙏", "Dimanche 11 h chez Mamie, n’oublie pas 🙏 Tu manges bien au moins ?"] },
  "w-kelly": { from: "Kelly", lines: ["😂😂😂", "Max t’es vivant ?? 😂😂"] },
  "w-steven": { from: "Steven", lines: ["Top ! Je peux le partager sur LinkedOut ? 🚀", "Agree ? 🚀"] },
  "w-daniele": { from: "Danièle", lines: ["Je pense bien à toi Max ❤️", "Camille m’a dit de ne pas te déranger. Je te fais des bisous quand même 🌷"] },
  "w-rachid": { from: "Rachid", lines: ["Courage frère. Ici les poireaux te saluent 🌱"] },
  "w-seb": { from: "Seb", lines: ["Ça veut dire que t’es chaud jeudi ?"] },
  "w-nadege": { from: "Nadège", lines: ["Je ne traite plus les demandes par WhatsUp. Merci de passer par le portail RH."] },
};
