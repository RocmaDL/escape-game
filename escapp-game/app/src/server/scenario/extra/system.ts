import "server-only";
import type { CalendarItem } from "@/shared/types";
import type { ForecastCity, Sky } from "@/shared/perso";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Applis système de la vie de Max : mails déjà lus, Météo, Calendrier, Horloge, Réglages
// (docs/audit/03-perso.md §3.6 à §3.10, bible §1 à §9). Livrés avec le téléphone, sans pastille.
// Libellés iOS sobres ; l’humour reste dans ce que Max a écrit, nommé ou programmé.
// Règle : rien n’horodate une action de Max entre 0:30 et 7:00 (bible §10.1).
// Les notes ont rejoint ./perso.ts. [Proposition] = ajout hors bible.

// ————————————————————————————————— Mails

const MAILS: ItemDef[] = [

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
];

// ————————————————————————————————— Météo

// Widget de l’accueil (lit city, now, min, max, sky) : gardé tel quel, textes sobres.
const WEATHER: ItemDef = {
  kind: "weather", id: "weather", notify: false,
  city: "Valmont-sur-Deûle", now: 9, min: 6, max: 11, sky: "Pluie",
  quip: "Pluie jusqu’à 11 h, puis averses. Rafales jusqu’à 45 km/h.",
  summary: "Pluie jusqu’à 11 h, puis averses. Rafales jusqu’à 45 km/h.",
  precip24h: "14 mm",
  hours: [
    { h: "7 h", t: 9, sky: "pluie" },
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
    { title: "Ressenti", value: "6°", note: "Le vent rend la température plus froide." },
    { title: "Humidité", value: "91 %", note: "Le point de rosée est de 8° en ce moment." },
    { title: "Vent", value: "22 km/h", note: "Rafales jusqu’à 45 km/h." },
    { title: "Indice UV", value: "0", note: "Faible pour le reste de la journée." },
  ],
};

/** Heures d’une ville : de 7 h samedi à 8 h dimanche, d’après une courbe et un ciel par tranche. */
function hoursOf(temps: number[], sky: (h: number, d: number) => Sky, rain?: (h: number, d: number) => number | undefined) {
  const out: ForecastCity["hours"] = [];
  for (let i = 0; i < temps.length; i++) {
    const h = (7 + i) % 24;
    const d = 7 + i >= 24 ? 1 : 0;
    out.push({ d, h, t: temps[i], sky: sky(h, d), rain: rain?.(h, d) });
  }
  return out;
}

const night = (h: number) => h >= 17 || h < 8;

