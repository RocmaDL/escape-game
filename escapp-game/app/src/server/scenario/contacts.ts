import "server-only";
import type { Contact, ContactPhone } from "@/shared/types";

// Annuaire unique du téléphone de Max (docs/BIBLE-TELEPHONE.md §4.1, §5 et §11.1).
// C’est la seule source des noms affichés, des numéros et des photos de contact : Messages,
// WhatsUp, Téléphone et l’écran d’appel lisent `state.contacts` (projection) et
// `thread.contact` ; le client ne garde aucun annuaire à lui.
//
// Règles :
// - Numéros dans les plages réservées à la fiction uniquement : 06 39 98 xx xx (mobiles),
//   03 53 01 xx xx (fixes). Jamais d’autre numéro.
// - Le nom affiché est celui que Max a enregistré (emoji compris).
// - `avatar` : identifiant d’un média du téléphone (photo de contact). Il n’est servi que
//   si le fichier existe côté médias (voir engine.ts, allowedMedia) ; sinon les initiales.
// - Tout le monde est joignable : un vrai téléphone sonne, puis tombe sur le correspondant
//   (dialogue de calls.ts) ou sur sa messagerie : `greeting` (annonce enregistrée par le
//   contact) ou, à défaut, l’annonce de l’opérateur. `unreachable` n’est plus utilisé.
// - [Ajout] notes de fiche, adresses, dates de naissance et annonces : bible §4 et §5.
//   Aucune adresse pour Gaëtan : rien qui le situe (bible §10.1).

export interface ContactDef {
  id: string;
  name: string;
  /** Qui c’est (fiche « notes » de l’appli Contacts), écrit par Max. */
  note: string;
  phones: ContactPhone[];
  email?: string;
  avatar?: string;
  favorite?: boolean;
  /** Joignable par l’écran d’appel. Par défaut : oui. */
  callable?: boolean;
  unreachable?: [string, string];
  /** Annonce de messagerie (contacts sans dialogue dans calls.ts), dite par le contact. */
  greeting?: string;
  color?: string;
  /** Fiche complète : date « AAAA-MM-JJ », adresse, société, relation. */
  birthday?: string;
  address?: string;
  company?: string;
  relation?: string;
}

const mob = (number: string): ContactPhone[] => [{ label: "mobile", number }];
const home = (number: string): ContactPhone[] => [{ label: "domicile", number }];
const work = (number: string): ContactPhone[] => [{ label: "travail", number }];

