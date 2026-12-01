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
// - Un contact sans dialogue écrit dans calls.ts tombe sur sa messagerie : `greeting`
//   (annonce enregistrée) ou, à défaut, l’annonce de l’opérateur.
// - `unreachable` : alerte iOS affichée au lieu d’appeler (titre, texte).
// Les ajouts de la bible sont marqués [Ajout] dans la bible ; rien ici ne touche une énigme.

export interface ContactDef {
  id: string;
  name: string;
  /** Qui c’est (fiche « notes » de l’appli Contacts). */
  note: string;
  phones: ContactPhone[];
  email?: string;
  avatar?: string;
  favorite?: boolean;
  /** Joignable par l’écran d’appel (sinon `unreachable` s’affiche). Par défaut : oui. */
  callable?: boolean;
  unreachable?: [string, string];
  /** Annonce de messagerie (contacts sans dialogue dans calls.ts). */
  greeting?: string;
  color?: string;
}

const mob = (number: string): ContactPhone[] => [{ label: "mobile", number }];
const home = (number: string): ContactPhone[] => [{ label: "domicile", number }];
const work = (number: string): ContactPhone[] => [{ label: "travail", number }];

export const DIRECTORY: ContactDef[] = [
  // ——— Les personnages du document (bible §4.1)
  { id: "camille", name: "❤️ Camille", note: "De garde aux urgences", phones: mob("06 39 98 31 22"), email: "camille.delattre@chu-valmont.fr", favorite: true, color: "#ff6b81" },
  { id: "jojo", name: "Jojo le Boss", note: "Pirate informatique (selon lui)", phones: mob("06 39 98 14 07"), email: "j.vasseur@mutuelle-des-flandres.fr", favorite: true, color: "#ffb340" },
  { id: "maman", name: "Maman 🙏", note: "Mobile", phones: mob("06 39 98 52 61"), favorite: true, color: "#cc79a7" },
  {
    id: "josette", name: "Mamie Josette", note: "Fixe · elle décroche à la troisième", phones: home("03 53 01 19 40"), favorite: true, color: "#ff9f0a",
    callable: false, unreachable: ["Ligne occupée", "Mamie Josette est au téléphone avec Maman. Ça peut durer jusqu’à dimanche."],
  },
  { id: "gaetan", name: "Gaëtan", note: "Mobile", phones: mob("06 39 98 87 35"), color: "#64d2ff" },
  { id: "avocat", name: "Maître Lacombe-Fontaine", note: "Ne communique que par écrit", phones: mob("06 39 98 00 64"), color: "#6e6e73" },
  { id: "kelly", name: "Kelly Compta 😂", note: "Comptabilité, Synergex", phones: mob("06 39 98 27 71"), color: "#ff9f0a" },
  { id: "steven", name: "Steven (stagiaire)", note: "Stagiaire, Synergex", phones: mob("06 39 98 90 02"), color: "#30d158" },

  // ——— Contacts secondaires (bible §5)
  { id: "synergex", name: "Synergex – Standard", note: "Bureau", phones: work("03 53 01 47 47"), color: "#0a6cff" },
  {
    id: "nadege", name: "Nadège · RH", note: "Synergex · badges et soupirs", phones: mob("06 39 98 66 13"), color: "#5e5ce6",
    callable: false, unreachable: ["Appel refusé", "Nadège ne prend pas les appels des badges désactivés."],
  },
  { id: "jb", name: "JB (N+1) 📈", note: "Jean-Baptiste Hautecœur · Head of Transverse Synergy", phones: mob("06 39 98 44 58"), color: "#0a84ff" },
  { id: "rachid", name: "Rachid ex-Synergex 🌱", note: "Maraîcher bio à Bondues", phones: mob("06 39 98 61 17"), color: "#34c759" },
  { id: "martine", name: "Martine (maman de Jojo) 🏠", note: "31 rue Jean-Jaurès", phones: mob("06 39 98 19 66"), color: "#ff9f0a" },
  { id: "daniele", name: "Danièle 🌷", note: "La maman de Camille", phones: mob("06 39 98 73 40"), color: "#ff6b81" },
  { id: "francis", name: "Francis Delattre", note: "Le papa de Camille", phones: mob("06 39 98 73 41"), color: "#8e8e93" },
  { id: "fred", name: "Tonton Fred", note: "Vérandas Duroc, Roubaix", phones: mob("06 39 98 58 12"), color: "#ac8e68" },
  { id: "seb", name: "Seb Five ⚽", note: "Foot à cinq du jeudi", phones: mob("06 39 98 91 19"), color: "#30d158" },
  { id: "baptiste", name: "Baptiste Promo 🍻", note: "Sup de Co Métropole, promo 2017", phones: mob("06 39 98 35 17"), color: "#ff9f0a" },
  { id: "hugo", name: "Hugo Dubaï 🌴", note: "Sup de Co Métropole, promo 2017", phones: mob("06 39 98 42 42"), color: "#ffd60a" },
  { id: "laura", name: "⚠️ NE PAS RÉPONDRE", note: "", phones: mob("06 39 98 69 96"), color: "#8e8e93" },
  { id: "ines", name: "Inès (collègue de Camille)", note: "Si Camille ne répond pas", phones: mob("06 39 98 24 07"), color: "#64d2ff" },
  { id: "khelifi", name: "Mme Khelifi (3e)", note: "Résidence du Beffroi, bât. B", phones: mob("06 39 98 63 30"), color: "#bf5af2" },
  {
    id: "yannick", name: "Yannick · Proxi d’en bas", note: "Épicerie Proxi, rez-de-chaussée", phones: mob("06 39 98 20 20"), email: "yannick@proxi-beffroi.fr", color: "#34c759",
    callable: false, unreachable: ["Échec de l’appel", "Yannick est en train de rendre la monnaie. Il rappelle « dans deux minutes », comme depuis 2019."],
  },
  {
    id: "gardien", name: "Gardien Beffroi (M. Ferreira)", note: "Résidence du Beffroi", phones: mob("06 39 98 38 05"), email: "gardien@residence-beffroi.fr", color: "#8e8e93",
    greeting: "Ferreira, gardien de la Résidence du Beffroi. Si c’est pour l’odeur du hall, on sait. Si c’est pour l’ascenseur, jeudi. Pour le reste, laissez un message.",
  },
  { id: "kev", name: "Kev Barbier ✂️", note: "Barbier", phones: mob("06 39 98 77 10"), color: "#ff453a" },
  { id: "kowalski", name: "Plombier Kowalski", note: "Fuite de mars 2025", phones: mob("06 39 98 51 51"), color: "#0a84ff" },
  {
    id: "agence", name: "Agence Deûle Immo", note: "Gestion du bail · loyer prélevé le 5", phones: work("03 53 01 65 30"), email: "gestion@deule-immo.fr", color: "#5e5ce6",
    greeting: "Agence Deûle Immo, bonjour. Nos bureaux sont ouverts du lundi au vendredi, de 9 h à 18 h. Pour un dégât des eaux, laissez votre nom, votre adresse et une photo de la fuite.",
  },
  {
    id: "dentiste", name: "Dr El Yazidi", note: "Cabinet · rue Pasteur", phones: work("03 53 01 32 10"), email: "accueil@cabinet-elyazidi.fr", color: "#64d2ff",
    callable: false, unreachable: ["Cabinet fermé", "Le cabinet rouvre lundi à 8 h 30. Pensez à venir avec vos dents."],
  },
  {
    id: "vandamme", name: "Dr Vandamme", note: "Médecin traitant · place du Marché", phones: work("03 53 01 27 15"), color: "#30d158",
    greeting: "Cabinet du docteur Vandamme. Le cabinet est fermé le samedi. En cas d’urgence, composez le 15.",
  },
  {
    id: "veto", name: "Véto Biscotte", note: "Clinique des 4 pattes · 18 rue Pasteur", phones: work("03 53 01 44 44"), color: "#ff9f0a",
    greeting: "Clinique vétérinaire des 4 pattes, bonjour. La clinique ouvre à 9 h le samedi. En cas d’urgence, laissez un message : le vétérinaire de garde vous rappelle.",
  },
  {
    id: "garage", name: "Garage Deûle Auto", note: "Sébastien · zone artisanale nord", phones: work("03 53 01 56 20"), color: "#8e8e93",
    greeting: "Garage Deûle Auto, Sébastien. On est fermés le samedi matin. Laissez votre nom et le modèle du véhicule, je rappelle lundi.",
  },
  {
    id: "pharmacie", name: "Pharmacie du Beffroi", note: "Rue des Tanneurs", phones: work("03 53 01 36 36"), color: "#30d158",
    greeting: "Pharmacie du Beffroi. Nous sommes ouverts du lundi au samedi, de 9 h à 19 h 30. Votre ordonnance est prête si vous avez reçu le SMS.",
  },
  {
    id: "momo", name: "Friterie Chez Momo", note: "Les soirs de garde", phones: work("03 53 01 59 59"), color: "#ffd60a",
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
  };
}

/** Nom affiché d’un contact (écran d’appel, journal). */
export const CONTACT_NAMES: Record<string, string> = Object.fromEntries(DIRECTORY.map((c) => [c.id, c.name]));

export function contactDef(id: string): ContactDef | undefined {
  return DIRECTORY.find((c) => c.id === id);
}
