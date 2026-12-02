import "server-only";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Groupe « Réseaux sociaux et web », suite (phase 2) : fil Instagrim et Facebouc, stories,
// articles et historique du Navigateur, lieux de Mapz (docs/audit/04-social-web.md, bible §6.3).
// Mêmes exports que les autres groupes : ITEMS, BASE (livrés en silence au déverrouillage),
// STEPS (étapes ajoutées aux déclencheurs d’events.ts).
// Verrous d’énigmes : voir 04-social-web.md §3 (rien sur @labestia, Enzo, 212 bd Foch avant l’heure).
//
// Tout ce fichier est [Proposition] (bible : [Ajout]), sauf les légendes tirées de la bible §7.
// Dates : souvenirs au format « AAAA-MM-JJ HH:MM » (shared/fiction-date.ts) ; « at: "" » = heure
// de livraison pendant la partie. Rien d’horodaté pour Max entre 0:30 et 7:00 la nuit du 27 au 28.
// Photos : « mem-* » (bible §7, agent Médias 2) ; si un fichier manque, l’appli affiche un repli.
// Diapositives « slides » / « slide » : texte sur fond, basculées en images à l’intégration (Médias 1).

/** Avatars publics (« av-<slug> », agent Médias 2), servis dès l’ouverture du téléphone (engine.ts). */
export const PUBLIC_AVATARS = [
  // Instagrim et Facebouc : proches et collègues
  "av-max", "av-camille", "av-jojo", "av-brigitte", "av-josette", "av-kelly", "av-steven", "av-biscotte",
  "av-martine", "av-fred", "av-rachid", "av-seb", "av-sylvie", "av-khelifi", "av-yannick", "av-vercruysse",
  // riverains des Magnolias (groupe public suggéré)
  "av-gerard", "av-monique", "av-paulette", "av-jeanmarc",
  // pages et marques parodiques
  "av-synergex", "av-famiglia", "av-burgertitan", "av-valmontmemes", "av-comptables", "av-chatsquijugent", "av-lavoix",
  "av-levain", "av-mobilite", "av-marche", "av-mairie", "av-bridge", "av-garage", "av-hyper",
  "av-nordiste", "av-vintage", "av-velo", "av-chicoree", "av-recettes", "av-wizh", "av-disco", "av-avocatexpress", "av-nordsourire",
];

type Cmt = { author: string; text: string; at?: string; likes?: number; reply?: boolean };
const c = (author: string, text: string, at?: string, likes?: number, reply?: boolean): Cmt => ({ author, text, ...(at !== undefined ? { at } : {}), ...(likes ? { likes } : {}), ...(reply ? { reply } : {}) });

/** Publication Instagrim (n’apparaît dans le fil d’accueil que si elle a moins d’une semaine). */
function ig(id: string, handle: string, author: string, at: string, text: string, o: Partial<Extract<ItemDef, { kind: "post" }>> = {}): ItemDef {
  return { kind: "post", id, app: "instagrim", handle, author, at, text, likes: 30, commentsCount: (o.comments ?? []).length, comments: [], notify: false, ...o } as ItemDef;
}

/** Publication Facebouc. */
function fb(id: string, author: string, at: string, text: string, o: Partial<Extract<ItemDef, { kind: "post" }>> = {}): ItemDef {
  return { kind: "post", id, author, at, text, likes: 10, commentsCount: (o.comments ?? []).length, comments: [], notify: false, ...o } as ItemDef;
}

const MAX = "le_maxou";
const MAXN = "Max";

// ————————————————————————————————— INSTAGRIM : la grille de Max (bible §6.3 et §7)
const IG_MAX: ItemDef[] = [
  ig("ig-max-gobelet6", MAX, MAXN, "2023-11-20 17:42", "6 ans chez Synergex. Le gobelet a pris du galon. Moi non. ☕", {
    media: "mem-gobelet-6ans", location: "Tour Synergie", likes: 41,
    comments: [c("kelly.compta", "6 ans et toujours junior 😂😂", "2023-11-20 17:50", 6), c("jojo_h4ck", "frérot t’as un bureau ??", "2023-11-20 18:31")],
  }),
  ig("ig-max-gratin", MAX, MAXN, "2023-12-24 21:10", "Noël chez Maman. Le gratin est plus grand que l’an dernier. Le plat aussi. 🎄", {
    media: "mem-noel23-gratin", likes: 38,
    comments: [c("camille.dlt", "Je confirme, la cuillère tient debout toute seule.", "2023-12-24 21:40", 3)],
  }),
  ig("ig-max-30ans", MAX, MAXN, "2024-03-16 23:50", "30 ans. Laser game. J’ai perdu contre un enfant de 9 ans, puis contre Jojo. Dans cet ordre. 🎯", {
    media: "mem-30ans-laser", location: "Laser Planet Valmont", likes: 57, slides: [{ media: "mem-30ans-gateau" }],
    comments: [c("jojo_h4ck", "LÉGENDE frérot 🕺🕺", "2024-03-16 23:52", 4), c("camille.dlt", "Il a boudé 20 minutes. Joyeux anniversaire mon cœur.", "2024-03-17 00:10", 9)],
  }),
  ig("ig-max-wimereux", MAX, MAXN, "2024-05-11 16:20", "La Côte d’Opale. Opale comme : on ne voit rien.", {
    media: "mem-wimereux-digue", location: "Wimereux", likes: 44, slides: [{ media: "mem-wimereux-gaufre" }, { media: "mem-wimereux-fenetre" }],
    comments: [c("camille.dlt", "RIP le parapluie", "2024-05-11 16:31", 5), c("jojo_h4ck", "ma mère dit qu’ici il fait beau", "2024-05-11 17:02")],
  }),
  ig("ig-max-ardeche", MAX, MAXN, "2024-07-23 18:05", "Le canoë s’est retourné. Moi aussi, intérieurement.", {
    media: "mem-ardeche-canoe", location: "Vallon-Pont-d’Arc", likes: 62, slides: [{ media: "mem-ardeche-arche" }, { media: "mem-ardeche-sac" }],
    comments: [c("jojo_h4ck", "t’as sauvé les clés au moins ?", "2024-07-23 18:20"), c(MAX, "@jojo_h4ck Sac de congélation. Je suis un professionnel.", "2024-07-23 18:22", 7, true)],
  }),
  ig("ig-max-carton", MAX, MAXN, "2024-09-01 20:30", "Elle a choisi son carton. Nous, on dormira par terre.", {
    media: "mem-biscotte-carton", location: "Valmont-sur-Deûle", likes: 88, slides: [{ media: "mem-cartons-salon" }],
    comments: [c("camille.dlt", "Elle a raison", "2024-09-01 20:34", 11), c("biscotte.lechat", "Mon carton.", "2024-09-01 21:15", 23), c("jojo_h4ck", "frérot j’ai plus de dos", "2024-09-01 22:40", 2)],
  }),
  ig("ig-max-halloween", MAX, MAXN, "2024-10-31 20:12", "Le bonnet a tenu 0,4 seconde. La photo aussi. 🎃", {
    media: "mem-halloween-biscotte", likes: 51,
    comments: [c("camille.dlt", "Elle ne te le pardonnera jamais", "2024-10-31 20:40", 4)],
  }),
  ig("ig-max-valentin", MAX, MAXN, "2025-02-14 21:40", "Dîner aux chandelles. Elle n’a pas parlé.", {
    media: "mem-valentin25-biscotte", likes: 73,
    comments: [c("camille.dlt", "Bon appétit à vous deux 😘 (pas de pâtes pour elle)", "2025-02-14 21:44", 8), c("kelly.compta", "😂😂😂", "2025-02-14 22:01")],
  }),
  ig("ig-max-mug", MAX, MAXN, "2025-03-14 08:12", "31 ans. Cadeau de Camille : elle a fait graver mon objectif.", {
    media: "mem-mug-47", likes: 49,
    comments: [c("camille.dlt", "C’est un plafond, pas un objectif ❤️", "2025-03-14 08:30", 12)],
  }),
  ig("ig-max-bruges", MAX, MAXN, "2025-05-24 15:30", "Bruges. Il pleut, mais en néerlandais.", {
    media: "mem-bruges-canal", location: "Bruges, Belgique", likes: 66, slides: [{ media: "mem-bruges-frites" }, { media: "mem-bruges-pralines" }],
    comments: [c("camille.dlt", "Meilleur anniversaire. Il reste deux pralines, elles sont à moi.", "2025-05-24 15:52", 6)],
  }),
  ig("ig-max-biarritz", MAX, MAXN, "2025-07-16 11:00", "Biarritz, jour 5. Ma mère dit qu’il fait beau à Valmont.", {
    media: "mem-biarritz-pluie", location: "Biarritz", likes: 39, slides: [{ media: "mem-biarritz-carte-postale" }],
    comments: [c("jojo_h4ck", "ici aussi il pleut frérot", "2025-07-16 11:20")],
  }),
  ig("ig-max-gare", MAX, MAXN, "2025-09-20 18:45", "Mon beau-frère a fait une gare. Moi, j’ai fait huit ans de synergie.", {
    media: "mem-salon-train-prix", location: "Salon du modélisme de Valmont", likes: 58,
    comments: [c("camille.dlt", "Il a lu. Il est ému. 🍵", "2025-09-20 19:10", 9)],
  }),
  ig("ig-max-clio", MAX, MAXN, "2026-03-14 19:20", "Ma voiture a plus de vie sociale que moi.", {
    media: "mem-boule-facettes-clio", likes: 77,
    comments: [c("jojo_h4ck", "Ta Clio est enfin disco frérot 🪩", "2026-03-14 19:24", 5), c("camille.dlt", "Elle brille plus que toi au réveil", "2026-03-14 19:41", 14)],
  }),
  ig("ig-max-phoques", MAX, MAXN, "2026-05-24 13:10", "Des phoques. Ils nous ont regardés comme Biscotte.", {
    media: "mem-somme-phoques", location: "Baie de Somme", likes: 91,
    comments: [c("biscotte.lechat", "Faux.", "2026-05-24 13:40", 31), c("camille.dlt", "Les phoques, eux, t’ont salué", "2026-05-24 14:02", 4)],
  }),
  ig("ig-max-vinyle", MAX, MAXN, "2026-09-05 17:30", "Braderie. 5 € le vinyle. Les voisins vont adorer cet automne. 🕺", {
    media: "mem-vinyle-disco", location: "Braderie de Lille", likes: 64, slides: [{ media: "mem-braderie-moules" }],
    comments: [c("jojo_h4ck", "frérot c’est LE disque 😍", "2026-09-05 17:33", 3), c("camille.dlt", "Les voisins ont un avis. Biscotte aussi.", "2026-10-20 22:15", 6)],
  }),
  ig("ig-max-mepris", MAX, MAXN, "2026-11-14 10:20", "Le chat de ma copine me méprise", {
    media: "biscotte-1", likes: 112,
    comments: [c("camille.dlt", "Elle a ses raisons", "2026-11-14 10:24", 9), c("biscotte.lechat", "Je confirme.", "2026-11-14 11:02", 40), c("jojo_h4ck", "😂😂 frérot", "2026-11-14 12:15")],
  }),
];

