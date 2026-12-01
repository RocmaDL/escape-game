import "server-only";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// [Proposition] Notes et mails déjà lus par la vie, pas par l’enquête.
// Livrés avec le téléphone, sans pastille : leur heure est celle du déverrouillage.

export const ITEMS: ItemDef[] = [
  {
    kind: "note", id: "note-dentiste", title: "Dentiste", at: "Jeudi", notify: false,
    body: ["14 h 30 · Dr El Yazidi, rue Pasteur.", "Annuler si la semaine m’avale avant.", "Fil dentaire dans la trousse. Théorie, pour l’instant."],
  },
  {
    kind: "note", id: "note-wifi-maison", title: "Wi-Fi du salon", at: "Épinglée", notify: false,
    body: ["Réseau : Biscotte-5G", "Le mot de passe est sous la box.", "Camille dit que c’est « évident ». Ça ne l’est pas."],
  },
  {
    kind: "note", id: "note-loyer", title: "Loyer", at: "Le 5", notify: false,
    body: ["Prélèvement le 5. L’agence appelle ça « harmonisation ».", "Traduction : la moquette sent encore le chou.", "Ne pas répondre au mail avant d’avoir bu un café."],
  },
  {
    kind: "note", id: "note-playlist", title: "À passer à Jojo", at: "Avant la soirée", notify: false,
    body: ["Pas le même tube deux fois.", "Un truc où on entend les paroles.", "Il n’écoutera pas. Noter quand même."],
  },
  {
    kind: "note", id: "note-mamie", title: "Pour Mamie", at: "Dimanche", notify: false,
    body: ["Des chaussons. Pas connectés. Pas rose bonbon.", "Le cake penche : dire « artisanal », pas « accident ».", "Rappeler. Pour de vrai, pas « en rentrant »."],
  },
  {
    // Mercredi 25, nuit d’insomnie (bible §1.2) : « 2 h du matin » sans date se lisait comme cette nuit.
    kind: "note", id: "note-demission", title: "Brouillon", at: "Mer. 2:04", notify: false,
    body: ["« Je poursuis d’autres synergies. » Trop lisse.", "« Je m’en vais. » Trop vrai.", "Garder les deux. Envoyer aucun."],
  },

  {
    kind: "mail", id: "mail-gardien", from: "Gardien Beffroi", fromAddr: "gardien@residence-beffroi.fr",
    subject: "Harmonisation des parties communes", at: "Lun. 9:18", notify: false,
    body: [
      "Madame, Monsieur,",
      "Une odeur persiste dans le hall du bâtiment B. Merci de ne plus entreposer de plats, même couverts, même « pour cinq minutes ».",
      "L’ascenseur sera en révision jeudi matin. Prévoir les escaliers, ou la patience.",
      "Cordialement, le gardien qui a déjà tout senti.",
    ],
  },
  {
    kind: "mail", id: "mail-mutuelle", from: "Mutuelle Nord-Sourire", fromAddr: "ne-pas-repondre@nord-sourire.fr",
    subject: "Vos lunettes vous attendent depuis mars", at: "Mar. 8:12", notify: false,
    body: [
      "Bonjour Maxime,",
      "Le remboursement est prêt. Le magasin aussi. Les lunettes, elles, prennent la poussière avec dignité.",
      "Connectez-vous à votre espace. Le mot de passe est celui que vous avez oublié en mars.",
    ],
  },
  {
    kind: "mail", id: "mail-tram", from: "Valmont Mobilité", fromAddr: "infos@valmont-mobilite.fr",
    subject: "Ligne A · dimanche au ralenti", at: "Hier 7:02", notify: false,
    body: [
      "Bonjour,",
      "Travaux entre République et le CHU. Un tram toutes les douze minutes.",
      "Les abribus ne sont pas plus grands. Les parapluies, si vous en avez encore un.",
    ],
  },
  {
    kind: "mail", id: "mail-yannick", from: "Yannick · Proxi", fromAddr: "yannick@proxi-beffroi.fr",
    subject: "Votre plat est sur le frigo", at: "Hier 19:06", notify: false,
    body: [
      "Maxime,",
      "Je l’ai mis au-dessus des conserves. Il prend de la place et des avis.",
      "Passez avant 20 h, ou j’ouvre une dégustation. Je plaisante à moitié.",
      "Yannick",
    ],
  },
  {
    kind: "mail", id: "mail-dentiste", from: "Cabinet El Yazidi", fromAddr: "accueil@cabinet-elyazidi.fr",
    subject: "Rappel : jeudi 14 h 30", at: "Mer. 11:40", notify: false,
    body: [
      "Bonjour Monsieur Duroc,",
      "Merci de confirmer. En cas d’empêchement, le secrétariat répond le matin.",
      "Pensez à la carte de mutuelle. Celle de mars, pas la photo floue dans la galerie.",
    ],
  },
  {
    kind: "weather", id: "weather", notify: false,
    city: "Valmont-sur-Deûle", now: 9, min: 6, max: 11, sky: "Pluie",
    quip: "Le ciel a choisi le gris. Max aussi, mais plus tard.",
    hours: [
      { h: "7 h", t: 8, sky: "pluie" },
      { h: "9 h", t: 9, sky: "pluie" },
      { h: "12 h", t: 11, sky: "averse" },
      { h: "15 h", t: 10, sky: "nuage" },
      { h: "18 h", t: 8, sky: "pluie" },
      { h: "21 h", t: 7, sky: "lune" },
    ],
    days: [
      { d: "Sam.", min: 6, max: 11, sky: "pluie", rain: 80 },
      { d: "Dim.", min: 5, max: 10, sky: "averse", rain: 60 },
      { d: "Lun.", min: 4, max: 9, sky: "nuage", rain: 30 },
      { d: "Mar.", min: 3, max: 8, sky: "pluie", rain: 70 },
      { d: "Mer.", min: 5, max: 11, sky: "nuage", rain: 20 },
    ],
    cards: [
      { title: "Ressenti", value: "6°", note: "Le vent du quai n’a pas lu le thermomètre." },
      { title: "Humidité", value: "91 %", note: "Les vitres du tram sont des aquariums." },
      { title: "Vent", value: "22 km/h", note: "Direction le commissariat, comme tout le monde." },
      { title: "UV", value: "0", note: "Novembre. Le soleil a démissionné." },
    ],
  },
  {
    kind: "calendar", id: "calendar", notify: false,
    events: [
      { id: "ev-dentiste", date: "2026-11-26", time: "14:30", title: "Dentiste", place: "Rue Pasteur", color: "#0a84ff", note: "Carte de mutuelle. Pas la photo floue." },
      { id: "ev-disco", date: "2026-11-27", time: "20:00", title: "Synergie Disco Night", place: "Domaine de la Colombière", color: "#bf5af2", note: "Dress code : disco. Jojo insiste." },
      { id: "ev-mamie", date: "2026-11-29", time: "11:00", title: "Mamie Josette", place: "Chez elle", color: "#ff9f0a", note: "Le cake penche. Dire artisanal." },
      { id: "ev-loyer", date: "2026-12-05", title: "Loyer", color: "#ff453a", note: "L’agence appelle ça une harmonisation." },
    ],
  },
];

export const BASE: string[] = [
  "note-dentiste", "note-wifi-maison", "note-loyer", "note-playlist", "note-mamie", "note-demission",
  "mail-gardien", "mail-mutuelle", "mail-tram", "mail-yannick", "mail-dentiste",
  "weather", "calendar",
];

export const STEPS: Record<string, Step[]> = {};