export const DIRECTORY: ContactDef[] = [
  // ——— Les personnages du document (bible §4.1)
  {
    id: "camille", name: "❤️ Camille", note: "Urgences du CHU. Gardes : lundi, jeudi, vendredi, samedi. Ne pas appeler pendant une garde, sauf si quelqu’un saigne. Et encore.",
    phones: mob("06 39 98 31 22"), email: "camille.delattre@chu-valmont.fr", favorite: true, color: "#ff6b81",
    birthday: "1995-05-21", address: "Résidence du Beffroi, bât. B, apt 32, 27 rue des Tanneurs, Valmont-sur-Deûle", company: "CHU de Valmont – Urgences",
  },
  {
    id: "jojo", name: "Jojo le Boss", note: "Depuis le CP. Ne jamais lui prêter un ordinateur : il le « répare ».",
    phones: mob("06 39 98 14 07"), email: "jordan.vasseur@gmaille.fr", favorite: true, color: "#ffb340",
    birthday: "1994-07-07", address: "31 rue Jean-Jaurès, Valmont-sur-Deûle", company: "Mutuelle des Flandres (support)",
  },
  {
    id: "maman", name: "Maman 🙏", note: "Appeler le dimanche. Sinon, cierge.",
    phones: mob("06 39 98 52 61"), email: "brigitte.duroc65@gmaille.fr", favorite: true, color: "#cc79a7",
    birthday: "1965-08-02", address: "18 rue du Marché, 2e étage, Valmont-sur-Deûle", relation: "mère",
  },
  {
    id: "josette", name: "Mamie Josette", note: "Fixe. Elle décroche à la troisième sonnerie. Parler fort. Dimanche 29 : 92 ans, NE PAS OUBLIER.",
    phones: home("03 53 01 19 40"), email: "josette.duroc1934@valmont-net.fr", favorite: true, color: "#ff9f0a",
    birthday: "1934-11-29", address: "Roubaix, quartier de l’Épeule", relation: "grand-mère",
  },
  { id: "gaetan", name: "Gaëtan", note: "Le frère de Camille. Trains miniatures (HO, 1/87e). Tisane.", phones: mob("06 39 98 87 35"), color: "#64d2ff", birthday: "1991-02-02" },
  { id: "avocat", name: "Maître Lacombe-Fontaine", note: "Avocat commis d’office. Ajouté aujourd’hui.", phones: mob("06 39 98 00 64"), color: "#6e6e73" },
  {
    id: "kelly", name: "Kelly Compta 😂", note: "Compta, 4e. Rembourse les notes de frais en trois à six mois, publie les stories en trois secondes.",
    phones: mob("06 39 98 27 71"), email: "kelly.compta@synergex.biz", color: "#ff9f0a", company: "Synergex",
    greeting: "Coucou c’est Kelly ! Je suis pas dispo, laisse un message. Ou mieux, un vocal. Bisous !",
  },
  {
    id: "steven", name: "Steven (stagiaire)", note: "Stagiaire depuis le 7 septembre. Ne pas accepter sur LinkedOut.",
    phones: mob("06 39 98 90 02"), email: "steven.growth@gmaille.fr", color: "#30d158", company: "Synergex",
    greeting: "Hello, c’est Steven, Growth Mindset. Je suis en train de créer de la valeur. Laissez-moi un message, je reviens vers vous en mode agile.",
  },

  // ——— Contacts secondaires (bible §5)
  { id: "synergex", name: "Synergex – Standard", note: "Tour Synergie, parvis de la Synergie.", phones: work("03 53 01 47 47"), color: "#0a6cff", company: "Synergex" },
  { id: "nadege", name: "Nadège · RH", note: "Badges, entretiens annuels, soupirs.", phones: mob("06 39 98 66 13"), email: "nadege.rh@synergex.biz", color: "#5e5ce6", company: "Synergex" },
  {
    id: "jb", name: "JB (N+1) 📈", note: "Jean-Baptiste Hautecœur, Head of Transverse Synergy. « C’est un sujet. »",
    phones: mob("06 39 98 44 58"), email: "jb.hautecoeur@synergex.biz", color: "#0a84ff", company: "Synergex",
    greeting: "Jean-Baptiste Hautecœur, Synergex. Je suis en réunion. Laissez-moi un message, on se cale un quick call dès que possible.",
  },
  {
    id: "rachid", name: "Rachid ex-Synergex 🌱", note: "Ancien voisin de bureau. Parti le 29 novembre 2024 faire des poireaux. Heureux.",
    phones: mob("06 39 98 61 17"), email: "rachid@jardins-de-bondues.fr", color: "#34c759", address: "Les Jardins de Bondues, Bondues", company: "Les Jardins de Bondues",
    greeting: "Rachid, les Jardins de Bondues. Je suis aux champs. Laissez un message, je rappelle quand les poireaux me lâchent.",
  },
  {
    id: "martine", name: "Martine (maman de Jojo) 🏠", note: "La raclette du 31. Appeler quand Jojo ne répond pas, donc souvent.",
    phones: mob("06 39 98 19 66"), color: "#ff9f0a", address: "31 rue Jean-Jaurès, Valmont-sur-Deûle",
    greeting: "Bonjour, c’est Martine. Je suis au marché ou à l’aquagym. Laissez-moi un message. Jordan, si c’est toi, rentre.",
  },
  {
    id: "daniele", name: "Danièle 🌷", note: "La maman de Camille. M’a offert une cafetière « pour réduire ».",
    phones: mob("06 39 98 73 40"), email: "daniele.delattre@gmaille.fr", color: "#ff6b81", address: "Marcq-en-Barœul",
    greeting: "Bonjour, vous êtes bien sur le répondeur de Danièle Delattre. Laissez-moi un petit message, je vous rappelle. Belle journée.",
  },
  { id: "francis", name: "Francis Delattre", note: "Le papa de Camille. Répond « Ok. »", phones: mob("06 39 98 73 41"), color: "#8e8e93", address: "Marcq-en-Barœul", greeting: "Delattre. Laissez un message." },
  {
    id: "fred", name: "Tonton Fred", note: "Vérandas Duroc. M’appelle « le cadre ». Ne jamais lui demander un devis.",
    phones: mob("06 39 98 58 12"), email: "contact@verandas-duroc.fr", color: "#ac8e68", address: "Roubaix", company: "Vérandas Duroc", relation: "oncle",
    greeting: "Frédéric Duroc, Vérandas Duroc. Je suis sur un chantier. Pour un devis, laissez vos coordonnées. Pour la famille, rappelez dimanche.",
  },
  { id: "seb", name: "Seb Five ⚽", note: "Foot à cinq, le jeudi à 20 h.", phones: mob("06 39 98 91 19"), color: "#30d158", greeting: "Yo c’est Seb. Si c’est pour jeudi, je compte sur toi. Laisse un message." },
  {
    id: "baptiste", name: "Baptiste Promo 🍻", note: "Sup de Co Métropole, promo 2017. Papa de jumeaux. Bière prévue en 2029.",
    phones: mob("06 39 98 35 17"), email: "baptiste.lemaire@gmaille.fr", color: "#ff9f0a", address: "Lille",
    greeting: "Baptiste. Je suis avec les jumeaux, donc pas disponible. Laissez un message, je rappelle à leur majorité.",
  },
  {
    id: "hugo", name: "Hugo Dubaï 🌴", note: "Sup de Co Métropole, promo 2017. « Dans la crypto. » Ne pas investir.",
    phones: mob("06 39 98 42 42"), email: "hugo@delcourt-capital.ae", color: "#ffd60a", address: "Dubaï",
    greeting: "Hey, Hugo ici. Je suis à Dubaï, décalage horaire, tout ça. Laisse un message, et pense à diversifier.",
  },
  { id: "laura", name: "⚠️ NE PAS RÉPONDRE", note: "", phones: mob("06 39 98 69 96"), color: "#8e8e93" },
  { id: "ines", name: "Inès (collègue de Camille)", note: "Si Camille ne répond pas pendant une garde.", phones: mob("06 39 98 24 07"), color: "#64d2ff", company: "CHU de Valmont – Urgences" },
  {
    id: "khelifi", name: "Mme Khelifi (3e)", note: "Voisine de palier. Note, date, soupire.", phones: mob("06 39 98 63 30"), color: "#bf5af2", address: "Résidence du Beffroi, bât. B, 3e étage",
    greeting: "Bonjour, ici Madame Khelifi. Parlez distinctement après le signal. Je note.",
  },
  {
    id: "yannick", name: "Yannick · Proxi d’en bas", note: "Épicerie Proxi, au rez-de-chaussée. Garde les plats de Maman.", phones: mob("06 39 98 20 20"), email: "yannick@proxi-beffroi.fr", color: "#34c759",
    address: "Proxi, 27 rue des Tanneurs, Valmont-sur-Deûle",
  },
  {
    id: "gardien", name: "Gardien Beffroi (M. Ferreira)", note: "Lundi : poubelles. Jeudi : ascenseur. Tous les jours : l’odeur du hall.", phones: mob("06 39 98 38 05"), email: "gardien@residence-beffroi.fr", color: "#8e8e93",
    greeting: "Ferreira, gardien de la Résidence du Beffroi. Si c’est pour l’odeur du hall, on sait. Si c’est pour l’ascenseur, jeudi. Pour le reste, laissez un message.",
  },
  { id: "kev", name: "Kev Barbier ✂️", note: "Dégradé court. Le samedi à 10 h, si possible.", phones: mob("06 39 98 77 10"), color: "#ff453a", greeting: "Salut, Kev Barbier ! Je suis en pleine coupe. Laisse un message, ou réserve en ligne." },
  { id: "kowalski", name: "Plombier Kowalski", note: "Fuite sous l’évier, mars 2025. 90 € la visite. A dit « c’est rien ».", phones: mob("06 39 98 51 51"), color: "#0a84ff", greeting: "Kowalski Plomberie. Si c’est une fuite, coupez l’eau. Si c’est grave, coupez tout. Je rappelle." },
  {
    id: "agence", name: "Agence Deûle Immo", note: "Bail du Beffroi. Loyer 980 € charges comprises, prélevé le 5.", phones: work("03 53 01 65 30"), email: "gestion@deule-immo.fr", color: "#5e5ce6", address: "Valmont-sur-Deûle",
    greeting: "Agence Deûle Immo, bonjour. Nos bureaux sont ouverts du lundi au vendredi, de 9 h à 18 h. Pour un dégât des eaux, laissez votre nom, votre adresse et une photo de la fuite.",
  },
  { id: "dentiste", name: "Dr El Yazidi", note: "Dentiste.", phones: work("03 53 01 32 10"), email: "accueil@cabinet-elyazidi.fr", color: "#64d2ff", address: "Rue Pasteur, Valmont-sur-Deûle" },
  {
    id: "vandamme", name: "Dr Vandamme", note: "Médecin traitant. Le seul à qui j’ai avoué les 47 cafés. Il a dit « moins ».", phones: work("03 53 01 27 15"), color: "#30d158", address: "Place du Marché, Valmont-sur-Deûle",
    greeting: "Cabinet du docteur Vandamme. Le cabinet est fermé le samedi. En cas d’urgence, composez le 15.",
  },
  {
    id: "veto", name: "Véto Biscotte", note: "Clinique des 4 pattes. Vaccin chaque octobre. Biscotte : 5,2 kg. Ne pas lui dire.", phones: work("03 53 01 44 44"), color: "#ff9f0a", address: "18 rue Pasteur, Valmont-sur-Deûle",
    greeting: "Clinique vétérinaire des 4 pattes, bonjour. La clinique ouvre à 9 h le samedi. En cas d’urgence, laissez un message : le vétérinaire de garde vous rappelle.",
  },
  {
    id: "garage", name: "Garage Deûle Auto", note: "Sébastien. Devis serrure passager : 340 €. Plus tard.", phones: work("03 53 01 56 20"), color: "#8e8e93", address: "Zone artisanale nord, Valmont-sur-Deûle",
    greeting: "Garage Deûle Auto, Sébastien. On est fermés le samedi matin. Laissez votre nom et le modèle du véhicule, je rappelle lundi.",
  },
  {
    id: "pharmacie", name: "Pharmacie du Beffroi", note: "Rue des Tanneurs. La pharmacienne connaît Maman.", phones: work("03 53 01 36 36"), color: "#30d158", address: "Rue des Tanneurs, Valmont-sur-Deûle",
    greeting: "Pharmacie du Beffroi. Nous sommes ouverts du lundi au samedi, de 9 h à 19 h 30. Votre ordonnance est prête si vous avez reçu le SMS.",
  },
  {
    id: "momo", name: "Friterie Chez Momo", note: "Les soirs de garde. Fricadelle, frites, andalouse.", phones: work("03 53 01 59 59"), color: "#ffd60a",
    greeting: "Chez Momo, la friterie ouvre à 11 h 30. Le matin, on épluche.",
  },
  {
    id: "taxi", name: "Taxi Valmont", note: "", phones: work("03 53 01 70 70"), color: "#ffd60a",
    greeting: "Taxi Valmont, bonjour. Tous nos chauffeurs sont en course. Merci de rappeler dans quelques minutes.",
  },
];