// ————————————————————————————————— INSTAGRIM : les proches et les collègues
const IG_OTHERS: ItemDef[] = [
  // Kelly
  ig("ig-kelly-djerba", "kelly.compta", "Kelly 💅", "2023-07-14 19:30", "Djerba 2023 🌴 (la compta, c’est aussi l’art de l’évasion)", {
    slides: [{ emoji: "🌴🐪", text: "Djerba 23", bg: "#c27a1d" }], likes: 132, comments: [c("comptables.en.detresse", "Les vacances, cette légende 😭", "2023-07-15 09:00", 40)],
  }),
  ig("ig-kelly-excel", "kelly.compta", "Kelly 💅", "2025-10-02 20:15", "Mon chat s’appelle Excel. Il plante aussi. 😂😂", {
    slides: [{ emoji: "🐈💻", text: "Excel, 4 ans, ne répond plus", bg: "#1d6b3a" }], likes: 88,
  }),
  ig("ig-kelly-gobelets", "kelly.compta", "Kelly 💅", "2025-11-20 12:05", "8 ans de @le_maxou chez nous 😂😂 Cadeau de la compta : un gobelet. On n’a pas de budget.", {
    media: "mem-gobelet-8ans", tagged: [MAX], likes: 54, comments: [c(MAX, "Le plus beau gobelet de ma carrière.", "2025-11-20 12:30", 5)],
  }),
  ig("ig-kelly-galette", "kelly.compta", "Kelly 💅", "2026-01-09 12:40", "Le roi de la synergie 😂😂 @le_maxou", {
    media: "mem-galette-couronne", tagged: [MAX], likes: 61, comments: [c("steven.stagiaire", "Leadership naturel 👑", "2026-01-09 12:44")],
  }),
  ig("ig-kelly-bilan", "kelly.compta", "Kelly 💅", "2026-01-30 18:10", "Bilan bouclé = apéro 🥂😂", {
    slides: [{ emoji: "🥂📊", text: "Clôture des comptes : survivante", bg: "#6e2a8c" }], likes: 97,
  }),
  ig("ig-kelly-steven", "kelly.compta", "Kelly 💅", "2026-10-14 17:20", "Anniv de Steven : il a soufflé ses bougies en disant « synergie » 😂😂", {
    slides: [{ emoji: "🎂🚀", text: "22 bougies, 1 pitch", bg: "#0a6cff" }], tagged: ["steven.stagiaire"], likes: 70,
    comments: [c("steven.stagiaire", "Le meilleur anniversaire de ma carrière 🚀", "2026-10-14 17:25", 2)],
  }),
  ig("ig-kelly-perruque", "kelly.compta", "Kelly 💅", "2026-11-25 19:00", "Perruque pour vendredi ✅ 💅 #SynergieDiscoNight", {
    slides: [{ emoji: "💅🪩", text: "Vendredi, on brille", bg: "#c2407a" }], likes: 83,
    comments: [c("steven.stagiaire", "Dress code respecté 🚀", "2026-11-25 19:12")],
  }),
  // Camille
  ig("ig-cam-cafet", "camille.dlt", "Camille", "2024-02-14 03:10", "Saint-Valentin à 3 h du matin. Néons, frites, ketchup. Il est venu. ❤️", {
    media: "mem-valentin24-cafet", location: "CHU de Valmont", likes: 64, comments: [c(MAX, "Meilleur restaurant de Valmont.", "2024-02-14 03:12", 4)],
  }),
  ig("ig-cam-ecg", "camille.dlt", "Camille", "2025-03-18 19:00", "3 ans de tachycardie ❤️", {
    media: "mem-ecg-gateau", likes: 71, comments: [c(MAX, "Meilleure décision médicale de ma vie.", "2025-03-18 19:05", 12)],
  }),
  ig("ig-cam-velos", "camille.dlt", "Camille", "2026-05-23 17:00", "31 ans. Des vélos, un K-way, des phoques. Rien à demander de plus.", {
    media: "mem-somme-velos", location: "Saint-Valery-sur-Somme", likes: 58, comments: [c(MAX, "Le K-way est à moi.", "2026-05-23 17:10", 3)],
  }),
  // Jojo
  ig("ig-jojo-lan", "jojo_h4ck", "Jojo 💻🕺", "2024-07-07 22:00", "30 ans. 4 écrans. Ma mère a fait un gâteau. Merci frérot pour le tapis 💻🎂 @le_maxou", {
    media: "mem-jojo30-lan", tagged: [MAX], likes: 29,
  }),
  ig("ig-jojo-raclette", "jojo_h4ck", "Jojo 💻🕺", "2025-01-01 00:20", "Tradition 🧀 Deux ans de suite que @le_maxou dort avant minuit", {
    media: "mem-raclette-2024", tagged: [MAX], likes: 22, comments: [c(MAX, "Je méditais.", "2025-01-01 11:40", 6)],
  }),
  ig("ig-jojo-fdlm", "jojo_h4ck", "Jojo 💻🕺", "2026-06-21 23:40", "ONZE FOIS. Record 🕺🪩 Les voisins ont applaudi (ou tapé au mur)", {
    media: "mem-fdlm26", likes: 33, comments: [c(MAX, "Les deux.", "2026-06-21 23:45", 4)],
  }),
  // Biscotte (compte tenu par Camille)
  ig("ig-bisc-avis", "biscotte.lechat", "Biscotte 🐈", "2024-09-14 08:30", "J’ai donné mon avis.", {
    media: "mem-pull-avis", likes: 140, comments: [c(MAX, "C’était mon pull préféré.", "2024-09-14 08:41", 9), c("chats.qui.jugent", "Respect.", "2024-09-14 10:00", 210)],
  }),
  ig("ig-bisc-pq", "biscotte.lechat", "Biscotte 🐈", "2026-07-13 22:10", "L’humaine est partie. J’ai pris des décisions.", {
    media: "mem-ete-pq", likes: 121, slides: [{ media: "mem-ete-plateau-tele" }],
  }),
  // Steven
  ig("ig-steven-arrivee", "steven.stagiaire", "Steven | Growth Mindset 🚀", "2026-09-07 09:12", "Ravi de rejoindre cette aventure humaine 🚀 Jour 1. #onboarding #synergie", {
    slides: [{ emoji: "🚀🏢", text: "Jour 1 chez Synergex", bg: "#0a6cff" }], likes: 19,
    comments: [c("kelly.compta", "Bienvenue au stagiaire 😂😂", "2026-09-07 09:20", 3)],
  }),
  ig("ig-steven-cafe", "steven.stagiaire", "Steven | Growth Mindset 🚀", "2026-10-20 08:50", "La machine du 4e est en panne. Le leadership, c’est de monter au 5e. #mindset", {
    slides: [{ emoji: "☕📈", text: "Leçon n° 12 : monter d’un étage", bg: "#2d2a6e" }], likes: 11,
    comments: [c(MAX, "La machine du 4e est en panne. C’est tout ce qu’il faut savoir.", "2026-10-20 09:02", 7)],
  }),
];