const CITIES: ForecastCity[] = [
  {
    name: "Valmont-sur-Deûle", sub: "Ma position", offset: 0, now: 9, sky: "pluie", skyLabel: "Pluie", hi: 11, lo: 6,
    bg: "linear-gradient(180deg, #4a5568 0%, #2d3646 45%, #1a2029 100%)",
    summary: "Pluie jusqu’à 11 h, puis averses. Rafales jusqu’à 45 km/h.",
    alert: { title: "Vigilance jaune · Pluie-inondation", text: "Cumuls de 15 à 25 mm sur le Nord, débordements de fossés possibles. Jusqu’à dimanche 12:00.", source: "Météo Nord" },
    sun: { rise: "8:24", set: "16:42" },
    hours: hoursOf(
      [9, 9, 9, 10, 10, 11, 11, 11, 10, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 6, 6, 5, 5, 6, 6, 6],
      (h, d) => (d === 0 && h <= 10 ? "pluie" : d === 0 && h <= 15 ? (h % 2 ? "averse" : "nuage") : d === 0 && h <= 20 ? "pluie" : night(h) ? "nuit-nuage" : "nuage"),
      (h, d) => (d === 0 && h <= 10 ? 90 : d === 0 && h <= 15 ? 60 : d === 0 && h <= 20 ? 80 : 40),
    ),
    days: [
      { d: "Auj.", lo: 6, hi: 11, sky: "pluie", rain: 80 },
      { d: "Dim.", lo: 5, hi: 10, sky: "averse", rain: 60 },
      { d: "Lun.", lo: 4, hi: 9, sky: "nuage" },
      { d: "Mar.", lo: 3, hi: 8, sky: "pluie", rain: 70 },
      { d: "Mer.", lo: 5, hi: 11, sky: "eclaircie" },
      { d: "Jeu.", lo: 4, hi: 9, sky: "pluie", rain: 60 },
      { d: "Ven.", lo: 2, hi: 7, sky: "nuage" },
      { d: "Sam.", lo: 1, hi: 6, sky: "brouillard" },
      { d: "Dim.", lo: 3, hi: 7, sky: "pluie", rain: 50 },
      { d: "Lun.", lo: 4, hi: 8, sky: "nuage" },
    ],
    cards: [
      { title: "Précipitations", value: "14 mm", note: "Au cours des dernières 24 h. 6 mm attendus dans les prochaines 24 h." },
      { title: "Ressenti", value: "6°", note: "Le vent rend la température plus froide." },
      { title: "Humidité", value: "91 %", note: "Le point de rosée est de 8° en ce moment." },
      { title: "Vent", value: "22 km/h", note: "Rafales jusqu’à 45 km/h · Sud-ouest" },
      { title: "Visibilité", value: "6 km", note: "La pluie réduit la visibilité." },
      { title: "Pression", value: "1 004 hPa", note: "En baisse." },
      { title: "Indice UV", value: "0", note: "Faible pour le reste de la journée." },
      { title: "Qualité de l’air", value: "22", note: "Bonne. Comparable à hier à la même heure." },
    ],
  },
  {
    name: "Roubaix", offset: 0, now: 9, sky: "pluie", skyLabel: "Pluie", hi: 11, lo: 6,
    bg: "linear-gradient(180deg, #4a5568 0%, #2a3240 100%)",
    summary: "Pluie ce matin, averses l’après-midi. Accalmie dimanche en fin de matinée.",
    sun: { rise: "8:23", set: "16:41" },
    hours: hoursOf([9, 9, 10, 10, 11, 11, 11, 10, 10, 9, 8, 8, 7, 7, 7, 6, 6, 6, 6, 5, 5, 5, 5, 5, 6, 6], (h, d) => (d === 0 && h < 12 ? "pluie" : d === 0 && h < 17 ? "averse" : night(h) ? "nuit-nuage" : "nuage")),
    days: [
      { d: "Auj.", lo: 6, hi: 11, sky: "pluie", rain: 80 },
      { d: "Dim.", lo: 5, hi: 10, sky: "eclaircie", rain: 30 },
      { d: "Lun.", lo: 4, hi: 9, sky: "nuage" },
      { d: "Mar.", lo: 3, hi: 8, sky: "pluie", rain: 70 },
      { d: "Mer.", lo: 5, hi: 10, sky: "nuage" },
      { d: "Jeu.", lo: 4, hi: 9, sky: "pluie", rain: 60 },
      { d: "Ven.", lo: 2, hi: 7, sky: "nuage" },
      { d: "Sam.", lo: 1, hi: 6, sky: "brouillard" },
      { d: "Dim.", lo: 3, hi: 7, sky: "pluie" },
      { d: "Lun.", lo: 4, hi: 8, sky: "nuage" },
    ],
  },
  {
    name: "Wimereux", offset: 0, now: 10, sky: "vent", skyLabel: "Vent fort", hi: 11, lo: 8,
    bg: "linear-gradient(180deg, #52606d 0%, #2f3a45 100%)",
    summary: "Vent fort sur la côte toute la journée. Rafales jusqu’à 70 km/h.",
    sun: { rise: "8:31", set: "16:45" },
    hours: hoursOf([10, 10, 10, 11, 11, 11, 11, 11, 10, 10, 9, 9, 9, 9, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 9, 9], (h) => (night(h) ? "nuit-nuage" : "vent")),
    days: [
      { d: "Auj.", lo: 8, hi: 11, sky: "vent" },
      { d: "Dim.", lo: 7, hi: 10, sky: "averse", rain: 60 },
      { d: "Lun.", lo: 6, hi: 9, sky: "nuage" },
      { d: "Mar.", lo: 5, hi: 9, sky: "pluie", rain: 70 },
      { d: "Mer.", lo: 6, hi: 10, sky: "vent" },
      { d: "Jeu.", lo: 6, hi: 9, sky: "pluie", rain: 60 },
      { d: "Ven.", lo: 4, hi: 8, sky: "nuage" },
      { d: "Sam.", lo: 3, hi: 7, sky: "nuage" },
      { d: "Dim.", lo: 4, hi: 8, sky: "averse" },
      { d: "Lun.", lo: 5, hi: 9, sky: "vent" },
    ],
  },
  {
    name: "Biarritz", offset: 0, now: 13, sky: "soleil", skyLabel: "Ensoleillé", hi: 17, lo: 11,
    bg: "linear-gradient(180deg, #2f80ed 0%, #56a8f5 60%, #89c4f4 100%)",
    summary: "Ensoleillé toute la journée. Températures douces pour la saison.",
    sun: { rise: "8:21", set: "17:20" },
    hours: hoursOf([12, 13, 14, 15, 16, 17, 17, 17, 16, 15, 14, 13, 13, 12, 12, 12, 11, 11, 11, 11, 11, 11, 11, 11, 12, 13], (h) => (night(h) ? "lune" : "soleil")),
    days: [
      { d: "Auj.", lo: 11, hi: 17, sky: "soleil" },
      { d: "Dim.", lo: 11, hi: 18, sky: "soleil" },
      { d: "Lun.", lo: 10, hi: 17, sky: "eclaircie" },
      { d: "Mar.", lo: 10, hi: 16, sky: "soleil" },
      { d: "Mer.", lo: 9, hi: 16, sky: "soleil" },
      { d: "Jeu.", lo: 10, hi: 15, sky: "eclaircie" },
      { d: "Ven.", lo: 9, hi: 15, sky: "soleil" },
      { d: "Sam.", lo: 8, hi: 14, sky: "nuage" },
      { d: "Dim.", lo: 9, hi: 15, sky: "soleil" },
      { d: "Lun.", lo: 10, hi: 16, sky: "soleil" },
    ],
  },
  {
    name: "Dubaï", offset: 180, now: 27, sky: "soleil", skyLabel: "Ensoleillé", hi: 31, lo: 23,
    bg: "linear-gradient(180deg, #1e6fd9 0%, #4c9be8 60%, #9fd0f5 100%)",
    summary: "Ensoleillé. Vent faible.",
    sun: { rise: "6:44", set: "17:28" },
    hours: hoursOf([27, 28, 29, 30, 31, 31, 31, 30, 29, 28, 27, 26, 25, 25, 24, 24, 24, 23, 23, 23, 23, 24, 25, 26, 27, 28], (h) => ((h + 3) % 24 >= 18 || (h + 3) % 24 < 7 ? "lune" : "soleil")),
    days: [
      { d: "Auj.", lo: 23, hi: 31, sky: "soleil" },
      { d: "Dim.", lo: 23, hi: 30, sky: "soleil" },
      { d: "Lun.", lo: 22, hi: 30, sky: "soleil" },
      { d: "Mar.", lo: 22, hi: 29, sky: "soleil" },
      { d: "Mer.", lo: 21, hi: 29, sky: "eclaircie" },
      { d: "Jeu.", lo: 21, hi: 28, sky: "soleil" },
      { d: "Ven.", lo: 21, hi: 28, sky: "soleil" },
      { d: "Sam.", lo: 20, hi: 28, sky: "soleil" },
      { d: "Dim.", lo: 20, hi: 27, sky: "soleil" },
      { d: "Lun.", lo: 21, hi: 28, sky: "soleil" },
    ],
  },
];

