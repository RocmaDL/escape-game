import "server-only";
import type { AppId, Contact, InstaProfile, LockScreenNotif, PlaceDetail, Thread } from "@/shared/types";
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
  { id: "w-synergies", app: "whatsup", title: "Les Synergiques 🔥", initials: "LS", color: "#ff9f0a", group: true, members: "Kelly, Steven, vous" },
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
// Comme iOS : un SMS d’un numéro que Max n’a pas encore enregistré affiche le numéro (SYS-27,
// annuaire de la bible §11.1) ; les appels manqués et les SMS sont deux notifications distinctes.
// Les trois premières sont aussi la tête de la section « Plus tôt » du centre de notifications.
export const LOCK_NOTIFS: LockScreenNotif[] = [
  { id: "ln-avocat", app: "messages", from: "+33 6 39 98 00 64", text: "Êtes-vous bien Monsieur Maxime Duroc, né à Roubaix le 14 mars 1994 ? Je me présente : Maître Hubert Lacombe-Fontaine, votre avocat commis d’office. Votre situation me semble profondément injuste, et j’ai appris par des voies que je ne saurais dévoiler que vous aviez conservé votre téléphone. Veuillez agréer…", at: "7:02", link: "#/messages/t-avocat" },
  { id: "ln-maman-sms", app: "messages", from: "Maman 🙏", text: "Ta copine dit que tu es pas rentré !!! 😱😱 Réponds à ta mère", at: "6:58", link: "#/messages/t-maman" },
  { id: "ln-maman", app: "telephone", from: "Maman 🙏", text: "14 appels manqués", at: "6:58", link: "#/telephone" },
  // Coup de pouce pour le code du téléphone (bible §8.2, 6:47) : la date de naissance est dans le SMS de l’avocat.
  { id: "ln-voix-codes", app: "lavoix", from: "La Voix de Valmont", text: "Une personne sur trois utilise sa date de naissance comme code de téléphone. Les cambrioleurs disent merci.", at: "6:47", link: "#/navigateur/art-codes" },
  { id: "ln-jojo", app: "whatsup", from: "Jojo le Boss", text: "Frérot j’ai trouvé l’amour 😍😍😍", at: "6:40", link: "#/whatsup/w-jojo" },
  { id: "ln-camille", app: "whatsup", from: "❤️ Camille", text: "T’es rentré ? Réponds stp", at: "2:14", link: "#/whatsup/w-camille" },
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
      "Votre GPS sait combien de temps vous avez roulé. Reste à savoir à quelle heure vous êtes parti.",
      "Une story de la soirée donne l’heure de votre départ, le GPS la durée du trajet.",
      "0 h 30 plus 1 h 05.",
    ],
  },
  env3: {
    id: "env3", label: "La plaque du SUV", answers: ["GZ777LB"], normalizer: "code",
    hints: [
      // Blocage n° 1 du joueur à l’aveugle (audit 07) : la deuxième aide dit où chercher.
      "Cette voiture jaune, vous l’avez croisée hier soir. Vos collègues filment tout.",
      "Les stories Instagrim de vos collègues, pendant la soirée. Kelly en a publié jusque sur le parking, en fin de nuit.",
      "La story du parking de Kelly, à 0 h 28 : la plaque est à l’arrière du SUV jaune. Deux lettres, trois chiffres, deux lettres.",
    ],
  },
  video: {
    id: "video", label: "La vidéo du voisin", answers: ["DINGDONGCAM14"], normalizer: "code",
    hints: [
      // Blocage n° 2 (audit 07) : l’étape est un appel, pas une réponse à l’avocat.
      "Un voisin a peut-être tout filmé. Cette fois, je n’attends pas de réponse de votre part : il faut téléphoner à quelqu’un.",
      "Ce monsieur parle d’une marque de caméra. Appelez votre ami informaticien, il saura quoi en faire.",
      "Réglages, Wi-Fi : trouvez le réseau qui porte la marque de la caméra. Puis appelez Jojo et donnez-lui ce nom.",
    ],
  },
  env4: {
    id: "env4", label: "Le propriétaire du SUV", answers: ["ENZOVANDERBECK", "VANDERBECKENZO"], normalizer: "code",
    hints: [
      "Qui se cache derrière @labestia ? Le pseudo est collé sur la vitre arrière du SUV, dans la vidéo.",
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
      // Blocage n° 3 (audit 07) : le conducteur parle de Julie, ce n’est pas Julie.
      "À l’hôpital, c’est le conducteur qui crie « Julie ». Cherchez l’homme à qui une Julie a fait du tort.",
      "Ce prénom, Julie, vous l’avez lu hier soir, dans un message de Camille, vers 19 h.",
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
// [Social 2] Tous les comptes visibles dans le fil sont déclarés ici (audit 04 §5.1) : la
// recherche les trouve par pseudo ou par nom. Avatars « av-<slug> » (agent Médias 2) ; ceux des
// comptes verrouillés ne sont servis qu’une fois le compte disponible (engine.ts, allowedMedia).
// Les publications « vivantes » (légendes, commentaires) sont des éléments `post` (extra/social2.ts) ;
// `posts` ne garde que des clichés sans conversation.
export interface ProfileDef extends InstaProfile {
  /** Condition de découverte : drapeau requis pour que la recherche le trouve. */
  requires?: string;
}

export const PROFILES: ProfileDef[] = [
  {
    handle: "kelly.compta", name: "Kelly 💅", bio: "Compta le jour, stories la nuit 😂😂\n📍 Valmont · 🌴 Djerba 23 pour toujours", followers: 812, followingCount: 1204,
    following: ["steven.stagiaire", "synergex_officiel", "le_maxou", "comptables.en.detresse", "valmont.memes", "chats.qui.jugent"], color: "#ff9f0a", avatar: "av-kelly",
    posts: [], stories: [],
  },
  {
    handle: "steven.stagiaire", name: "Steven | Growth Mindset 🚀", bio: "Stagiaire @synergex_officiel 🚀 Ex-futur CEO. Je filme tout pour le LinkedOut. #onboarding #grind", followers: 96, followingCount: 2003,
    following: ["kelly.compta", "synergex_officiel", "le_maxou"], color: "#30d158", avatar: "av-steven",
    posts: [], stories: [],
  },
  {
    handle: "synergex_officiel", name: "Synergex", bio: "Ensemble, au-delà du possible. 💙\nLeader européen de la transformation transverse.\n📍 Tour Synergie, Valmont-sur-Deûle", followers: 1310, followingCount: 0, following: [], verified: true, color: "#0a6cff", avatar: "av-synergex",
    posts: [{ media: "golf", caption: "Golf caritatif ⛳ Au-delà du par.", at: "Il y a 3 sem." }], stories: [],
  },
  {
    handle: "lafamiglia.corleoni", name: "La Famiglia Corleoni", bio: "Traiteur depuis 1987 🤌 Lasagnes à la façon de Nonna. Rien d’autre.", followers: 4021, followingCount: 3, following: ["labestia", "burgertitan.valmont"], color: "#d70015", avatar: "av-famiglia",
    posts: [{ media: "buffet-2", caption: "Ce soir on régale Synergex 🍝", at: "Hier 18:30" }, { media: "rodeo-2", caption: "Les voitures du personnel. Rien à voir.", at: "Il y a 2 sem." }], stories: [],
  },
  {
    // Aucune légende ne relie le Burger Titan à un feu ni à un radar avant l’article de Maman (env. 4).
    handle: "burgertitan.valmont", name: "Burger Titan Valmont 🍔", bio: "Le plus grand burger du Nord (6 m, sur le toit). Ouvert jusqu’à 4 h. On ne juge pas, on sert.", followers: 2890, followingCount: 12, following: [], color: "#ff453a", avatar: "av-burgertitan",
    posts: [{ media: "burger-titan-2", caption: "Notre statue a survécu à une nouvelle semaine de pluie. 🍔☔", at: "Il y a 1 sem." }], stories: [],
  },
  {
    // 212 abonnés : chiffre du document (synthèse de l’audit).
    handle: "labestia", bio: "🟡🟣 Elle rugit. Elle brille. Elle ne s’arrête pas aux feux.", followers: 212, followingCount: 5, following: ["lafamiglia.corleoni", "enzo.vanderbeck", "marzetti_officiel", "chicharoyale.valmont", "burgertitan.valmont"], color: "#ffd60a", avatar: "av-labestia",
    posts: [
      { media: "bestia-1", caption: "La Bestia au repos 😴", at: "Il y a 3 j" },
      { media: "bestia-2", caption: "Jaune. Violet. Légendaire.", at: "Il y a 1 sem." },
      { media: "bestia-3", caption: "Elle a un prénom. Elle a un compte. Elle a plus d’abonnés que toi (non).", at: "Il y a 2 sem." },
    ],
    stories: [],
    requires: "videoHacked",
  },
  {
    handle: "enzo.vanderbeck", name: "Enzo Vanderbeck", bio: "Entrepreneur. Visionnaire. Enzo parle d’Enzo. 🦁 CEO @chicharoyale.valmont", followers: 389, followingCount: 640, following: ["labestia", "lafamiglia.corleoni", "chicharoyale.valmont"], color: "#bf5af2", avatar: "av-enzo",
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
    handle: "marzetti_officiel", name: "Marzetti", bio: "Marzetti. Pour ceux qui ne s’arrêtent pas.", followers: 1_240_000, followingCount: 0, following: [], verified: true, color: "#1c1c1e", avatar: "av-marzetti",
    posts: [], stories: [], requires: "labestiaSeen",
  },
  {
    handle: "chicharoyale.valmont", name: "Chicha Royale 👑", bio: "FERMÉ DÉFINITIVEMENT. Merci à notre clientèle royale. 👑💨\n3 rue du Commerce", followers: 640, followingCount: 2, following: ["labestia"], color: "#8e5cf7", avatar: "av-chicha",
    posts: [{ media: "enzo-chicha", caption: "Soirée d’ouverture 👑💨 Merci à tous. Le narguilé va mieux.", at: "Il y a 6 mois" }], stories: [], requires: "labestiaSeen",
  },
  {
    handle: "jojo_h4ck", name: "Jojo 💻🕺", bio: "Je pirate tout sauf les cœurs (sauf un) 😍\nDJ 100 % disco · garage de ma mère", followers: 58, followingCount: 31, following: ["le_maxou", "kelly.compta", "valmont.memes"], color: "#ffb340", avatar: "av-jojo",
    posts: [], stories: [],
  },
  {
    handle: "le_maxou", name: "Max", bio: "Chargé de synergie transverse junior. Ou plus.\n☕ × beaucoup", followers: 143, followingCount: 211,
    following: ["camille.dlt", "jojo_h4ck", "biscotte.lechat", "kelly.compta", "steven.stagiaire", "valmont.memes", "chats.qui.jugent", "burgertitan.valmont", "lavoixdevalmont", "synergex_officiel"], color: "#56b4e9", avatar: "av-max",
    posts: [], stories: [],
  },
  {
    handle: "camille.dlt", name: "Camille", bio: "Infirmière de nuit 🌙 · Maman de Biscotte · Ne m’envoyez pas de vocaux, j’en envoie assez.", followers: 184, followingCount: 162, following: ["le_maxou", "biscotte.lechat", "chats.qui.jugent"], color: "#ff6b81", avatar: "av-camille",
    posts: [], stories: [],
  },
  {
    handle: "biscotte.lechat", name: "Biscotte 🐈", bio: "Chatte. Méprisante. Compte géré par mon humaine (infirmière, donc rarement là).", followers: 297, followingCount: 2, following: ["camille.dlt", "chats.qui.jugent"], color: "#ac8e68", avatar: "av-biscotte",
    posts: [], stories: [],
  },
  {
    handle: "mamie.josette", name: "Josette Duroc", bio: "Bonjour", followers: 3, followingCount: 4, following: [], color: "#ff9f0a", avatar: "av-josette", private: true,
    posts: [], stories: [],
  },
  {
    handle: "valmont.memes", name: "Valmont Memes", bio: "Le seul compte de Valmont qui ne parle pas de la pluie. (Si.)\n📩 DM pour vos mèmes", followers: 18400, followingCount: 88, following: ["burgertitan.valmont", "lavoixdevalmont"], color: "#34495e", avatar: "av-valmontmemes",
    posts: [], stories: [],
  },
  {
    handle: "comptables.en.detresse", name: "Comptables en détresse", bio: "#REF! depuis 2017. Taguez votre collègue de la compta.", followers: 96300, followingCount: 12, following: [], color: "#1d6b3a", avatar: "av-comptables",
    posts: [], stories: [],
  },
  {
    handle: "chats.qui.jugent", name: "Chats Qui Jugent", bio: "Ils savent. Ils jugent. Ils ne disent rien. 🐈", followers: 412000, followingCount: 1, following: ["biscotte.lechat"], color: "#5c3a1e", avatar: "av-chatsquijugent",
    posts: [], stories: [],
  },
  {
    handle: "lavoixdevalmont", name: "La Voix de Valmont", bio: "L’info de Valmont-sur-Deûle depuis 1946. Il pleut, on vous le dit.", followers: 23100, followingCount: 40, following: ["synergex_officiel", "burgertitan.valmont"], color: "#b0181e", verified: true, avatar: "av-lavoix",
    posts: [], stories: [],
  },
  // Comptes inconnus de Max : publicités et publications suggérées (extra/social2.ts).
  { handle: "nordiste.et.fier", name: "Nordiste et fier 🍟", bio: "280 jours de pluie, 365 jours de frites.", followers: 61200, followingCount: 3, following: [], color: "#f2b705", avatar: "av-nordiste", posts: [], stories: [] },
  { handle: "valmont.vintage", name: "Valmont d’antan", bio: "Photos anciennes de Valmont-sur-Deûle. Il pleuvait déjà.", followers: 3410, followingCount: 9, following: [], color: "#8a7a5a", avatar: "av-vintage", posts: [], stories: [] },
  { handle: "velo.valmont", name: "Vélo Valmont 🚲", bio: "Association des cyclistes de Valmont. Nous existons.", followers: 812, followingCount: 40, following: [], color: "#2a8c5a", avatar: "av-velo", posts: [], stories: [] },
  { handle: "chicoree.addict", name: "Chicorée Addict", bio: "Le café c’est bien. La chicorée c’est mieux. Débat ouvert, avis fermé.", followers: 9030, followingCount: 2, following: [], color: "#5a3a1e", avatar: "av-chicoree", posts: [], stories: [] },
  { handle: "recettes.du.beffroi", name: "Les recettes du Beffroi", bio: "Carbonade, welsh, potjevleesch. Pas de régime ici.", followers: 27400, followingCount: 11, following: [], color: "#8c3a1d", avatar: "av-recettes", posts: [], stories: [] },
  { handle: "lepetitmarche.valmont", name: "Le marché de la République", bio: "Mercredi et samedi, 7 h – 13 h. Le monsieur du bout aussi.", followers: 1204, followingCount: 6, following: [], color: "#3a7a2a", avatar: "av-marche", posts: [], stories: [] },
  { handle: "wizh.shop", name: "Wizh", bio: "Tout. Moins cher. Un jour.", followers: 2_800_000, followingCount: 0, following: [], color: "#2fb7ec", verified: true, avatar: "av-wizh", posts: [], stories: [] },
  { handle: "disco.paillettes", name: "Disco & Paillettes", bio: "Location et vente de tenues disco · Valmont · Livraison express", followers: 2140, followingCount: 18, following: [], color: "#c2407a", avatar: "av-disco", posts: [], stories: [] },
  { handle: "avocat.express.valmont", name: "Avocat Express Valmont ⚖️", bio: "Un avocat en 3 minutes. Conditions en bas de page. En très bas de page.", followers: 412, followingCount: 0, following: [], color: "#3a3a5a", avatar: "av-avocatexpress", posts: [], stories: [] },
  { handle: "nord.sourire", name: "Mutuelle Nord-Sourire", bio: "Votre santé, notre sourire. Nos délais, votre patience.", followers: 1890, followingCount: 0, following: [], color: "#0aa5a5", verified: true, avatar: "av-nordsourire", posts: [], stories: [] },
];

// ——— Mapz : lieux (recherche côté serveur)
// [Social 2] Fiche complète (note, avis, horaires, téléphone, page web) servie avec le résultat.
// Règles (bible §10.1, audit 04 §3) : l’adresse du Burger Titan ne sort que de cette recherche ;
// aucun mot-clé ni avis ne relie le Burger Titan à un radar ou à un feu avant l’article de Maman.
export interface PlaceDef {
  id: string;
  name: string;
  category: string;
  address: string;
  keywords: string[];
  x: number;
  y: number;
  detail?: PlaceDetail;
}

const R = (who: string, stars: number, text: string, at: string) => ({ who, stars, text, at });

export const PLACES: PlaceDef[] = [
  {
    id: "burger", name: "Burger Titan", category: "Fast-food · Ouvert jusqu’à 4 h", address: "212 boulevard Foch, Valmont-sur-Deûle", keywords: ["burger", "titan", "fast", "food", "fastfood", "restaurant", "manger", "hamburger", "statue"], x: 58, y: 40,
    detail: {
      rating: 4.1, reviewsCount: 2304, glyph: "🍔", color: "#ff9f0a", site: "web-burger",
      hours: [["Tous les jours", "11:00 – 04:00"], ["Statue", "24 h/24, elle ne dort jamais"]],
      reviews: [
        R("Kevin D.", 4, "Statue magnifique, burger tiède. On vient pour la statue.", "il y a 2 semaines"),
        R("Nadia B.", 5, "Ouvert à 4 h, servi à 4 h 20. On ne juge pas.", "il y a 1 mois"),
        R("Gilbert L.", 3, "Le stagiaire qui nettoie le burger géant mérite une augmentation. Le mien aussi.", "il y a 3 mois"),
        R("Sandrine M.", 2, "Les frites ont le goût de la pluie. Comme tout à Valmont.", "il y a 5 mois"),
      ],
    },
  },
  {
    id: "colombiere", name: "Domaine de la Colombière", category: "Château · Événements", address: "Route de la Colombière, Valmont-sur-Deûle", keywords: ["colombiere", "domaine", "chateau", "afterwork", "soiree", "fete", "mariage"], x: 14, y: 72,
    detail: {
      rating: 4.6, reviewsCount: 318, glyph: "🏰", color: "#bf5af2",
      hours: [["Sur réservation", "Soirées d’entreprise"], ["Dimanche", "Fermé (on nettoie)"]],
      reviews: [
        R("Aurélie et Thomas", 5, "Mariage de rêve. Fontaine à chocolat un peu envahissante.", "il y a 4 mois"),
        R("Bernard V.", 3, "Parking immense, mal éclairé. Nos enfants y ont fait des stories toute la nuit.", "il y a 1 an"),
        R("Comité d’entreprise", 4, "Très bon accueil. Le buffet a tenu jusqu’au dessert, pas nous.", "il y a 2 ans"),
      ],
    },
  },
  {
    id: "magnolias", name: "15 allée des Magnolias", category: "Adresse · Quartier des Magnolias", address: "15 allée des Magnolias, Valmont-sur-Deûle", keywords: ["magnolias", "allee", "vanderbeck", "pdg", "15"], x: 82, y: 22,
    detail: { glyph: "📍", color: "#8e8e93", note: "Adresse résidentielle. Aucune information publique." },
  },
  {
    id: "commissariat", name: "Commissariat central de Valmont", category: "Police · Machine à café en panne depuis 2019", address: "1 place de la République, Valmont-sur-Deûle", keywords: ["commissariat", "police", "cellule", "gendarmerie"], x: 44, y: 55,
    detail: {
      rating: 1.9, reviewsCount: 87, glyph: "🚓", color: "#0a84ff",
      hours: [["Accueil", "24 h/24"], ["Machine à café", "En panne depuis 2019"]],
      reviews: [
        R("Christophe R.", 1, "Machine à café en panne depuis 2019. On m’a dit de revenir quand elle marcherait.", "il y a 3 semaines"),
        R("Max D.", 2, "Venu déclarer le vol de mon vélo. Accueil correct. Machine à café en panne.", "il y a 2 ans"),
        R("Ludivine C.", 3, "Le commandant était au golf. Le planton était aimable.", "il y a 6 mois"),
      ],
    },
  },
  {
    id: "chu", name: "CHU de Valmont – Urgences", category: "Hôpital · Urgences 24 h/24", address: "Avenue Pasteur, Valmont-sur-Deûle", keywords: ["chu", "hopital", "urgences", "camille", "infirmiere"], x: 66, y: 64,
    detail: {
      rating: 2.3, reviewsCount: 1102, glyph: "🏥", color: "#ff453a",
      hours: [["Urgences", "24 h/24"], ["Visites", "13:00 – 20:00"]],
      reviews: [
        R("Patricia L.", 4, "6 h d’attente, mais l’infirmière de nuit était adorable.", "il y a 1 mois"),
        R("Dimitri K.", 1, "Le distributeur a avalé 2 €. Moi, on ne m’a toujours pas pris en charge.", "il y a 2 mois"),
        R("Jean-Luc P.", 5, "Venu pour une télécommande avalée (pas par moi). Équipe formidable.", "il y a 5 mois"),
      ],
    },
  },
  {
    id: "synergie", name: "Tour Synergie (Synergex)", category: "Bureaux · Travail", address: "Parvis de la Synergie, Valmont-sur-Deûle", keywords: ["synergex", "tour", "synergie", "bureau", "travail", "boulot"], x: 30, y: 30,
    detail: {
      rating: 2.1, reviewsCount: 64, glyph: "🏢", color: "#64d2ff", site: "web-carrieres",
      hours: [["Lun. – ven.", "08:00 – 19:00"], ["Week-end", "Fermé, synergie en pause"]],
      reviews: [
        R("Max D.", 2, "L’ascenseur fait une annonce de motivation à chaque étage. Je travaille au 4e.", "il y a 1 an"),
        R("Ancien salarié", 1, "J’y ai travaillé 6 ans. Je ne sais toujours pas ce que je faisais.", "il y a 8 mois"),
        R("Steven", 5, "Une famille 🚀 (stagiaire)", "il y a 2 mois"),
      ],
    },
  },
  {
    id: "famiglia", name: "La Famiglia Corleoni", category: "Traiteur italien · depuis 1987", address: "8 rue des Oliviers, Valmont-sur-Deûle", keywords: ["famiglia", "corleoni", "traiteur", "lasagnes", "italien", "mafia", "restaurant"], x: 24, y: 48,
    detail: {
      rating: 4.8, reviewsCount: 912, glyph: "🍝", color: "#ff9f0a",
      hours: [["Mar. – sam.", "10:00 – 20:00"], ["Lundi", "Fermé « pour affaires »"]],
      reviews: [
        R("Josiane T.", 5, "Lasagnes divines. Le neveu à l’arrière vend des « bonbons », je n’ai pas compris.", "il y a 3 semaines"),
        R("Hervé C.", 5, "J’ai demandé la recette. On m’a demandé mon adresse. J’ai laissé tomber.", "il y a 4 mois"),
        R("Lucie F.", 4, "Excellent. Les voitures garées devant sont très jaunes.", "il y a 6 mois"),
      ],
    },
  },
  {
    id: "golf", name: "Golf de Valmont", category: "Golf · Bar du club", address: "Chemin des Greens, Valmont-sur-Deûle", keywords: ["golf", "bar", "club", "greens"], x: 88, y: 60,
    detail: {
      rating: 4.2, reviewsCount: 156, glyph: "⛳", color: "#30d158",
      hours: [["Tous les jours", "08:00 – 20:00"], ["Bar du club", "Jusqu’à 1:00 le vendredi"]],
      reviews: [
        R("Yves-Marie D.", 3, "Un commandant de police triche au putting. Personne n’ose rien dire.", "il y a 1 mois"),
        R("Ghislaine V.", 5, "Bar du club charmant, fauteuils en cuir, ambiance feutrée.", "il y a 3 mois"),
      ],
    },
  },
  {
    id: "chicha", name: "Chicha Royale", category: "Bar à chicha · Fermé définitivement", address: "3 rue du Commerce, Valmont-sur-Deûle", keywords: ["chicha", "royale", "bar", "narguile"], x: 50, y: 18,
    detail: {
      rating: 1.6, reviewsCount: 41, glyph: "💨", color: "#8e8e93", note: "Fermé définitivement",
      hours: [["Fermé définitivement", "Depuis l’incident du narguilé"]],
      reviews: [
        R("Samir A.", 1, "Le patron parle de lui à la troisième personne. Il a dit : « Le patron vous remercie. »", "il y a 5 mois"),
        R("Inès G.", 2, "Décor royal, fumée royale, addition royale.", "il y a 6 mois"),
      ],
    },
  },
  {
    id: "levain", name: "Au Levain de Valmont", category: "Boulangerie · ouvert le dimanche", address: "4 rue du Marché, Valmont-sur-Deûle", keywords: ["boulangerie", "levain", "pain", "croissant", "patisserie"], x: 38, y: 72,
    detail: {
      rating: 4.7, reviewsCount: 233, glyph: "🥖", color: "#c27a1d", site: "art-levain",
      hours: [["Mar. – dim.", "06:30 – 19:30"], ["Lundi", "Fermé"]],
      reviews: [
        R("Brigitte D.", 5, "Ils me gardent le pas trop cuit. Merci 🙏🙏", "il y a 2 semaines"),
        R("Arnaud S.", 4, "Pain aux noix parfait. File d’attente jusqu’au trottoir le dimanche.", "il y a 2 mois"),
      ],
    },
  },
  {
    id: "tram", name: "Tram · station République", category: "Ligne A · ralentie le dimanche", address: "Place de la République, Valmont-sur-Deûle", keywords: ["tram", "ligne", "republique", "mobilite", "station"], x: 46, y: 42,
    detail: { glyph: "🚋", color: "#5e5ce6", site: "art-tram", note: "Ligne A · un passage toutes les 6 min (12 le dimanche)" },
  },
  {
    id: "veto", name: "Clinique des 4 pattes", category: "Vétérinaire · garde le dimanche", address: "18 rue Pasteur, Valmont-sur-Deûle", keywords: ["veterinaire", "veto", "chat", "biscotte", "animaux", "clinique"], x: 72, y: 46,
    detail: {
      rating: 4.5, reviewsCount: 188, glyph: "🐾", color: "#30d158", phone: "03 53 01 44 44", site: "art-veto",
      hours: [["Lun. – sam.", "09:00 – 19:00"], ["Dimanche", "Garde"]],
      reviews: [
        R("Camille D.", 5, "Ont vacciné ma chatte sans y laisser un doigt. Exploit.", "il y a 1 mois"),
        R("René P.", 4, "Mon perroquet a dit merci. Moi aussi.", "il y a 7 mois"),
      ],
    },
  },
  // [Social 2] Vie de Max (bible §3) : domicile, proches, commerces du quotidien.
  {
    id: "domicile", name: "Domicile", category: "Résidence du Beffroi · bât. B, apt 32", address: "27 rue des Tanneurs, Valmont-sur-Deûle", keywords: ["domicile", "maison", "chez", "moi", "appartement", "appart", "beffroi", "tanneurs", "residence"], x: 35, y: 61,
    detail: { glyph: "🏠", color: "#0a84ff", note: "Épicerie Proxi au rez-de-chaussée · 18 min de la Tour Synergie en voiture" },
  },
  {
    id: "maman", name: "Maman 🙏", category: "Contact · domicile", address: "18 rue du Marché, Valmont-sur-Deûle", keywords: ["maman", "brigitte", "mere"], x: 40, y: 74,
    detail: { glyph: "🙏", color: "#cc79a7", phone: "06 39 98 52 61", note: "6 min en voiture · le balcon de Jean-Pierre" },
  },
  {
    id: "martine", name: "Martine (maman de Jojo) 🏠", category: "Contact · domicile", address: "31 rue Jean-Jaurès, Valmont-sur-Deûle", keywords: ["martine", "jojo", "vasseur", "jaures"], x: 52, y: 70,
    detail: { glyph: "🏠", color: "#ffb340", phone: "06 39 98 19 66", note: "9 min en voiture · réveillons raclette" },
  },
  {
    id: "mamie", name: "Mamie Josette", category: "Contact · Roubaix, quartier de l’Épeule", address: "Quartier de l’Épeule, Roubaix", keywords: ["mamie", "josette", "roubaix", "epeule"], x: 70, y: 4,
    detail: { glyph: "🎂", color: "#ff9f0a", phone: "03 53 01 19 40", note: "25 min en voiture" },
  },
  {
    id: "kebab", name: "Kebab Le Bosphore", category: "Kebab · Ouvert jusqu’à 4 h", address: "11 rue du Commerce, Valmont-sur-Deûle", keywords: ["kebab", "bosphore", "manger", "restaurant", "nuit"], x: 46, y: 20,
    detail: {
      rating: 4.4, reviewsCount: 402, glyph: "🥙", color: "#ff9f0a",
      hours: [["Tous les jours", "11:30 – 04:00"]],
      reviews: [
        R("Max D.", 5, "M’a sauvé la vie en 2019. Et en 2021. Et dimanche dernier.", "il y a 6 jours"),
        R("Yohan T.", 4, "Sauce samouraï honnête. Le patron se souvient de tout le monde. C’est inquiétant.", "il y a 2 mois"),
      ],
    },
  },
  {
    id: "disco", name: "Disco & Paillettes", category: "Location de costumes · Fermé · ouvre à 10:00", address: "24 rue du Commerce, Valmont-sur-Deûle", keywords: ["disco", "paillettes", "costume", "deguisement", "lunettes", "perruque"], x: 43, y: 16,
    detail: {
      rating: 4.3, reviewsCount: 97, glyph: "🪩", color: "#c2407a", site: "web-disco",
      hours: [["Mar. – sam.", "10:00 – 19:00"], ["Dim. – lun.", "Fermé"]],
      reviews: [
        R("Chantal B.", 5, "Perruque afro parfaite pour l’enterrement de vie de jeune fille de ma sœur. Et pour le mariage.", "il y a 3 mois"),
        R("Florian M.", 3, "Les paillettes vous suivent jusqu’à Noël. Ils préviennent, au moins.", "il y a 1 an"),
      ],
    },
  },
  {
    id: "self", name: "Le Self de la Tour", category: "Restaurant d’entreprise · Tour Synergie, RDC", address: "Parvis de la Synergie, Valmont-sur-Deûle", keywords: ["self", "cantine", "menu", "restaurant"], x: 31, y: 32,
    detail: {
      rating: 2.4, reviewsCount: 58, glyph: "🍽️", color: "#8e8e93", site: "art-self",
      hours: [["Lun. – ven.", "11:45 – 14:00"]],
      reviews: [
        R("Max D.", 1, "La soupe change de nom, pas de couleur.", "il y a 8 mois"),
        R("Kelly", 4, "Les frites du vendredi 😂😂 le reste on n’en parle pas", "il y a 1 an"),
      ],
    },
  },
  {
    id: "dentiste", name: "Cabinet du Dr El Yazidi", category: "Dentiste", address: "rue Pasteur, Valmont-sur-Deûle", keywords: ["dentiste", "yazidi", "dents", "cabinet"], x: 69, y: 57,
    detail: {
      rating: 4.6, reviewsCount: 73, glyph: "🦷", color: "#64d2ff", phone: "03 53 01 32 10",
      hours: [["Lun. – ven.", "08:30 – 18:30"]],
      reviews: [R("Gisèle H.", 5, "Rappelle deux fois avant chaque rendez-vous. On ne peut pas oublier, même en essayant.", "il y a 2 mois")],
    },
  },
  {
    id: "pharmacie", name: "Pharmacie du Beffroi", category: "Pharmacie", address: "rue des Tanneurs, Valmont-sur-Deûle", keywords: ["pharmacie", "medicament", "beffroi"], x: 37, y: 59,
    detail: { rating: 4.0, reviewsCount: 44, glyph: "💊", color: "#30d158", phone: "03 53 01 36 36", hours: [["Lun. – sam.", "08:30 – 19:30"]] },
  },
  {
    id: "garage", name: "Garage Deûle Auto", category: "Garage automobile · zone artisanale nord", address: "Zone artisanale nord, Valmont-sur-Deûle", keywords: ["garage", "mecanicien", "voiture", "clio", "deule", "auto"], x: 20, y: 8,
    detail: {
      rating: 4.2, reviewsCount: 61, glyph: "🔧", color: "#8e8e93", phone: "03 53 01 56 20",
      hours: [["Lun. – ven.", "08:00 – 18:00"], ["Samedi", "08:00 – 12:00"]],
      reviews: [R("Max D.", 3, "Devis clair : 340 €. Je reviendrai. Un jour.", "il y a 2 ans")],
    },
  },
  {
    id: "friterie", name: "Friterie Chez Momo", category: "Friterie", address: "Place du Marché, Valmont-sur-Deûle", keywords: ["friterie", "frites", "momo", "restaurant", "manger"], x: 48, y: 64,
    detail: { rating: 4.8, reviewsCount: 529, glyph: "🍟", color: "#ffd60a", phone: "03 53 01 59 59", hours: [["Mar. – dim.", "11:30 – 22:30"]], reviews: [R("Momo", 5, "Je me mets 5 étoiles, personne ne peut m’en empêcher.", "il y a 1 an")] },
  },
  {
    id: "ptitbeffroi", name: "Le P’tit Beffroi", category: "Restaurant · cuisine du Nord", address: "2 place du Beffroi, Valmont-sur-Deûle", keywords: ["restaurant", "ptit", "carbonade", "welsh"], x: 39, y: 57,
    detail: { rating: 4.5, reviewsCount: 210, glyph: "🍲", color: "#c27a1d", hours: [["Mar. – sam.", "12:00 – 14:00, 19:00 – 22:00"]], reviews: [R("Camille D.", 5, "Fondant en forme de cœur pour la Saint-Valentin. Il a tout mangé, moi aussi.", "il y a 9 mois")] },
  },
  {
    id: "beffroi", name: "Beffroi de Valmont", category: "Monument historique", address: "Place du Beffroi, Valmont-sur-Deûle", keywords: ["beffroi", "monument", "visite", "tourisme"], x: 40, y: 58,
    detail: { rating: 4.7, reviewsCount: 1840, glyph: "🏛️", color: "#ac8e68", hours: [["Visites", "Sam. et dim., 14:00 – 17:00"]], reviews: [R("Touriste belge", 5, "366 marches. Il pleuvait en haut aussi.", "il y a 4 mois")] },
  },
  {
    id: "gare", name: "Gare de Valmont-sur-Deûle", category: "Gare", address: "Place de la Gare, Valmont-sur-Deûle", keywords: ["gare", "train"], x: 56, y: 50,
    detail: { rating: 3.1, reviewsCount: 612, glyph: "🚉", color: "#5e5ce6" },
  },
  {
    id: "hyper", name: "Hyper Nordis", category: "Supermarché", address: "Centre commercial des Prés, Valmont-sur-Deûle", keywords: ["hyper", "nordis", "supermarche", "courses", "magasin"], x: 60, y: 82,
    detail: { rating: 3.6, reviewsCount: 1450, glyph: "🛒", color: "#ff375f", hours: [["Lun. – sam.", "08:30 – 21:00"], ["Dimanche", "09:00 – 12:30"]] },
  },
];

// ——— Navigateur : pages toujours trouvables par la recherche (hors pièces d’enveloppe).
// [Social 2] La recherche ne livre rien : l’action « open » livre la page qu’on ouvre (engine.ts).
export const ALWAYS_SEARCHABLE_ARTICLES = [
  "art-synergex", "art-cafe", "art-dingdong", "art-horoscope", "art-rodeo", "art-tram", "art-levain", "art-meteo", "art-self", "art-veto",
  "art-pompon", "art-pluie", "art-fontaine", "art-pigeon", "art-codes",
  "web-forum", "web-disco", "web-demission", "web-wiki", "web-intranet", "web-carrieres", "web-gav", "web-burger", "web-wizh", "web-bonrecoin", "web-mutuelle",
];

// Pas de « radar », de « feu » ni de « carrefour » pour le Burger Titan avant que l’article de
// Maman (art-burger, env. 4) soit livré : il n’entre dans la recherche qu’à ce moment-là.
export const ARTICLE_KEYWORDS: Record<string, string[]> = {
  "art-rodeo": ["rodeo", "rodeos", "suv", "jaune", "violet", "mafia", "corleoni", "voiture", "famiglia"],
  "art-synergex": ["synergex", "enquete", "comptes", "vanderbeck", "pdg", "entreprise", "synergie"],
  "art-cafe": ["cafe", "cafes", "47", "mourir", "sante", "cafeine"],
  "art-dingdong": ["dingdong", "camera", "cam", "sonnette", "wifi", "video"],
  "art-horoscope": ["horoscope", "poissons", "astro", "signe"],
  "art-batte": ["softball", "batte", "hennequin", "marie", "christine", "vanderbeck", "1989"],
  "art-burger": ["burger", "titan", "saute", "suv", "jeune", "feu", "radar", "carrefour"],
  "art-final": ["vanderbeck", "tribunal", "affaire", "duroc", "proces"],
  "art-tram": ["tram", "horaires", "ligne", "mobilite", "republique", "transport"],
  "art-levain": ["boulangerie", "levain", "pain", "dimanche", "ouverte"],
  "art-meteo": ["meteo", "pluie", "vent", "temps"],
  "art-self": ["self", "menu", "cantine", "frites", "vendredi"],
  "art-veto": ["veterinaire", "veto", "chat", "biscotte", "pattes", "vomit"],
  "art-codes": ["code", "telephone", "naissance", "date", "sondage", "cambrioleur"],
  "art-pompon": ["pompon", "chien", "perdu", "caniche", "fromage"],
  "art-pluie": ["pluie", "toit", "mairie", "preau", "conseil"],
  "art-fontaine": ["fontaine", "chocolat", "colombiere", "afterwork", "disco"],
  "art-pigeon": ["pigeon", "jean-pierre", "balcon", "pied"],
  "web-forum": ["vire", "virer", "licenciement", "licencie", "mail", "dignite", "legal", "prudhommes", "forum", "contester", "quatre", "verites", "patron"],
  "web-disco": ["disco", "paillettes", "lunettes", "location", "deguisement", "costume", "tenue"],
  "web-demission": ["demission", "lettre", "modele", "modeles", "poli", "ferme", "quitter"],
  "web-wiki": ["valmont", "valmontpedia", "deule", "ville", "commune", "beffroi", "histoire", "transverse", "definition"],
  "web-intranet": ["synerginet", "intranet", "connexion", "badge"],
  "web-carrieres": ["emploi", "recrutement", "offre", "poste", "cdi", "carriere", "carrieres", "postuler", "job"],
  "web-gav": ["garde", "vue", "droits", "gav", "avocat", "interpellation"],
  "web-burger": ["burger", "titan", "menu", "xxl", "fast", "food", "statue"],
  "web-wizh": ["wizh", "colis", "lampe", "suivi", "commande", "livraison"],
  "web-bonrecoin": ["recoin", "annonce", "annonces", "vendu", "dragon", "carte", "cartes", "collection"],
  "web-mutuelle": ["mutuelle", "sourire", "lunettes", "remboursement", "opticien"],
};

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