// ————————————————————————————————— INSTAGRIM : publicités et publications suggérées
const IG_ADS: ItemDef[] = [
  ig("ig-ad-wizh", "wizh.shop", "Wizh", "Hier 18:00", "Votre lampe chat vous manque ? Commandez la deuxième 🐈💡 −87 %", {
    sponsored: true, cta: "Acheter", slides: [{ emoji: "🐈💡", text: "−87 % · Lampe chat", bg: "#2fb7ec" }], likes: 4102,
  }),
  ig("ig-ad-disco", "disco.paillettes", "Disco & Paillettes", "Hier 18:00", "Soirée disco ratée ? Vos lunettes, elles, peuvent encore briller ✨ Location dès 9,90 €.", {
    sponsored: true, cta: "En savoir plus", slides: [{ emoji: "🪩🕶️", text: "Brillez. Rendez. Recommencez.", bg: "#c2407a" }], likes: 212,
  }),
  ig("ig-ad-avocat", "avocat.express.valmont", "Avocat Express Valmont ⚖️", "Hier 18:00", "Garde à vue ? Un avocat en 3 minutes ⚖️ (hors week-end, hors jours fériés, hors garde à vue).", {
    sponsored: true, cta: "Prendre rendez-vous", slides: [{ emoji: "⚖️⏱️", text: "3 minutes chrono*", bg: "#3a3a5a" }], likes: 38,
  }),
  ig("ig-ad-synergex", "synergex_officiel", "Synergex", "Hier 18:00", "On recrute ! Chargé(e) de synergie transverse junior, CDI, prise de poste immédiate. 💙", {
    sponsored: true, cta: "Postuler", slides: [{ emoji: "💼✨", text: "Rejoignez la synergie", bg: "#0a6cff" }], likes: 27,
  }),
  ig("ig-ad-nordsourire", "nord.sourire", "Mutuelle Nord-Sourire", "Hier 18:00", "Vos lunettes vous attendent depuis mars 👓 Elles ne vous en veulent pas.", {
    sponsored: true, cta: "Voir mes droits", slides: [{ emoji: "👓😊", text: "150 € qui dorment", bg: "#0aa5a5" }], likes: 15,
  }),
];

const IG_SUGGESTED: ItemDef[] = [
  ig("ig-sug-nordiste", "nordiste.et.fier", "Nordiste et fier 🍟", "Il y a 2 j", "Le Nord : 280 jours de pluie, 365 jours de frites. 🍟", {
    suggested: "Publication suggérée", slides: [{ emoji: "🍟☔", text: "280 jours de pluie, 365 jours de frites", bg: "#f2b705" }], likes: 3412,
    comments: [c("fritkot_lover", "Et les 85 autres jours ?", "2 j", 220), c("nordiste.et.fier", "Des frites aussi", "2 j", 1802, true)],
  }),
  ig("ig-sug-vintage", "valmont.vintage", "Valmont d’antan", "Il y a 3 j", "Place de la République, 1974. Il pleuvait déjà.", {
    suggested: "Publication suggérée", slides: [{ emoji: "🌧️🏛️", text: "Valmont, 1974", bg: "#8a7a5a" }], likes: 612,
  }),
  ig("ig-sug-velo", "velo.valmont", "Vélo Valmont 🚲", "Il y a 4 j", "Piste cyclable inaugurée mardi. Une voiture était garée dessus pendant le discours. 🚲", {
    suggested: "Publication suggérée", slides: [{ emoji: "🚲🚗", text: "Inauguration réussie (presque)", bg: "#2a8c5a" }], likes: 241,
  }),
  ig("ig-sug-chicoree", "chicoree.addict", "Chicorée Addict", "Il y a 5 j", "Le café c’est bien. La chicorée c’est mieux. Débat en commentaires 👇", {
    suggested: "Publication suggérée", slides: [{ emoji: "☕⚔️", text: "Café ou chicorée ?", bg: "#5a3a1e" }], likes: 980, commentsCount: 318,
    comments: [c("le_vrai_cafe", "Non.", "5 j", 44)],
  }),
  ig("ig-sug-recettes", "recettes.du.beffroi", "Les recettes du Beffroi", "Il y a 6 j", "Carbonade flamande : ne JAMAIS mettre de pain d’épices ? Si. Toujours.", {
    suggested: "Publication suggérée", slides: [{ emoji: "🍲🍞", text: "Carbonade du dimanche", bg: "#8c3a1d" }], likes: 1530,
  }),
  ig("ig-sug-marche", "lepetitmarche.valmont", "Le marché de la République", "Il y a 3 j", "Endives du jour 🥬 Le monsieur du bout a de nouvelles chaussettes.", {
    suggested: "Publication suggérée", slides: [{ emoji: "🥬🧦", text: "Arrivage du mercredi", bg: "#3a7a2a" }], likes: 88,
  }),
];