/** Numéro de Max (« Ma fiche »). */
export const MY_NUMBER = "06 39 98 14 03";

const PALETTE = ["#ff6b81", "#ffb340", "#64d2ff", "#30d158", "#bf5af2", "#5e5ce6", "#ff9f0a", "#0a84ff"];

/** Initiales d’un nom affiché (« Jojo le Boss » → « JB », « ❤️ Camille » → « C »). */
export function initialsOf(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, " ")
    .replace(/^(Maître|Dr|Mme|M\.)\s+/, "")
    .split(/[\s·–-]+/)
    .map((w) => w.replace(/[^\p{L}]/gu, ""))
    .filter((w) => w && w[0] === w[0].toUpperCase());
  return (words.slice(0, 2).map((w) => w[0]).join("") || name.replace(/[^\p{L}]/gu, "").charAt(0) || "?").toUpperCase();
}

/** Fiche publique (envoyée aux appareils). `threadOf` relie un contact à son fil de conversation. */
export function publicContact(c: ContactDef, i: number, threadOf: (id: string) => string | undefined): Contact {
  const first = c.phones[0]?.number ?? "";
  return {
    id: c.id,
    name: c.name,
    initials: initialsOf(c.name),
    color: c.color ?? PALETTE[i % PALETTE.length],
    subtitle: c.note,
    callable: c.callable ?? true,
    phones: c.phones,
    email: c.email,
    avatar: c.avatar,
    favorite: c.favorite,
    thread: threadOf(c.id),
    whatsup: first.startsWith("06") && c.id !== "josette",
    unreachable: c.unreachable,
    birthday: c.birthday,
    address: c.address,
    company: c.company,
    relation: c.relation,
  };
}

/** Nom affiché d’un contact (écran d’appel, journal). */
export const CONTACT_NAMES: Record<string, string> = Object.fromEntries(DIRECTORY.map((c) => [c.id, c.name]));

export function contactDef(id: string): ContactDef | undefined {
  return DIRECTORY.find((c) => c.id === id);
}