const FORECAST: ItemDef = { kind: "forecast", id: "forecast", notify: false, cities: CITIES };

// ————————————————————————————————— Calendrier
//
// Récurrence (lue par client/apps/calendrier.tsx) : « weekly » ou « yearly », options
// « ;until=AAAA-MM-JJ » et « ;except=AAAA-MM-JJ,AAAA-MM-JJ ». `end` = heure de fin (le lendemain
// si elle est plus tôt que le début). Les événements sont triés : le widget de l’accueil prend le
// premier à partir du dimanche 29.

type Ev = CalendarItem["events"][number];
const SYN = "Tour Synergie, parvis de la Synergie";
const EVENTS: Ev[] = [
  // ——— récurrents
  { id: "ev-point", date: "2024-01-16", time: "9:30", end: "10:00", title: "Point synergie hebdo", cal: "synergex", place: "Salle Harmonie, 4e étage", organizer: "J.-B. Hautecœur", recur: "weekly;until=2027-02-23" },
  {
    // Bible §2.3 : refusé chaque semaine (motif de la lettre de licenciement).
    id: "ev-jeudi", date: "2024-01-18", time: "17:00", end: "18:30", title: "Jeudi Synergie", cal: "synergex", place: SYN, status: "declined",
    organizer: "Direction de la communication", note: "Atelier briques, yoga de bureau, blind test corporate. Présence vivement souhaitée.",
    recur: "weekly;until=2027-02-25;except=2024-10-31,2026-10-29,2026-11-05,2026-11-19",
  },
  // Bible §4.3 et §10.3 : gardes de nuit de Camille les lundis, jeudis, vendredis et samedis.
  { id: "ev-garde-lun", date: "2026-10-05", time: "20:00", end: "8:00", title: "Garde de nuit 🌙", cal: "gardes", place: "CHU de Valmont, urgences", recur: "weekly;until=2026-12-31" },
  { id: "ev-garde-jeu", date: "2026-10-01", time: "20:00", end: "8:00", title: "Garde de nuit 🌙", cal: "gardes", place: "CHU de Valmont, urgences", recur: "weekly;until=2026-12-31;except=2026-12-24,2026-12-31" },
  { id: "ev-garde-ven", date: "2026-10-02", time: "20:00", end: "8:00", title: "Garde de nuit 🌙", cal: "gardes", place: "CHU de Valmont, urgences", recur: "weekly;until=2026-12-31;except=2026-12-25" },
  { id: "ev-garde-sam", date: "2026-10-03", time: "20:00", end: "8:00", title: "Garde de nuit 🌙", cal: "gardes", place: "CHU de Valmont, urgences", recur: "weekly;until=2026-12-31" },
  // Anniversaires (bible §4 et §10.3).
  { id: "ev-anniv-camille", date: "2022-05-21", title: "Anniversaire de ❤️ Camille", cal: "anniv", allDay: true, recur: "yearly" },
  { id: "ev-anniv-jojo", date: "2022-07-07", title: "Anniversaire de Jojo le Boss", cal: "anniv", allDay: true, recur: "yearly" },
  { id: "ev-anniv-maman", date: "2022-08-02", title: "Anniversaire de Maman 🙏", cal: "anniv", allDay: true, recur: "yearly" },
  { id: "ev-anniv-gaetan", date: "2023-02-02", title: "Anniversaire de Gaëtan", cal: "anniv", allDay: true, recur: "yearly" },
  { id: "ev-anniv-mamie", date: "2022-11-29", title: "Anniversaire de Mamie Josette", cal: "anniv", allDay: true, recur: "yearly" },
  // ——— jours fériés
  { id: "ev-toussaint", date: "2026-11-01", title: "Toussaint", cal: "feries", allDay: true },
  { id: "ev-armistice", date: "2026-11-11", title: "Armistice 1918", cal: "feries", allDay: true },
  { id: "ev-noel-ferie", date: "2026-12-25", title: "Noël", cal: "feries", allDay: true },
  { id: "ev-an", date: "2027-01-01", title: "Jour de l’an", cal: "feries", allDay: true },
  // ——— ponctuels
  { id: "ev-halloween-24", date: "2024-10-31", time: "17:00", end: "18:30", title: "Jeudi Synergie : Halloween (déguisement obligatoire)", cal: "synergex", place: SYN, status: "declined", organizer: "Direction de la communication" },
  { id: "ev-barbier-1", date: "2026-10-03", time: "10:00", end: "10:30", title: "Kev Barbier ✂️", cal: "perso", place: "Kev Barbier" },
  { id: "ev-veto", date: "2026-10-06", time: "18:15", end: "18:45", title: "Vaccin de Biscotte", cal: "perso", place: "Clinique des 4 pattes, 18 rue Pasteur", alert: "1 h avant", note: "La caisse est dans le placard de l’entrée. Elle le sait." },
  { id: "ev-maman-oct", date: "2026-10-25", time: "12:30", end: "15:00", title: "Déjeuner chez Maman", cal: "perso", place: "18 rue du Marché", note: "Gratin." },
  { id: "ev-halloween-26", date: "2026-10-29", time: "17:00", end: "18:30", title: "Jeudi Synergie : Halloween (déguisement obligatoire)", cal: "synergex", place: SYN, status: "declined", organizer: "Direction de la communication" },
  { id: "ev-halloween-martine", date: "2026-10-31", time: "20:00", end: "23:30", title: "Halloween chez Martine", cal: "perso", place: "31 rue Jean-Jaurès", note: "Jojo : « déguisement obligatoire, ma mère aussi »." },
  { id: "ev-briques", date: "2026-11-05", time: "17:00", end: "18:30", title: "Jeudi Synergie : atelier briques", cal: "synergex", place: SYN, status: "declined", organizer: "Direction de la communication" },
  { id: "ev-mamie-nov", date: "2026-11-08", time: "12:00", end: "16:00", title: "Déjeuner chez Mamie Josette", cal: "perso", place: "Roubaix, quartier de l’Épeule" },
  { id: "ev-comite", date: "2026-11-12", time: "9:30", end: "11:00", title: "Comité synergie T4", cal: "synergex", place: "Salle Harmonie, 4e étage", organizer: "J.-B. Hautecœur", note: "Ordre du jour : à définir en séance." },
  { id: "ev-barbier-2", date: "2026-11-14", time: "10:00", end: "10:30", title: "Kev Barbier ✂️", cal: "perso", place: "Kev Barbier" },
  { id: "ev-blindtest", date: "2026-11-19", time: "17:00", end: "18:30", title: "Jeudi Synergie : blind test corporate", cal: "synergex", place: SYN, status: "declined", organizer: "Direction de la communication" },
  { id: "ev-dentiste", date: "2026-11-26", time: "14:30", end: "15:00", title: "Dentiste", cal: "perso", place: "Dr El Yazidi, rue Pasteur", status: "cancelled", note: "Carte de mutuelle. Pas la photo floue." },
  // Bible §7, 57 : invitation du 12 novembre, réponse « Oui ».
  { id: "ev-disco", date: "2026-11-27", time: "20:00", end: "0:00", title: "Synergie Disco Night 🕺", cal: "synergex", place: "Domaine de la Colombière, route de la Colombière", organizer: "Synergex Events", note: "Dress code : disco. Y aller 1 h, pas plus." },
  // Premier événement à partir du dimanche 29 : celui que montre le widget de l’accueil.
  { id: "ev-mamie", date: "2026-11-29", time: "11:00", end: "16:00", title: "Mamie Josette 🎂 92 ans", cal: "perso", place: "Roubaix, quartier de l’Épeule", alert: "1 h avant", note: "Les chaussons. Le cake penche : dire « artisanal ». NE PAS OUBLIER CETTE ANNÉE." },
  { id: "ev-loyer", date: "2026-12-05", title: "Loyer", cal: "perso", allDay: true, note: "Prélèvement Agence Deûle Immo, 980 €." },
  { id: "ev-repas-noel", date: "2026-12-11", time: "19:30", end: "23:00", title: "Repas de Noël Synergex 🎄", cal: "synergex", place: "Brasserie de la Tour", organizer: "Synergex Events" },
  { id: "ev-barbier-3", date: "2026-12-12", time: "10:00", end: "10:30", title: "Kev Barbier ✂️", cal: "perso", place: "Kev Barbier" },
  { id: "ev-marche", date: "2026-12-13", time: "16:00", end: "19:00", title: "Marché de Noël avec Camille", cal: "perso", place: "Grand-Place de Valmont" },
  { id: "ev-reveillon", date: "2026-12-24", time: "19:00", end: "23:30", title: "Réveillon chez Maman 🎄", cal: "perso", place: "18 rue du Marché", note: "Mamie vient. Le pull de l’an dernier, au cas où." },
  { id: "ev-noel-delattre", date: "2026-12-25", time: "12:30", end: "18:00", title: "Noël chez les Delattre", cal: "perso", place: "Marcq-en-Barœul" },
  { id: "ev-raclette", date: "2026-12-31", time: "20:00", end: "23:59", title: "Raclette chez Martine (4e édition)", cal: "perso", place: "31 rue Jean-Jaurès", note: "Ne pas s’endormir avant minuit. (Tradition : si.)" },
  { id: "ev-entretien", date: "2027-01-21", time: "10:00", end: "11:00", title: "Entretien annuel", cal: "synergex", place: "Bureau de J.-B. Hautecœur", organizer: "Ressources humaines" },
  { id: "ev-concert", date: "2027-02-14", time: "20:00", end: "23:00", title: "Concert Disco Revival 🪩 (SURPRISE)", cal: "perso", place: "Le Colisée de Valmont", alert: "1 jour avant", note: "2 places, rang F. Ne RIEN dire à Camille." },
];
EVENTS.sort((a, b) => (a.date + (a.allDay ? " 00" : ` ${(a.time ?? "").padStart(5, "0")}`)).localeCompare(b.date + (b.allDay ? " 00" : ` ${(b.time ?? "").padStart(5, "0")}`)));