// ————————————————————————————————— INSTAGRIM : stories de la soirée (bible §8.2)
// Aucune story ne date une action de Max après 0:30 ; les heures exactes ne s’affichent jamais
// (l’appli montre l’âge, « 7 h »), seule l’image peut porter un autocollant d’heure.
type StoryDef = Extract<ItemDef, { kind: "story" }>;
const slide = (emoji: string, text: string, bg: string) => ({ media: "", slide: { emoji, text, bg } });
const IG_STORIES: StoryDef[] = [
  { kind: "story", id: "st-max", account: MAX, at: "Hier 20:06", notify: false, frames: [{ media: "selfie-tablier", caption: "On s’incruste 🕺", sticker: "📍 Domaine de la Colombière" }] },
  { kind: "story", id: "st-kelly-1", account: "kelly.compta", at: "Hier 20:02", notify: false, frames: [slide("💅🪩", "Perruque ✅ Paillettes ✅ Dignité ❌", "#c2407a")] },
  { kind: "story", id: "st-kelly-2", account: "kelly.compta", at: "Hier 20:48", notify: false, frames: [slide("🎤", "Le discours du Président (son coupé, merci la compta)", "#3a1d6e")] },
  // Bible §8.2 : « Boney M pour la 4e fois » à 23:12 ; la story suit d’une minute. Avec 23:37,
  // 0:28 et 0:30, ce sont les « 4 stories en 2 heures » du mail Instagrim de 0:31.
  { kind: "story", id: "st-kelly-3", account: "kelly.compta", at: "Hier 23:13", notify: false, frames: [slide("🪩😂", "Boney M pour la 4e fois. Quelqu’un arrête le DJ", "#6e2a8c")] },
  { kind: "story", id: "st-kelly-4", account: "kelly.compta", at: "Hier 23:37", notify: false, frames: [slide("🍫👟", "Steven a perdu une chaussure dans la fontaine à chocolat", "#5c3a1e")] },
  { kind: "story", id: "st-steven-1", account: "steven.stagiaire", at: "Hier 20:45", notify: false, frames: [slide("🎤🚀", "En direct du discours #leadership", "#0a6cff")] },
  { kind: "story", id: "st-steven-2", account: "steven.stagiaire", at: "Hier 23:10", notify: false, frames: [slide("🕺🤝", "Networking sur le dancefloor (12 cartes de visite distribuées)", "#2d2a6e")] },
  { kind: "story", id: "st-jojo-1", account: "jojo_h4ck", at: "Hier 23:58", notify: false, frames: [{ media: "bruno-flou", caption: "ELLE 😍😍" }] },
  { kind: "story", id: "st-jojo-2", account: "jojo_h4ck", at: "6:40", notify: false, frames: [slide("🥐😍", "Petit-déj à 6 h. C’est ça l’amour frérot.", "#c27a1d")] },
  { kind: "story", id: "st-famiglia", account: "lafamiglia.corleoni", at: "Hier 21:00", notify: false, frames: [{ media: "buffet", caption: "Service en cours 🍝 #SynergieDiscoNight" }] },
  { kind: "story", id: "st-synergex", account: "synergex_officiel", at: "Hier 20:30", notify: false, frames: [slide("✨🎤", "Dans 15 minutes : le Président prend la parole", "#0a6cff")] },
  { kind: "story", id: "st-camille", account: "camille.dlt", at: "Hier 21:15", notify: false, frames: [slide("☕🌙", "Pause. Café de distributeur. Garde jusqu’à 8 h.", "#1d2633")] },
  { kind: "story", id: "st-memes", account: "valmont.memes", at: "Il y a 3 h", notify: false, frames: [{ ...slide("🌧️📊", "Il pleut aujourd’hui ?", "#34495e"), sticker: "📊 OUI 92 % · OUI 8 %" }] },
  // Pendant la partie (STEPS)
  { kind: "story", id: "st-kelly-matin", account: "kelly.compta", at: "", frames: [slide("🫠☕", "Pas dormi. Café.", "#4a2a10")] },
  { kind: "story", id: "st-synergex-deuil", account: "synergex_officiel", at: "", frames: [slide("🕊️", "Synergex est en deuil. Les Jeudis Synergie sont maintenus.", "#111111")] },
  { kind: "story", id: "st-burger", account: "burgertitan.valmont", at: "", frames: [{ media: "burger-titan", caption: "Nuit agitée au carrefour 🚦 Le menu du témoin est offert. On ne juge pas, on sert." }] },
];

const IG_LIVE: ItemDef[] = [
  ig("ig-voix-drame", "lavoixdevalmont", "La Voix de Valmont", "", "🔴 Drame allée des Magnolias : un chef d’entreprise retrouvé sans vie cette nuit. Un salarié licencié la veille a été placé en garde à vue. Article complet en lien dans la bio.", {
    slides: [{ emoji: "🔴", text: "DRAME ALLÉE DES MAGNOLIAS", bg: "#b0181e" }], likes: 412, commentsCount: 96,
    notify: { app: "instagrim", title: "Instagrim", body: "lavoixdevalmont a publié : « Drame allée des Magnolias »" },
    comments: [c("kelly.compta", "c’est pas notre PDG ?? 😳", "", 12), c("valmont.memes", "Il pleuvait, au moins ?", "", 30), c("steven.stagiaire", "Je peux partager ?", "", 1)],
  }),
];