const CALENDAR: ItemDef = {
  kind: "calendar", id: "calendar", notify: false,
  calendars: [
    { id: "perso", name: "Perso", color: "#0a84ff" },
    { id: "synergex", name: "Synergex", color: "#bf5af2" },
    { id: "gardes", name: "Gardes de Camille", color: "#ff6b81", shared: "❤️ Camille" },
    { id: "anniv", name: "Anniversaires", color: "#8e8e93" },
    { id: "feries", name: "Jours fériés", color: "#34c759" },
  ],
  events: EVENTS,
};

// ————————————————————————————————— Horloge (bible §2.4 : réveil 7:40, « encore 5 min » jusqu’à 7:58)

const CLOCK: ItemDef = {
  kind: "clock", id: "clock", notify: false,
  sound: "Disco Synergie",
  alarms: [
    { time: "7:40", label: "Réveil", days: "Lun. au ven.", on: true },
    { time: "7:45", label: "Encore 5 min", days: "Lun. au ven.", on: true },
    { time: "7:50", label: "Encore 5 min (vraiment)", days: "Lun. au ven.", on: true },
    { time: "7:58", label: "DERNIÈRE CHANCE", days: "Lun. au ven.", on: true },
    { time: "9:30", label: "Grasse matinée terminée", days: "Week-end", on: false },
    { time: "10:15", label: "Partir chez Mamie 🎂 (NE PAS OUBLIER)", days: "Dimanche", on: true },
    { time: "16:55", label: "Partir avant le Jeudi Synergie", days: "Jeudi", on: true },
    { time: "18:55", label: "Croquettes Biscotte (19 h PILE)", days: "Tous les jours", on: true },
    { time: "19:40", label: "Bisou à Camille avant sa garde", days: "Lun., jeu., ven., sam.", on: true },
  ],
  cities: [
    { name: "Valmont-sur-Deûle", offset: 0 },
    { name: "Dubaï", offset: 180 },
  ],
  timers: [
    { label: "Pâtes au beurre", sec: 9 * 60 },
    { label: "Thé de Camille", sec: 3 * 60 },
    { label: "Lessive", sec: 45 * 60 },
    { label: "Sieste", sec: 20 * 60 },
  ],
};