// ————————————————————————————————— FACEBOUC : le passé de Max (bible §6.3 : il ne publie presque plus)
const ME = "Max Duroc";
const FB_MAX: ItemDef[] = [
  fb("fb-max-diplome", ME, "2017-07-01 18:00", "Diplômé. Maintenant, il faut trouver ce qu’on fait avec. 🎓", {
    likes: 64, reactions: ["👍", "❤️"], comments: [c("Brigitte Duroc", "Bravo mon loulou 🙏🙏 tu seras patron 🙏", "2017-07-01 18:02", 3), c("Baptiste Lemaire", "On se fait une bière ? (cette année)", "2017-07-01 21:10"), c("Hugo Delcourt", "Rendez-vous au sommet 🌴", "2017-07-02 01:30")],
  }),
  fb("fb-max-synergex", ME, "2017-11-20 08:30", "Premier jour chez Synergex ! Hâte de comprendre mon poste 😊", {
    memory: "Il y a 9 ans", likes: 23, reactions: ["👍", "❤️"],
    comments: [c("Brigitte Duroc", "Bravo mon loulou 🙏 Tu seras patron 🙏", "2017-11-20 08:31", 2), c("Jordan Vasseur", "frérot t’as une cravate ??", "2017-11-20 09:12", 5)],
  }),
  fb("fb-max-clio", ME, "2019-03-09 08:05", "Qui a une batterie de rechange pour une Clio ? Pour un ami. L’ami c’est moi.", {
    likes: 12, reactions: ["😆", "👍"], comments: [c("Jordan Vasseur", "j’ai des câbles frérot j’arrive", "2019-03-09 08:07", 1), c("Frédéric Duroc", "Le cadre a une voiture maintenant 😄", "2019-03-09 09:30", 2)],
  }),
  fb("fb-max-communion", "Brigitte Duroc", "2021-05-16 11:00", "Mon loulou à 8 ans, déjà si gentil 🙏 #souvenir", {
    tagged: [ME], slides: [{ emoji: "📷🕊️", text: "Communion de Maxime, 2002", bg: "#8a7a5a" }], likes: 46, reactions: ["❤️", "🥰"],
    comments: [c("Sylvie Carpentier", "Qu’il est mignon ❤️", "2021-05-16 11:20", 2), c(ME, "Maman, pas sur Facebouc 🙃", "2021-05-16 12:02", 9), c("Brigitte Duroc", "Trop tard 🙏", "2021-05-16 12:03", 14, true)],
  }),
  fb("fb-max-couple", ME, "2022-04-03 20:00", "", {
    life: "En couple avec Camille Delattre", likes: 112, reactions: ["❤️", "👍", "🥰"],
    comments: [c("Brigitte Duroc", "ENFIN 🙏🙏🙏", "2022-04-03 20:01", 21), c("Danièle Delattre", "Bienvenue dans la famille, Max ❤️", "2022-04-03 21:15", 8), c("Jordan Vasseur", "LÉGENDE frérot 😍", "2022-04-03 21:40", 4)],
  }),
  fb("fb-max-bonneannee", ME, "2024-01-01 01:07", "Bonne année. Je dormais.", {
    likes: 12, reactions: ["👍", "❤️"], comments: [c("Brigitte Duroc", "Bonne année mon loulou 🙏 J’ai mis 11 j’aime mais ça n’en compte qu’un", "2024-01-01 09:30", 3), c("Jordan Vasseur", "tradition frérot 😂", "2024-01-01 11:02")],
  }),
  fb("fb-brigitte-appart", "Brigitte Duroc", "2024-09-01 19:40", "Mon loulou et Camille ont un appartement 🙏🏠 Biscotte a déjà choisi son carton", {
    tagged: [ME], likes: 58, reactions: ["❤️", "👍"],
    comments: [c("Martine Vasseur", "Félicitations les enfants. Bises", "2024-09-01 20:10", 2), c("Brigitte Duroc", "Je vous apporte un gratin 🙏", "2024-09-01 20:11", 4, true)],
  }),
  fb("fb-brigitte-mamie90", "Brigitte Duroc", "2024-11-29 22:30", "Les 90 ans de Maman 🎂🙏 Merci à tous d’être venus", {
    media: "mem-mamie90-chaise-vide", likes: 39, reactions: ["❤️", "🥰"],
    comments: [c("Frédéric Duroc", "Il manquait le cadre 😄", "2024-11-29 22:41", 1), c("Brigitte Duroc", "Il travaillait 🙏", "2024-11-29 22:45", 0, true)],
  }),
  fb("fb-brigitte-noel25", "Brigitte Duroc", "2025-12-24 18:00", "Joyeux Noël à tous 🎄🙏 Mon loulou a eu son pull (c’est le troisième) 🐧", {
    media: "mem-noel25-pulls", tagged: [ME], likes: 31, reactions: ["❤️", "😆"],
    comments: [c(ME, "Merci Maman. Il est très… pingouin.", "2025-12-24 18:40", 6)],
  }),
  fb("fb-brigitte-paques", "Brigitte Duroc", "2026-04-05 15:00", "J’ai caché les œufs sur le balcon, mon loulou a 32 ans et il les cherche encore 🙏🐣", {
    media: "mem-paques-oeufs", tagged: [ME], likes: 27, reactions: ["🥰", "😆"],
    comments: [c(ME, "J’en ai trouvé onze. Le douzième est dans le géranium depuis 2019.", "2026-04-05 15:20", 8)],
  }),
  // Fausse piste « veuve » (bible §7, 17 oct. 2026) : Brigitte partage le club de bridge.
  fb("fb-brigitte-bridge", "Brigitte Duroc", "2026-10-17 15:20", "Elle me fait peur cette dame 🙏", {
    share: { url: "facebouc.com/bridgevalmont", site: "Club de bridge de Valmont", title: "Notre présidente, Mme Vanderbeck, remporte encore le tournoi d’automne. La table n° 4 n’a pas survécu." },
    likes: 7, reactions: ["😆", "😮"], comments: [c("Sylvie Carpentier", "Tu as arrêté le bridge Brigitte ?", "2026-10-17 16:00"), c("Brigitte Duroc", "Oui 🙏", "2026-10-17 16:01", 0, true)],
  }),
];

// ————————————————————————————————— FACEBOUC : le fil des derniers jours
const VOIX = "La Voix de Valmont";
const FB_FEED: ItemDef[] = [
  fb("fb-martine-perruque", "Martine Vasseur", "Mer. 18:30", "Je range le grenier pour Noël. Si quelqu’un veut une perruque rousse, elle est à donner. Bises", {
    likes: 6, reactions: ["👍"], comments: [c("Brigitte Duroc", "Garde-la Martine, on ne sait jamais 🙏", "Mer.", 2)],
  }),
  fb("fb-fred-veranda", "Frédéric Duroc", "Lun. 10:15", "PROMO vérandas : −20 % jusqu’à dimanche. Même sous la pluie. Surtout sous la pluie. ☔🏡", {
    slides: [{ emoji: "🏡☔", text: "Vérandas Duroc · −20 %", bg: "#2f5d50" }], likes: 9, reactions: ["👍"],
    comments: [c("Brigitte Duroc", "Bravo mon frère 🙏 (Maxime fais-lui un j’aime)", "Lun.", 1)],
  }),
  fb("fb-rachid-poireaux", "Rachid Benali", "Mar. 17:40", "Les poireaux de la semaine 🌱 Livraison le samedi, sourire offert. Je ne regrette rien. Surtout pas les Jeudis Synergie.", {
    slides: [{ emoji: "🥬🌱", text: "Arrivage du samedi", bg: "#3a7a2a" }], likes: 31, reactions: ["❤️", "👍"],
    comments: [c(ME, "Ils ont l’air plus épanouis que moi.", "Mar.", 6)],
  }),
  fb("fb-seb-five", "Sébastien Caron", "Dim. 21:00", "Five jeudi 20 h, il manque 2 joueurs. Max t’es chaud ? 😄", {
    tagged: [ME], likes: 3, reactions: ["👍"], comments: [c("Kev Barbier", "moi", "Lun."), c("Sébastien Caron", "Max ?", "Mer.", 0, true)],
  }),
  fb("fb-sylvie-frigo", "Sylvie Carpentier", "Hier 14:00", "Mon frigo marche toujours. Je ne dis rien. Je constate.", { likes: 14, reactions: ["😆"], comments: [c("Brigitte Duroc", "Tu as eu de la chance 🙏", "Hier", 1)] }),
  fb("fb-mairie-encombrants", "Mairie de Valmont-sur-Deûle", "Jeu. 9:00", "Collecte des encombrants mardi prochain. Les canapés avec un chat dessus ne seront pas collectés.", {
    likes: 88, reactions: ["😆", "👍"], comments: [c("Mme Khelifi", "Et les vélos du local ?", "Jeu.", 3)],
  }),
  fb("fb-voix-pompon", VOIX, "Hier 9:30", "Pompon, caniche abricot, a été aperçu devant la fromagerie. Il refuse de partir. 🐩", {
    share: { url: "lavoixdevalmont.fr/chiens-perdus/pompon", site: "lavoixdevalmont.fr", title: "Chien perdu : Pompon, caniche abricot, répond à « Pompon » ou à « fromage »", article: "art-pompon" },
    likes: 214, reactions: ["😆", "❤️"], comments: [c("Brigitte Duroc", "Partagez 🙏", "Hier", 2)],
  }),
  fb("fb-voix-pluie", VOIX, "Mer. 8:10", "Un élu propose de couvrir la ville d’un toit. Le débat est ouvert (sous un parapluie).", {
    share: { url: "lavoixdevalmont.fr/societe/toit-ville", site: "lavoixdevalmont.fr", title: "280 jours de pluie par an : un élu propose de couvrir la ville d’un toit", article: "art-pluie" },
    likes: 96, reactions: ["😆", "😮"], comments: [c("Frédéric Duroc", "Je fais des vérandas. J’appelle la mairie.", "Mer.", 12)],
  }),
];

const FB_ADS: ItemDef[] = [
  fb("fb-ad-avocat", "Avocat Express Valmont", "Hier", "Garde à vue ? Ne restez pas seul. Premier échange offert, honoraires non offerts. ⚖️", { sponsored: true, cta: "En savoir plus", slides: [{ emoji: "⚖️📞", text: "Un avocat en 3 minutes*", bg: "#3a3a5a" }], likes: 21 }),
  fb("fb-ad-synergex", "Synergex", "Hier", "Synergex recrute : Chargé(e) de synergie transverse junior, CDI, prise de poste immédiate. « Vous ne comprendrez pas votre poste, et c’est très bien. »", {
    sponsored: true, cta: "Postuler", share: { url: "carrieres.synergex.biz", site: "carrieres.synergex.biz", title: "Chargé(e) de synergie transverse junior (H/F)", article: "web-carrieres" }, likes: 18,
  }),
  fb("fb-ad-garage", "Garage Deûle Auto", "Hier", "Votre Clio a dépassé les 180 000 km ? Nous aussi, on a peur. Reprise garantie. 🔧", { sponsored: true, cta: "Obtenir un devis", slides: [{ emoji: "🚗🔧", text: "Reprise de votre vieille voiture", bg: "#4a4a4a" }], likes: 6 }),
  fb("fb-ad-wizh", "Wizh", "Hier", "Lampe chat 🐈💡 −87 %. Livraison rapide (au sens large).", { sponsored: true, cta: "Acheter", slides: [{ emoji: "🐈💡", text: "−87 % aujourd’hui seulement", bg: "#2fb7ec" }], likes: 3410 }),
  fb("fb-ad-hyper", "Hyper Nordis", "Hier", "Raclette : le fromage à −30 % jusqu’au 31 décembre. 🧀 Le canapé pour la sieste n’est pas inclus.", { sponsored: true, cta: "Voir l’offre", slides: [{ emoji: "🧀🔥", text: "Raclette −30 %", bg: "#ff375f" }], likes: 77 }),
];

// ————————————————————————————————— FACEBOUC : pendant la partie (STEPS)
const FB_LIVE: ItemDef[] = [
  fb("fb-synergex-deuil", "Synergex", "", "C’est avec une immense tristesse que Synergex annonce la disparition de son Président-fondateur, Philippe-Henri Vanderbeck. Il disait : « On n’est pas là pour être bien, on est là pour être mieux. » Les Jeudis Synergie sont maintenus. Il l’aurait voulu.", {
    likes: 188, reactions: ["😢", "👍", "😮"], shares: 12, commentsCount: 64,
    notify: { app: "facebouc", title: "Synergex", body: "a publié : « C’est avec une immense tristesse… »" },
    comments: [c("Brigitte Duroc", "Mes condoléances 🙏 (c’est qui ?)", "", 4), c("Kelly Compta", "😢😢", "", 2), c("Steven Stagiaire", "Il m’avait dit bonjour une fois. #leadership", ""), c("Gilles Pruvost", "Qui reprend les Jeudis ?", "", 9), c("Synergex", "Une annonce sera faite en temps voulu.", "", 1, true)],
  }),
  fb("fb-voix-drame", VOIX, "", "🔴 INFO LA VOIX · Un chef d’entreprise de Valmont a été retrouvé sans vie cette nuit devant son domicile, allée des Magnolias. Un salarié licencié la veille a été placé en garde à vue. La police ne fait pas de commentaire.", {
    share: { url: "lavoixdevalmont.fr/faits-divers/drame-magnolias", site: "lavoixdevalmont.fr", title: "Drame allée des Magnolias : un chef d’entreprise retrouvé sans vie" },
    likes: 302, reactions: ["😮", "😢"], shares: 88, commentsCount: 143,
    notify: { app: "facebouc", title: VOIX, body: "🔴 Drame allée des Magnolias : un chef d’entreprise retrouvé sans vie" },
    comments: [c("Sylvie Carpentier", "C’est pas le fils de Brigitte ?? 😮", "", 3), c("Brigitte Duroc", "NON 🙏", "", 11, true), c("Thierry Delannoy", "Moi je dis c’est les trottinettes", "", 2), c("Christiane Huyghe", "Amen 🙏", ""), c("Monique R.", "Ce n’est pas le groupe pour ça", "", 5), c("Sylvie Carpentier", "Monique ce n’est pas un groupe", "", 19, true)],
  }),
  fb("fb-brigitte-burger", "Brigitte Duroc", "", "Mon loulou t’as vu ça c’est pas croyable 😱🙏", {
    tagged: [ME], share: { url: "lavoixdevalmont.fr/faits-divers/burger-titan", site: "lavoixdevalmont.fr", title: "Un jeune homme saute d’un SUV jaune en marche devant le Burger Titan !", media: "burger-titan", article: "art-burger" },
    likes: 9, reactions: ["😮"], notify: { app: "facebouc", title: "Brigitte Duroc", body: "vous a identifié dans une publication" },
    comments: [c("Josette Duroc", "Partagé 🙏", "")],
  }),
  fb("fb-voix-fin", VOIX, "", "Affaire Vanderbeck : coup de théâtre au tribunal. Le salarié licencié est libéré.", {
    share: { url: "lavoixdevalmont.fr/faits-divers/affaire-vanderbeck", site: "lavoixdevalmont.fr", title: "Affaire Vanderbeck : coup de théâtre au tribunal", article: "art-final" },
    likes: 1204, reactions: ["😮", "❤️", "👍"], shares: 310, commentsCount: 402,
    comments: [c("Brigitte Duroc", "JE L’AVAIS DIT 🙏🙏🙏", "", 88), c("Josette Duroc", "Bravo Maxime. Appelle ta grand-mère.", "", 140), c("Monique R.", "Ce n’est toujours pas le groupe pour ça", "", 61)],
  }),
];