// ————————————————————————————————— Réglages

const I = (bg: string, g?: string, char?: string) => ({ bg, g, char });
const SETTINGS: ItemDef = {
  kind: "settings", id: "settings", notify: false,
  account: { name: "Maxime Duroc", sub: "Identifiant Nuage+, contenu multimédia et achats", email: "max.duroc@gmaille.fr", initials: "MD" },
  banner: { title: "Stockage Nuage+ saturé", text: "Vos photos et vidéos ne sont plus sauvegardées.", to: "nuage" },
  wifiKnown: [
    { name: "Biscotte-5G", note: "Domicile" },
    { name: "Synergex-Guest" },
    { name: "Box-de-Maman" },
    { name: "Proxi-Clients" },
    { name: "CHU-Valmont-Visiteurs" },
    { name: "JojoLeBoss_5G" },
    { name: "Gite-Les-Mouettes" },
    { name: "HetKleineHuis-Guest" },
  ],
  storage: {
    used: "62,7 Go sur 64 Go utilisés", total: "64 Go",
    parts: [
      { label: "Photos", size: 36.4, color: "#ffcc00" },
      { label: "Messages", size: 8.9, color: "#30d158" },
      { label: "Applications", size: 9.1, color: "#ff453a" },
      { label: "jOS", size: 6.8, color: "#8e8e93" },
      { label: "Données système", size: 1.5, color: "#c7c7cc" },
    ],
    apps: [
      { name: "Galerie", size: "36,4 Go" },
      { name: "WhatsUp", size: "6,1 Go", note: "Grandes pièces jointes : Maman 🙏, 1,9 Go" },
      { name: "Messages", size: "2,8 Go" },
      { name: "Instagrim", size: "1,9 Go" },
      { name: "Spotifaille", size: "1,4 Go" },
      { name: "Facebouc", size: "812 Mo" },
      { name: "Candy Crouche", size: "640 Mo" },
      { name: "Mapz", size: "410 Mo" },
      { name: "Gmaille", size: "388 Mo" },
      { name: "LinkedOut", size: "214 Mo" },
    ],
  },
  // Niveau par heure, de vendredi 7 h à samedi 6 h (24 valeurs), puis la recharge en direct.
  battery: {
    hours: [100, 97, 93, 89, 85, 81, 78, 74, 70, 66, 61, 52, 46, 37, 31, 24, 11, 5, 1, 1, 1, 1, 1, 1],
    health: "79 %",
    note: "Le mode économie d’énergie s’est activé automatiquement à 1 %.",
    usage: [
      { app: "Instagrim", pct: 24 },
      { app: "WhatsUp", pct: 19 },
      { app: "Mapz", pct: 17, note: "Localisation en arrière-plan" },
      { app: "Appareil photo", pct: 11 },
      { app: "Écran d’accueil et de verrouillage", pct: 9 },
      { app: "Spotifaille", pct: 7, note: "Audio" },
      { app: "Gmaille", pct: 6 },
      { app: "Messages", pct: 4 },
      { app: "Facebouc", pct: 3 },
    ],
  },
  // Vendredi 27, minutes par heure (de 0 h à 23 h) : rien la nuit d’avant, rien après minuit.
  screentime: {
    avg: "6 h 48", yesterday: "9 h 12",
    byHour: [0, 0, 0, 0, 0, 0, 0, 14, 22, 18, 16, 19, 31, 17, 14, 15, 23, 28, 44, 56, 38, 41, 52, 41],
    apps: [
      { app: "Instagrim", time: "2 h 31" },
      { app: "WhatsUp", time: "1 h 47" },
      { app: "Gmaille", time: "38 min" },
      { app: "Messages", time: "34 min" },
      { app: "Appareil photo", time: "22 min" },
      { app: "Facebouc", time: "12 min" },
      { app: "LinkedOut", time: "9 min" },
    ],
    pickups: "187", notifs: "312", notifTop: "Maman 🙏 : 41",
  },
  pages: [
    {
      id: "nuage", title: "Nuage+",
      intro: { icon: I("#0a84ff", "storage"), title: "Stockage Nuage+ saturé", text: "Vous avez utilisé 5 Go sur 5 Go. Vos photos, vidéos et sauvegardes ne sont plus envoyées dans Nuage+." },
      groups: [
        { header: "Stockage", rows: [{ label: "Photos", value: "4,1 Go" }, { label: "Sauvegardes", value: "0,6 Go" }, { label: "Gmaille", value: "0,3 Go" }, { label: "Passer à Nuage+ 50 Go", value: "0,99 € par mois", action: "blue" }] },
        { header: "Apps utilisant Nuage+", rows: [{ label: "Photos", value: "En pause" }, { label: "Notes", value: "Activé" }, { label: "Rappels", value: "Activé" }, { label: "Calendrier", value: "Activé" }, { label: "Contacts", value: "Activé" }] },
        { footer: "Dernière sauvegarde réussie : 14 août 2025.", rows: [{ label: "Sauvegarde Nuage+", value: "Désactivée" }] },
      ],
    },
    {
      id: "compte", title: "Identifiant Nuage+", special: "account",
      groups: [
        { rows: [{ label: "Informations personnelles", to: "compte-infos" }, { label: "Connexion et sécurité", value: "max.duroc@gmaille.fr" }, { label: "Paiement et livraison", value: "Crédit Nordique" }, { label: "Abonnements", value: "2" }] },
        { rows: [{ label: "Nuage+", value: "5 Go", to: "nuage" }, { label: "Partage familial", value: "❤️ Camille" }, { label: "Localiser", value: "Activé", to: "outes-r" }] },
        { header: "Appareils", rows: [{ label: "jPhone de Max 🕺", sub: "Ce jPhone 12" }, { label: "jMontre de Max", sub: "jMontre Série 6" }] },
        { rows: [{ label: "Déconnexion", action: "red" }] },
      ],
    },
    {
      id: "compte-infos", title: "Informations personnelles",
      groups: [{ rows: [{ label: "Nom", value: "Maxime Duroc" }, { label: "Date de naissance", value: "14/03/1994" }, { label: "Préférences de communication", value: "Aucune" }] }],
    },
    { id: "outes-r", title: "Localiser", groups: [{ footer: "Vos proches peuvent voir la position de ce jPhone dans OùT’es.", rows: [{ label: "Localiser mon jPhone", toggle: true }, { label: "Envoyer la dernière position", toggle: true }, { label: "Partager ma position", toggle: true }] }] },
    { id: "wifi", title: "Wi-Fi", special: "wifi", groups: [] },
    {
      id: "bluetooth", title: "Bluetooth",
      groups: [
        { rows: [{ label: "Bluetooth", toggle: true }], footer: "Ce jPhone est visible sous le nom « jPhone de Max 🕺 »." },
        { header: "Mes appareils", rows: [{ label: "jPods de Camille", value: "Non connecté" }, { label: "JOJO BOOM 🔊", value: "Non connecté" }, { label: "jMontre de Max", value: "Non connecté" }, { label: "Autoradio Clio", value: "Non connecté" }, { label: "Enceinte cuisine", value: "Non connecté" }] },
        { header: "Autres appareils", rows: [{ label: "Recherche…", sub: "" }] },
      ],
    },
    {
      id: "cellulaire", title: "Réseau cellulaire",
      groups: [
        { rows: [{ label: "Données cellulaires", toggle: true }, { label: "Options", value: "Itinérance désactivée" }, { label: "Réseau", value: "Orangina Mobile" }] },
        { header: "Données cellulaires", rows: [{ label: "Période actuelle", value: "41,2 Go" }, { label: "Instagrim", value: "12,4 Go" }, { label: "WhatsUp", value: "6,8 Go" }, { label: "Spotifaille", value: "5,1 Go" }, { label: "Facebouc", value: "2,2 Go" }, { label: "Mapz", value: "1,1 Go" }, { label: "Gmaille", value: "640 Mo" }], footer: "Depuis le 1er novembre." },
      ],
    },
    { id: "partage", title: "Partage de connexion", groups: [{ rows: [{ label: "Autoriser d’autres utilisateurs", toggle: false }, { label: "Mot de passe Wi-Fi", value: "••••••••" }], footer: "Les autres utilisateurs peuvent rechercher votre réseau partagé sous le nom « jPhone de Max 🕺 »." }] },
    {
      id: "notifications", title: "Notifications",
      groups: [
        { rows: [{ label: "Afficher les aperçus", value: "Si déverrouillé" }, { label: "Résumé programmé", value: "8:00 et 18:00" }] },
        {
          header: "Style des notifications",
          rows: [
            { label: "Messages", sub: "Bannières, sons, pastilles", icon: I("#30d158", undefined, "✉") },
            { label: "WhatsUp", sub: "Bannières, sons, pastilles", icon: I("#25d366", undefined, "W") },
            { label: "Gmaille", sub: "Pastilles", icon: I("#ea4335", undefined, "G") },
            { label: "Instagrim", sub: "Résumé programmé", icon: I("#c13584", undefined, "I") },
            { label: "Facebouc", sub: "Désactivées", icon: I("#1877f2", undefined, "f") },
            { label: "Santé", sub: "Bannières", icon: I("#ff2d55", undefined, "♥") },
            { label: "Rappels", sub: "Bannières, sons", icon: I("#0a84ff", undefined, "☰") },
            { label: "LinkedOut", sub: "Désactivées", icon: I("#0a66c2", undefined, "in") },
            { label: "Candy Crouche", sub: "Désactivées", icon: I("#ff6fb5", undefined, "C") },
          ],
        },
      ],
    },
    {
      id: "sons", title: "Sons et vibrations",
      groups: [
        { header: "Sonnerie et alertes", rows: [{ label: "Volume", value: "70 %" }, { label: "Modifier avec les boutons", toggle: true }] },
        { header: "Sons et vibrations", rows: [{ label: "Sonnerie", value: "Disco Synergie" }, { label: "Son des SMS", value: "Bulle" }, { label: "Nouveau message vocal", value: "Écho" }, { label: "Nouveau mail", value: "Aucun" }, { label: "Alertes du calendrier", value: "Carillon" }, { label: "Alertes des rappels", value: "Carillon" }] },
        { rows: [{ label: "Sons du clavier", toggle: false }, { label: "Son du verrouillage", toggle: true }] },
      ],
    },
    {
      id: "concentration", title: "Concentration",
      groups: [
        { rows: [{ label: "Ne pas déranger", value: "Non", icon: I("#5e5ce6", "moon") }, { label: "Sommeil", value: "Programmé", icon: I("#30d158", undefined, "☾") }, { label: "Travail", value: "À la Tour Synergie", icon: I("#bf5af2", undefined, "✦") }, { label: "Conduite", value: "Activée en voiture", icon: I("#0a84ff", undefined, "⛟") }, { label: "Personnel", value: "Désactivé", icon: I("#ff9f0a", undefined, "●") }], footer: "Exception permanente pour Ne pas déranger : Maman 🙏." },
        { rows: [{ label: "Partager entre appareils", toggle: true }, { label: "Statut de concentration", value: "Activé" }] },
      ],
    },
    { id: "temps-ecran", title: "Temps d’écran", special: "screentime", groups: [] },
    {
      id: "general", title: "Général",
      groups: [
        { rows: [{ label: "Informations", to: "infos" }, { label: "Mise à jour logicielle", to: "maj", badge: 1 }] },
        { rows: [{ label: "Stockage du jPhone", to: "stockage" }, { label: "Actualisation en arrière-plan", value: "Wi-Fi et données" }] },
        { rows: [{ label: "Date et heure", to: "date" }, { label: "Clavier", value: "Français (France)" }, { label: "Langue et région", value: "Français" }, { label: "Dictionnaire" }] },
        { rows: [{ label: "Transférer ou réinitialiser le jPhone" }, { label: "Éteindre", action: "blue" }] },
      ],
    },
    {
      id: "infos", title: "Informations",
      groups: [
        { rows: [{ label: "Nom", value: "jPhone de Max 🕺" }, { label: "Version de jOS", value: "19.1" }, { label: "Nom du modèle", value: "jPhone 12" }, { label: "Numéro de modèle", value: "JP12-FR-RC" }, { label: "Numéro de série", value: "F17QX2HN0D52" }] },
        { rows: [{ label: "Chansons", value: "1 284" }, { label: "Vidéos", value: "214" }, { label: "Photos", value: "4 812" }, { label: "Applications", value: "61" }, { label: "Capacité", value: "64 Go" }, { label: "Disponible", value: "1,3 Go" }] },
        { rows: [{ label: "Opérateur", value: "Orangina Mobile 52.1" }, { label: "Numéro", value: "06 39 98 14 03" }, { label: "Adresse Wi-Fi", value: "3C:22:FB:9A:10:7E" }, { label: "Bluetooth", value: "3C:22:FB:9A:0F:D4" }] },
        { header: "Historique des pièces et réparations", rows: [{ label: "Écran", value: "Pièce d’origine" }, { label: "Batterie", value: "Pièce d’origine" }], footer: "Appareil reconditionné." },
      ],
    },
    {
      id: "maj", title: "Mise à jour logicielle",
      intro: { icon: I("#8e8e93", "update"), title: "jOS 19.2", text: "Cette mise à jour apporte des corrections de bugs et des améliorations de sécurité. Espace insuffisant : 5,2 Go nécessaires, 1,3 Go disponibles." },
      groups: [{ rows: [{ label: "Mises à jour automatiques", value: "Activées" }, { label: "Libérer de l’espace", to: "stockage", action: "blue" }] }],
    },
    { id: "stockage", title: "Stockage du jPhone", special: "storage", groups: [] },
    { id: "date", title: "Date et heure", groups: [{ rows: [{ label: "Format 24 heures", toggle: true }, { label: "Réglage automatique", toggle: true }, { label: "Fuseau horaire", value: "Paris" }] }] },
    {
      id: "centre-controle", title: "Centre de contrôle",
      groups: [{ header: "Commandes incluses", rows: [{ label: "Lampe torche" }, { label: "Minuteur" }, { label: "Calculette" }, { label: "Appareil photo" }, { label: "Concentration" }, { label: "Musique" }] }],
    },
    {
      id: "luminosite", title: "Luminosité et affichage",
      groups: [
        { header: "Apparence", rows: [{ label: "Clair", check: false }, { label: "Sombre", check: true }, { label: "Automatique", toggle: false }] },
        { rows: [{ label: "Couleurs adaptatives", toggle: true }, { label: "Lumière du soir", value: "23:00 à 7:00" }, { label: "Verrouillage automatique", value: "30 secondes" }] },
        { rows: [{ label: "Taille du texte" }, { label: "Texte en gras", toggle: false }] },
      ],
    },
    {
      id: "accueil", title: "Écran d’accueil et bibliothèque d’apps",
      groups: [{ header: "Apps récemment téléchargées", rows: [{ label: "Ajouter à l’écran d’accueil", check: false }, { label: "Bibliothèque d’apps uniquement", check: true }] }, { rows: [{ label: "Afficher dans la bibliothèque d’apps", toggle: true }, { label: "Pastilles de notification", toggle: true }] }],
    },
    {
      id: "accessibilite", title: "Accessibilité",
      groups: [
        { header: "Vision", rows: [{ label: "Lecteur d’écran", value: "Non" }, { label: "Zoom", value: "Non" }, { label: "Taille du texte et affichage" }, { label: "Animation", value: "Activée" }] },
        { header: "Physique et moteur", rows: [{ label: "Toucher" }, { label: "Bouton latéral" }] },
        { header: "Audition", rows: [{ label: "Reconnaissance des sons", value: "Désactivée" }] },
      ],
    },
    {
      id: "fond", title: "Fond d’écran",
      groups: [{ header: "Fond actuel", rows: [{ label: "Deûle de nuit", sub: "Écran verrouillé et écran d’accueil", check: true }] }, { header: "Précédents", rows: [{ label: "Biscotte dans le carton", sub: "Utilisé de septembre 2024 à mars 2026" }, { label: "Plage de Biarritz (sous la pluie)", sub: "Juillet 2025, deux jours" }] }],
    },
    {
      id: "code", title: "Reconnaissance faciale et code",
      groups: [
        { header: "Utiliser la reconnaissance faciale pour", rows: [{ label: "Déverrouillage du jPhone", toggle: true }, { label: "jStore", toggle: true }, { label: "Wallette", toggle: true }, { label: "Remplissage auto des mots de passe", toggle: true }] },
        { rows: [{ label: "Configurer une apparence alternative", action: "blue" }, { label: "Réinitialiser la reconnaissance faciale", action: "red" }] },
        { rows: [{ label: "Désactiver le code", action: "blue" }, { label: "Modifier le code", action: "blue" }] },
        { header: "Autoriser l’accès en mode verrouillé", rows: [{ label: "Centre de notifications", toggle: true }, { label: "Centre de contrôle", toggle: true }, { label: "Wallette", toggle: false }, { label: "Répondre par message", toggle: true }] },
      ],
    },
    {
      id: "sos", title: "Appel d’urgence SOS",
      groups: [{ rows: [{ label: "Appeler en maintenant enfoncé", toggle: true }, { label: "Appeler en appuyant 5 fois", toggle: true }] }, { header: "Contacts d’urgence", rows: [{ label: "❤️ Camille", sub: "Compagne" }, { label: "Maman 🙏", sub: "Mère" }], footer: "Modifiez vos contacts d’urgence dans Santé." }],
    },
    { id: "batterie", title: "Batterie", special: "battery", groups: [] },
    {
      id: "confidentialite", title: "Confidentialité et sécurité",
      groups: [
        { rows: [{ label: "Service de localisation", value: "Oui" }, { label: "Suivi", value: "Non" }] },
        { rows: [{ label: "Contacts", value: "4" }, { label: "Calendriers", value: "2" }, { label: "Rappels", value: "1" }, { label: "Photos", value: "6" }, { label: "Micro", value: "5" }, { label: "Appareil photo", value: "7" }] },
        { rows: [{ label: "Rapport de confidentialité des apps" }, { label: "Mode Isolement", value: "Non" }] },
      ],
    },
    {
      id: "jstore-r", title: "jStore",
      groups: [{ header: "Téléchargements automatiques", rows: [{ label: "Apps", toggle: true }, { label: "Mises à jour", toggle: true }] }, { rows: [{ label: "Notes et avis dans les apps", toggle: false }, { label: "Supprimer les apps inutilisées", toggle: false }] }],
    },
    {
      id: "wallette-r", title: "Wallette et paiements",
      groups: [{ header: "Cartes de paiement", rows: [{ label: "Crédit Nordique", sub: "VIZZA •• 4471" }, { label: "Ajouter une carte", action: "blue" }] }, { rows: [{ label: "Double-clic sur le bouton latéral", toggle: true }] }, { header: "Valeurs par défaut des transactions", rows: [{ label: "Carte par défaut", value: "Crédit Nordique" }, { label: "Adresse de livraison", value: "27 rue des Tanneurs" }] }],
    },
    {
      id: "mdp", title: "Mots de passe",
      groups: [
        { rows: [{ label: "Recommandations de sécurité", value: "23", sub: "Mots de passe réutilisés" }] },
        { header: "Comptes", rows: [{ label: "gmaille.fr", sub: "max.duroc" }, { label: "instagrim.com", sub: "le_maxou" }, { label: "facebouc.com", sub: "max.duroc@gmaille.fr" }, { label: "nord-sourire.fr", sub: "Mot de passe à mettre à jour" }, { label: "synergex.biz", sub: "mduroc · compte désactivé" }, { label: "spotifaille.com", sub: "jojo_h4ck" }, { label: "wizh.com", sub: "max.duroc@gmaille.fr" }, { label: "lebonrecoin.fr", sub: "maxou59" }] },
      ],
    },
    {
      id: "apps", title: "Applications",
      groups: [{ rows: ["Calendrier", "Calculette", "Dictaphone", "Facebouc", "Fichiers", "Galerie", "Gmaille", "Horloge", "Instagrim", "Mapz", "Messages", "Météo", "Notes", "OùT’es", "Rappels", "Santé", "Téléphone", "Wallette", "WhatsUp"].map((label) => ({ label })) }],
    },
  ],
};

export const ITEMS: ItemDef[] = [...MAILS, WEATHER, FORECAST, CALENDAR, CLOCK, SETTINGS];

export const BASE: string[] = ITEMS.map((i) => i.id);

export const STEPS: Record<string, Step[]> = {};