// ————————————————————————————————— NAVIGATEUR : pages web parodiques (audit 04 §7.3)
// Aucune adresse du Burger Titan, aucun radar, rien sur la batte ni sur la famille du PDG.
type Page = Extract<ItemDef, { kind: "article" }>;
const page = (p: Omit<Page, "kind" | "body" | "notify"> & { body?: string[] }): Page => ({ kind: "article", body: [], notify: false, ...p });
const WEB: Page[] = [
  page({
    id: "web-forum", skin: "forum", site: "Comment ça plante", section: "Forum · Travail et emploi", date: "Hier", url: "comment-ca-plante.fr/forum/travail/vire-par-mail-vendredi",
    title: "Viré par mail un vendredi à 18 h 47, c’est légal ?", lead: "5 réponses · 312 vues · Sujet suivi",
    blocks: [
      { k: "post", op: true, who: "maxou_1994", badge: "Nouveau membre", at: "Hier, 19:02", text: "Bonjour, je viens d’être licencié par mail. Motifs : le café, les Jeudis Synergie, l’imprimante couleur. Neuf ans d’ancienneté. Est-ce que je peux contester ? Est-ce que je peux au moins finir mon café ? Merci." },
      { k: "post", who: "Juriste_du_dimanche", badge: "Expert · 4 812 messages", at: "Hier, 19:15", text: "Un licenciement passe normalement par un entretien préalable. Par mail un vendredi soir, c’est osé. Gardez le mail, ne répondez rien ce soir, et ne faites rien d’irréversible." },
      { k: "post", who: "Michel_59", badge: "Membre", at: "Hier, 19:40", text: "Bonjour, comment on supprime un message sur ce forum" },
      { k: "post", who: "Modération", badge: "Équipe", at: "Hier, 19:41", text: "Michel, ce n’est pas le sujet pour ça." },
      { k: "post", who: "maxou_1994", badge: "Nouveau membre", at: "Hier, 20:51", text: "Je lui ai dit deux ou trois vérités. Au micro. Il en reste. Je crois que ce n’était pas le bon moment." },
      { k: "post", who: "Juriste_du_dimanche", badge: "Expert · 4 812 messages", at: "Hier, 21:03", text: "Ne faites plus rien ce soir. Rentrez chez vous." },
      { k: "ad", title: "Vous aimerez aussi", text: "« Mon chef parle de synergie, dois-je m’inquiéter ? » · 1 204 réponses" },
    ],
  }),
  page({
    id: "web-disco", skin: "shop", site: "Disco & Paillettes", section: "Mon compte · Réservations", date: "Hier", url: "disco-et-paillettes.fr/compte/reservations/30418",
    title: "Votre réservation est confirmée", lead: "Location · retrait en boutique vendredi 27 novembre",
    blocks: [
      { k: "notice", tone: "ok", text: "Réservation n° 30418 confirmée le vendredi 27/11 à 11:02." },
      { k: "price", label: "Lunettes disco à facettes (location 48 h)", price: "9,90 €", note: "Taille unique · miroirs garantis à 80 %" },
      { k: "kv", rows: [["Client", "Maxime D."], ["Retrait", "Vendredi 27/11, avant 19:00"], ["Retour", "Lundi 30/11, avant 19:00"], ["Caution", "20 € (rendue si les miroirs reviennent)"]] },
      { k: "h", text: "Avis clients" },
      { k: "review", who: "Chantal B.", stars: 5, text: "Parfaites. On me voyait depuis le parking." },
      { k: "review", who: "Florian M.", stars: 4, text: "Ont perdu un tiers de leurs miroirs dans la voiture. La voiture brille encore." },
      { k: "review", who: "Anonyme", stars: 1, text: "Mon mari les a mises pour un enterrement." },
      { k: "btn", label: "Prolonger la location", alert: ["Prolongation en boutique", "La boutique ouvre à 10:00. Les prolongations se font sur place, lunettes en main."] },
    ],
  }),
  page({
    id: "web-demission", skin: "plain", site: "Modèles-Lettres.fr", section: "Travail · Démission", date: "Mis à jour en 2026", url: "modeles-lettres.fr/travail/lettre-de-demission",
    title: "Lettre de démission : 12 modèles gratuits", lead: "Polie, ferme, ou « poli mais ferme » : choisissez votre ton.",
    blocks: [
      { k: "p", text: "Quitter son emploi est une décision importante. Avant d’envoyer votre lettre, relisez-la à tête reposée. De préférence pas à 2 h du matin." },
      { k: "list", ordered: true, items: ["Démission classique", "Démission avec préavis réduit", "« Poli mais ferme » (le plus téléchargé)", "Pour un poste que vous n’avez jamais compris", "Après une réorganisation transverse", "Modèles 6 à 12 : réservés aux abonnés"] },
      { k: "h", text: "Modèle 3 — « Poli mais ferme »" },
      { k: "p", text: "Madame, Monsieur, par la présente, je vous informe de ma décision de démissionner de mon poste de [intitulé du poste], que j’occupe depuis [ancienneté]. Je reste à votre disposition pour organiser mon départ dans les meilleures conditions. Je vous prie d’agréer…" },
      { k: "ad", title: "Publicité", text: "Reconversion : devenez boulanger en 8 mois. Formation finançable.", cta: "Découvrir" },
      { k: "btn", label: "Télécharger le modèle (.doc)", alert: ["Téléchargement impossible", "Le fichier n’a pas pu être enregistré : stockage presque plein (98 %)."] },
    ],
  }),
  page({
    id: "web-wiki", skin: "wiki", site: "Valmontpédia", section: "L’encyclopédie libre", date: "Dernière modification il y a 3 jours", url: "valmontpedia.org/wiki/Valmont-sur-Deûle",
    title: "Valmont-sur-Deûle", lead: "Valmont-sur-Deûle est une commune française du département du Nord, près de Lille, connue pour ses 280 jours de pluie par an, son beffroi et sa statue de burger de six mètres.",
    blocks: [
      { k: "kv", rows: [["Pays", "France"], ["Département", "Nord"], ["Population", "42 300 hab. (les Valmontois)"], ["Maire", "en cours de mise à jour"], ["Devise", "« Il va faire beau cet après-midi »"], ["Jumelage", "Aucune ville n’a accepté"]] },
      { k: "h", text: "Histoire" },
      { k: "p", text: "Fondée au XIIe siècle, la ville n’a pas cessé de pleuvoir depuis. Son beffroi (366 marches) servait à guetter l’ennemi ; il sert aujourd’hui à guetter les éclaircies." },
      { k: "h", text: "Économie" },
      { k: "p", text: "La ville accueille le siège de Synergex, « leader européen de la transformation transverse », dont l’activité reste à préciser [réf. nécessaire]. Selon l’entreprise, la « synergie transverse » est « l’art d’aligner les alignements ». Aucune autre définition n’a été publiée." },
      { k: "h", text: "Culture et patrimoine" },
      { k: "list", items: ["La fête de la Chicorée, en mars", "Le marché de la République, le mercredi et le samedi", "Le Golf de Valmont et le bar de son club", "La statue de six mètres du Burger Titan, monument le plus photographié de la ville"] },
      { k: "h", text: "Personnalités" },
      { k: "list", items: ["Jean-Pierre, pigeon à un pied (2026)", "Nadine Pelletier, journaliste, prix régional du meilleur titre de fait divers (2019)"] },
      { k: "notice", tone: "info", text: "Cet article ne cite pas suffisamment ses sources. La pluie, si." },
    ],
  }),
  page({
    id: "web-intranet", skin: "intranet", site: "SynergiNet", section: "Intranet Synergex", date: "", url: "synerginet.synergex.biz/connexion",
    title: "SynergiNet — Connexion", lead: "Ensemble, au-delà du possible.",
    blocks: [
      { k: "field", label: "Identifiant", value: "m.duroc" },
      { k: "field", label: "Mot de passe", value: "●●●●●●●●●●", secure: true },
      { k: "notice", tone: "bad", text: "Votre accès a été désactivé le 27/11/2026 à 18:47. Merci pour votre synergie. Pour récupérer vos effets personnels (1 mug, 1 plante verte), contactez Nadège, RH." },
      { k: "btn", label: "Se connecter", alert: ["Connexion refusée", "Identifiant désactivé. Si vous pensez qu’il s’agit d’une erreur, ce n’en est pas une."] },
      { k: "btn", label: "Mot de passe oublié ?", alert: ["Mot de passe oublié", "Votre mot de passe n’est plus votre problème."] },
      { k: "p", text: "Actualité interne : Jeudi Synergie de la semaine, atelier briques. Présence obligatoire, joie recommandée." },
    ],
  }),
  page({
    id: "web-carrieres", skin: "jobs", site: "Synergex Carrières", section: "Offres d’emploi", date: "Aujourd’hui", url: "carrieres.synergex.biz/offres/synergie-transverse-junior",
    title: "Chargé(e) de synergie transverse junior (H/F)", lead: "CDI · Tour Synergie, Valmont-sur-Deûle · Publiée aujourd’hui",
    blocks: [
      { k: "p", text: "Vous aimez les réunions ? Vous aimez les réunions qui préparent des réunions ? Rejoignez une équipe dynamique, transverse et synergique." },
      { k: "h", text: "Vos missions" },
      { k: "list", items: ["Aligner les synergies.", "Transverser les alignements.", "Transformer des slides en réunions, et inversement.", "Le reste vous sera expliqué un jour."] },
      { k: "h", text: "Votre profil" },
      { k: "list", items: ["Bac + 5, école de commerce appréciée.", "Vous buvez du café avec modération (moins de 40 gobelets par jour).", "Disponible le jeudi à 17 h (impératif)."] },
      { k: "h", text: "Avantages" },
      { k: "list", items: ["Jeudis Synergie", "Fontaine à eau", "Place de parking au niveau −3", "Un gobelet personnalisé à chaque anniversaire d’entreprise"] },
      { k: "btn", label: "Postuler", alert: ["Candidature impossible", "Un profil identique a déjà occupé ce poste."] },
    ],
  }),
  page({
    id: "web-gav", skin: "gouv", site: "Vos Droits Facile", section: "Justice · Fiche pratique", date: "Vérifié le 3 mars 2026", url: "vosdroits-facile.fr/justice/garde-a-vue",
    title: "Garde à vue : quels sont vos droits ?", lead: "Durée, avocat, médecin, proches : ce que vous pouvez demander.",
    blocks: [
      { k: "kv", rows: [["Durée", "24 h, renouvelable une fois"], ["Avocat", "Dès le début, et à chaque audition"], ["Médecin", "Sur simple demande"], ["Proche", "Vous pouvez faire prévenir un proche"], ["Téléphone", "Retiré à l’arrivée (en principe)"]] },
      { k: "h", text: "Et si on a oublié de me prendre mon téléphone ?" },
      { k: "p", text: "Ce cas n’est pas prévu par cette fiche. Il n’arrive jamais." },
      { k: "notice", tone: "info", text: "Ces informations ne remplacent pas les conseils d’un avocat. Même commis d’office. Surtout commis d’office." },
      { k: "ad", title: "Avocat Express Valmont", text: "Un avocat en 3 minutes ⚖️ (hors week-end, hors jours fériés, hors garde à vue).", cta: "Prendre rendez-vous" },
    ],
  }),
  page({
    id: "web-burger", skin: "resto", site: "Burger Titan", section: "Valmont-sur-Deûle", date: "", url: "burgertitan-valmont.fr",
    title: "Burger Titan — le plus grand burger du Nord", lead: "Ouvert tous les jours jusqu’à 4 h. On ne juge pas, on sert.",
    blocks: [
      { k: "img", media: "burger-titan", caption: "Notre statue de six mètres, sur le toit." },
      { k: "h", text: "La carte" },
      { k: "price", label: "Le Titan", price: "12,90 €", note: "Double steak, double cheddar, double serviette" },
      { k: "price", label: "Le Petit Titan", price: "8,50 €", note: "Pour les enfants et les gens raisonnables" },
      { k: "price", label: "Menu XXL", price: "15,90 €", note: "Servi jusqu’à 4 h, sans jugement" },
      { k: "price", label: "Frites du Nord", price: "3,90 €", note: "Cuites à la graisse de bœuf, comme il se doit" },
      { k: "h", text: "Horaires" },
      { k: "kv", rows: [["Tous les jours", "11:00 – 04:00"], ["La statue", "24 h/24"]] },
      { k: "btn", label: "Nous trouver dans Mapz", go: "#/mapz" },
      { k: "notice", tone: "info", text: "Franchise indépendante. Le stagiaire nettoie la statue une fois par an." },
    ],
  }),
  page({
    id: "web-wizh", skin: "shop", site: "Wizh", section: "Mes commandes", date: "", url: "wizh.com/commandes/WZ-88415",
    title: "Suivi de commande · Lampe en forme de chat", lead: "Livraison estimée : 7 à 12 jours ouvrés",
    blocks: [
      { k: "notice", tone: "info", text: "Jour 49 depuis votre commande. Merci pour votre patience exceptionnelle." },
      { k: "kv", rows: [["Commande", "WZ-88415 · 10/10/2026"], ["Article", "Lampe en forme de chat, blanc chaud"], ["Prix", "12,99 €"], ["Transporteur", "WizhPost Économie"]] },
      { k: "list", items: ["10/10 · Commande validée", "14/10 · Colis préparé", "02/11 · Colis en transit international", "19/11 · Colis aperçu dans un centre de tri", "26/11 · Votre colis prend son temps", "Aujourd’hui · Statut inconnu"] },
      { k: "btn", label: "Contacter le vendeur", alert: ["Message envoyé", "Le vendeur répond généralement sous 30 jours. Ou jamais."] },
    ],
  }),
  page({
    id: "web-bonrecoin", skin: "shop", site: "Le Bon Recoin", section: "Mon compte", date: "", url: "lebonrecoin.fr/compte/annonces",
    title: "Mes annonces", lead: "1 annonce vendue · 0 en ligne",
    blocks: [
      { k: "notice", tone: "ok", text: "VENDU · Carte rare dragon holographique, état parfait · 60 €" },
      { k: "kv", rows: [["Achetée", "6 avril 2024 · 180 €"], ["Mise en vente", "1er juin 2025"], ["Vendue", "7 juin 2025 · 60 €"], ["Acheteur", "bonne.affaire59"]] },
      { k: "post", who: "bonne.affaire59", at: "7 juin 2025", text: "Merci, je cherchais une bonne affaire." },
      { k: "h", text: "Recherches enregistrées" },
      { k: "list", items: ["carte dragon holographique (alerte désactivée)", "boule à facettes voiture", "lampe chat (déjà commandée ailleurs)"] },
    ],
  }),
  page({
    id: "web-mutuelle", skin: "sante", site: "Mutuelle Nord-Sourire", section: "Espace adhérent", date: "", url: "nord-sourire.fr/espace-adherent",
    title: "Vos remboursements", lead: "Bonjour Maxime. Vous avez 1 droit non utilisé.",
    blocks: [
      { k: "notice", tone: "info", text: "Votre forfait optique est disponible depuis mars. Il vous attend. Il est patient." },
      { k: "kv", rows: [["Dernier soin", "Dr El Yazidi · 26/11 · en cours de traitement"], ["Forfait optique", "150 € disponibles"], ["Tiers payant", "Activé"]] },
      { k: "btn", label: "Trouver un opticien", go: "#/mapz" },
    ],
  }),
];

export const ITEMS: ItemDef[] = [...IG_MAX, ...IG_OTHERS, ...IG_ADS, ...IG_SUGGESTED, ...IG_STORIES, ...IG_LIVE, ...FB_MAX, ...FB_FEED, ...FB_ADS, ...FB_LIVE, ...WEB];

const LIVE = new Set(["st-kelly-matin", "st-synergex-deuil", "st-burger", "ig-voix-drame", "fb-synergex-deuil", "fb-voix-drame", "fb-brigitte-burger", "fb-voix-fin"]);
export const BASE: string[] = ITEMS.map((i) => i.id).filter((id) => !LIVE.has(id));

export const STEPS: Record<string, Step[]> = {
  "env:1": [
    { delay: 60, effects: [{ deliver: ["st-kelly-matin"] }] },
    { delay: 120, effects: [{ deliver: ["fb-synergex-deuil"] }] },
    { delay: 200, effects: [{ deliver: ["st-synergex-deuil"] }] },
    { delay: 215, effects: [{ deliver: ["fb-voix-drame"] }] },
    { delay: 240, effects: [{ deliver: ["ig-voix-drame"] }] },
  ],
  // Steven ajoute Max à ses Amis proches : la story de 21:31 (livrée avec le mail de l’avocat) a un anneau vert.
  "env:3": [{ delay: 8, effects: [{ notify: { app: "instagrim", title: "Instagrim", body: "steven.stagiaire vous a ajouté(e) à sa liste Amis proches.", link: "#/instagrim/story/story-couloir" } }] }],
  "env:4": [
    { delay: 40, effects: [{ deliver: ["fb-brigitte-burger"] }] },
    { delay: 50, effects: [{ deliver: ["st-burger"] }] },
  ],
  accused: [{ delay: 31.5, effects: [{ deliver: ["fb-voix-fin"], silent: true }] }],
};
