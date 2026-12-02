import "server-only";
import type { PhotoItem } from "@/shared/types";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Groupe « Applis perso » (phase 2) : Galerie et souvenirs, Notes, Wallette, Rappels,
// Fichiers, OùT’es, Dictaphone (docs/audit/03-perso.md §3, bible §7). Réglages, Météo,
// Horloge et Calendrier vivent dans ./system.ts.
// Mêmes exports que les autres groupes : ITEMS, BASE (livrés en silence au déverrouillage),
// STEPS (étapes ajoutées aux déclencheurs d’events.ts).
//
// Interdits (bible §10) : rien qui horodate une action de Max entre 0:30 et 7:00 la nuit du
// 27 au 28 ; aucune Julie, aucun foulard, rien de « Magnolias », aucune trace de Gaëtan
// suspect ; « La Montagne » attend l’épilogue. Un seul « 47 » par appli.
// Tout ce qui n’est pas dans la bible est marqué [Proposition].
//
// Photos `mem-*` : identifiants exacts de la bible §7 (fabriqués par le chantier médias).
// Tant qu’un fichier manque, la Galerie affiche une vignette de repli.

// ————————————————————————————————— Galerie : la pellicule

type Cam = NonNullable<PhotoItem["cam"]>;
interface Shot {
  /** Identifiant du média (bible §7). L’élément s’appelle « ph- » + le reste. */
  m: string;
  at: string;
  title: string;
  place?: string;
  cam?: Cam;
  /** Expéditeur pour une image enregistrée (« WhatsUp · Jojo le Boss »). */
  from?: string;
  people?: string[];
  tags?: string[];
  fav?: boolean;
  flash?: boolean;
  hidden?: boolean;
  live?: boolean;
}

const V = "Valmont-sur-Deûle";
const SHOTS: Shot[] = [
  // 2023
  { m: "mem-gobelet-6ans", at: "2023-11-20 16:12", title: "Gobelet « 6 ANS » sur le bureau", place: V, tags: ["bureau", "synergex", "gobelet", "café", "travail"] },
  { m: "mem-mamie89-cake", at: "2023-11-29 20:06", title: "Le cake de Mamie, 89 ans", place: "Roubaix", people: ["mamie"], tags: ["anniversaire", "gâteau", "cake", "bougies"] },
  { m: "mem-noel23-gratin", at: "2023-12-24 20:41", title: "Le gratin de Noël", place: V, people: ["maman"], tags: ["noël", "gratin", "repas"] },
  { m: "mem-noel23-pull", at: "2023-12-24 23:58", title: "Le pull de Noël oublié", cam: "saved", from: "Messages · Maman 🙏", people: ["maman"], tags: ["noël", "pull", "cadeau"] },
  { m: "mem-raclette-martine", at: "2024-01-01 11:20", title: "Raclette chez Martine", cam: "saved", from: "WhatsUp · Jojo le Boss", people: ["jojo"], tags: ["raclette", "réveillon", "fromage"] },
  { m: "mem-max-dort-reveillon", at: "2024-01-01 11:21", title: "Le réveillon (endormi)", cam: "saved", from: "WhatsUp · Jojo le Boss", tags: ["réveillon", "canapé", "chaussettes"] },
  // 2024
  { m: "mem-clio-serrure", at: "2024-02-10 10:18", title: "Poignée de la Clio, givrée", place: V, tags: ["clio", "voiture", "givre", "hiver"] },
  { m: "mem-devis-garage", at: "2024-02-10 11:47", title: "Devis du garage", place: V, tags: ["devis", "garage", "clio", "document"] },
  { m: "mem-valentin24-cafet", at: "2024-02-14 03:07", title: "Saint-Valentin à la cafétéria du CHU", place: V, people: ["camille"], tags: ["saint-valentin", "frites", "hôpital", "cafétéria"], fav: true },
  { m: "mem-30ans-gateau", at: "2024-03-14 20:12", title: "Gâteau en forme de gobelet, 30 ans", place: V, people: ["camille"], tags: ["anniversaire", "gâteau", "30 ans", "bougies"], fav: true, live: true },
  { m: "mem-30ans-laser", at: "2024-03-16 21:34", title: "Laser game", place: V, people: ["jojo"], tags: ["laser", "anniversaire", "jeu"], flash: true },
  { m: "mem-ecg-frigo", at: "2024-03-18 07:46", title: "L’électrocardiogramme sur le frigo", place: V, people: ["camille"], tags: ["cœur", "frigo", "tachycardie"], fav: true },
  { m: "mem-capture-bonrecoin-achat", at: "2024-04-06 14:03", title: "Capture d’écran : annonce Le Bon Recoin", cam: "screenshot", tags: ["capture", "carte", "dragon", "bon recoin"], hidden: true },
  { m: "mem-carte-dragon", at: "2024-04-06 18:22", title: "La carte du dragon holographique", place: V, tags: ["carte", "dragon", "collection"] },
  { m: "mem-wimereux-digue", at: "2024-05-10 15:20", title: "La digue sous la pluie", place: "Wimereux", tags: ["mer", "pluie", "digue", "vacances", "parapluie"] },
  { m: "mem-wimereux-gaufre", at: "2024-05-10 16:05", title: "Gaufre au sucre (mouillée)", place: "Wimereux", tags: ["gaufre", "pluie", "vacances"] },
  { m: "mem-wimereux-fenetre", at: "2024-05-11 09:15", title: "Deux cafés à la fenêtre du gîte", place: "Wimereux", tags: ["café", "fenêtre", "pluie", "gîte", "vacances"] },
  { m: "mem-fdlm24-garage", at: "2024-06-21 22:40", title: "Fête de la musique, garage de Martine", place: V, people: ["jojo"], tags: ["fête de la musique", "disco", "garage", "nuit"] },
  { m: "mem-jojo30-lan", at: "2024-07-07 19:32", title: "La LAN des 30 ans de Jojo", place: V, people: ["jojo"], tags: ["anniversaire", "jeux", "ordinateur", "garage"] },
  { m: "mem-ardeche-tente", at: "2024-07-21 08:34", title: "La tente sous les chênes", place: "Vallon-Pont-d’Arc", tags: ["camping", "tente", "vacances"] },
  { m: "mem-ardeche-arche", at: "2024-07-23 11:05", title: "L’arche de pierre", place: "Vallon-Pont-d’Arc", tags: ["rivière", "arche", "canoë", "vacances"] },
  { m: "mem-ardeche-canoe", at: "2024-07-23 14:10", title: "Le canoë, retourné", place: "Vallon-Pont-d’Arc", tags: ["canoë", "rivière", "vacances"], fav: true },
  { m: "mem-ardeche-sac", at: "2024-07-23 14:12", title: "Le sac étanche (presque)", place: "Vallon-Pont-d’Arc", tags: ["sac", "clés", "rivière"] },
  { m: "mem-bbq-train", at: "2024-08-17 13:15", title: "Le petit train du jardin", place: V, people: ["gaetan"], tags: ["train", "barbecue", "jardin", "tomates"] },
  { m: "mem-bbq-tisane", at: "2024-08-17 15:40", title: "La tasse « Gaëtan la tisane »", place: V, people: ["gaetan"], tags: ["tisane", "thermos", "jardin"] },
  { m: "mem-cles-beffroi", at: "2024-08-31 10:10", title: "Les clés de l’appartement", place: V, people: ["camille"], tags: ["clés", "bail", "déménagement", "appartement"], fav: true },
  { m: "mem-frigo-escalier", at: "2024-08-31 15:30", title: "Le frigo dans l’escalier", place: V, people: ["jojo", "gaetan"], tags: ["déménagement", "frigo", "escalier"] },
  { m: "mem-cartons-salon", at: "2024-08-31 17:20", title: "Les cartons du salon", place: V, tags: ["déménagement", "cartons", "salon"] },
  { m: "mem-biscotte-carton", at: "2024-08-31 19:05", title: "Biscotte a choisi son carton", place: V, people: ["biscotte"], tags: ["chat", "carton", "déménagement"], fav: true },
  { m: "mem-pull-avis", at: "2024-09-14 08:15", title: "Le pull gris (avis de Biscotte)", place: V, people: ["biscotte"], tags: ["pull", "chat"] },
  { m: "mem-halloween-biscotte", at: "2024-10-31 19:40", title: "Biscotte en citrouille", place: V, people: ["biscotte"], tags: ["halloween", "chat", "citrouille"] },
  { m: "mem-gobelet-7ans", at: "2024-11-20 16:30", title: "Gobelets « 6 ANS » et « 7 ANS »", place: V, tags: ["gobelet", "synergex", "bureau", "travail"] },
  { m: "mem-pot-rachid", at: "2024-11-29 18:22", title: "Pot de départ de Rachid", place: V, tags: ["pot de départ", "bureau", "ballon", "synergex"] },
  { m: "mem-mamie90-chaise-vide", at: "2024-11-29 20:14", title: "Les 90 ans de Mamie", cam: "saved", from: "Messages · Maman 🙏", people: ["mamie"], tags: ["anniversaire", "mamie", "salle des fêtes", "ballons"] },
  { m: "mem-noel24-train-sapin", at: "2024-12-25 15:10", title: "Le circuit autour du sapin", place: "Marcq-en-Barœul", people: ["biscotte"], tags: ["noël", "train", "sapin"] },
  { m: "mem-noel24-cafetiere", at: "2024-12-25 16:30", title: "La cafetière de Danièle", place: "Marcq-en-Barœul", tags: ["noël", "cadeau", "cafetière", "café"] },
  { m: "mem-raclette-2024", at: "2024-12-31 22:30", title: "Raclette chez Martine (2e édition)", place: V, tags: ["raclette", "réveillon", "crémant"], flash: true },
  // 2025
  { m: "mem-valentin25-biscotte", at: "2025-02-14 20:45", title: "Dîner aux chandelles avec Biscotte", place: V, people: ["biscotte"], tags: ["saint-valentin", "pâtes", "chat", "bougie"] },
  { m: "mem-mug-47", at: "2025-03-14 08:10", title: "Le mug gravé", place: V, tags: ["mug", "café", "anniversaire", "pluie"], fav: true },
  { m: "mem-ecg-gateau", at: "2025-03-18 19:32", title: "Le gâteau électrocardiogramme", cam: "saved", from: "WhatsUp · ❤️ Camille", people: ["camille"], tags: ["gâteau", "cœur", "chocolat"] },
  { m: "mem-mariage-baptiste-carton", at: "2025-04-12 18:40", title: "Table n° 9", place: "Wambrechies", tags: ["mariage", "table", "carton"] },
  { m: "mem-mariage-baptiste-piste", at: "2025-04-12 23:50", title: "La piste de danse", place: "Wambrechies", tags: ["mariage", "danse", "nuit", "guirlandes"] },
  { m: "mem-bruges-canal", at: "2025-05-24 15:30", title: "Canal sous la pluie", place: "Bruges", tags: ["canal", "pluie", "vacances", "barque"] },
  { m: "mem-bruges-frites", at: "2025-05-24 17:10", title: "Cornet de frites", place: "Bruges", tags: ["frites", "vacances"] },
  { m: "mem-bruges-pralines", at: "2025-05-25 10:20", title: "La boîte de pralines", place: "Bruges", people: ["camille"], tags: ["pralines", "chocolat", "vacances"] },
  { m: "mem-capture-bonrecoin-vente", at: "2025-06-07 11:48", title: "Capture d’écran : annonce vendue", cam: "screenshot", tags: ["capture", "carte", "dragon", "vente", "bon recoin"] },
  { m: "mem-biarritz-pluie", at: "2025-07-13 11:00", title: "La plage sous la pluie", place: "Biarritz", tags: ["plage", "pluie", "surf", "vacances"] },
  { m: "mem-biarritz-soleil", at: "2025-07-16 15:20", title: "Le seul jour de soleil", place: "Biarritz", people: ["camille"], tags: ["plage", "soleil", "sable", "vacances"], fav: true },
  { m: "mem-biarritz-carte-postale", at: "2025-07-18 18:05", title: "La carte postale", place: "Biarritz", tags: ["carte postale", "pluie", "vacances"] },
  { m: "mem-salon-train-prix", at: "2025-09-20 15:12", title: "La gare miniature, 3e prix", place: V, people: ["gaetan"], tags: ["train", "maquette", "salon", "prix"] },
  { m: "mem-pv-ct-clio", at: "2025-10-18 10:35", title: "Le contrôle technique de la Clio", place: V, tags: ["clio", "contrôle technique", "document", "voiture"] },
  { m: "mem-gobelet-8ans", at: "2025-11-20 16:45", title: "Trois gobelets et un cadeau", place: V, tags: ["gobelet", "synergex", "bureau", "travail"] },
  { m: "mem-cadre-numerique", at: "2025-11-29 17:20", title: "Le cadre photo numérique", place: "Roubaix", people: ["mamie"], tags: ["cadre", "anniversaire", "mamie", "cadeau"] },
  { m: "mem-noel25-pulls", at: "2025-12-24 18:30", title: "Trois pulls de Noël", place: V, people: ["maman"], tags: ["noël", "pull"] },
  // 2026
  { m: "mem-galette-couronne", at: "2026-01-09 12:50", title: "La couronne et la fève", place: V, tags: ["galette", "couronne", "synergex", "bureau"] },
  { m: "mem-valentin26-dessert", at: "2026-02-14 21:15", title: "Fondant au P’tit Beffroi", place: V, people: ["camille"], tags: ["saint-valentin", "dessert", "restaurant", "chocolat"], fav: true },
  { m: "mem-boule-facettes-clio", at: "2026-03-14 18:10", title: "La boule à facettes de la Clio", place: V, tags: ["clio", "boule à facettes", "disco", "anniversaire", "voiture"] },
  { m: "mem-paques-oeufs", at: "2026-04-05 11:30", title: "Les œufs dans les géraniums", place: V, people: ["maman"], tags: ["pâques", "œufs", "balcon", "chocolat"] },
  { m: "mem-somme-velos", at: "2026-05-23 11:20", title: "Deux vélos de location", place: "Saint-Valery-sur-Somme", people: ["camille"], tags: ["vélo", "vacances", "baie"] },
  { m: "mem-somme-phoques", at: "2026-05-23 16:00", title: "Les phoques (au loin)", place: "Saint-Valery-sur-Somme", tags: ["phoques", "mer", "baie", "vacances"], fav: true },
  { m: "mem-fdlm26", at: "2026-06-21 23:10", title: "Fête de la musique, rue Jean-Jaurès", place: V, people: ["jojo"], tags: ["fête de la musique", "nuit", "rue", "enceinte"] },
  { m: "mem-ete-pq", at: "2026-07-13 19:20", title: "Le rouleau (avis de Biscotte)", place: V, people: ["biscotte"], tags: ["chat", "papier toilette", "couloir"] },
  { m: "mem-ete-plateau-tele", at: "2026-07-15 20:40", title: "Plateau-repas, place occupée", place: V, people: ["biscotte"], tags: ["chat", "télé", "pâtes", "canapé"] },
  { m: "mem-braderie-moules", at: "2026-09-05 13:30", title: "Les coquilles de moules", place: "Lille", people: ["jojo"], tags: ["braderie", "moules", "frites"] },
  { m: "mem-vinyle-disco", at: "2026-09-05 15:05", title: "Le vinyle disco à 5 €", place: "Lille", people: ["jojo"], tags: ["vinyle", "disco", "braderie", "musique"], fav: true },
  { m: "mem-capture-wizh", at: "2026-10-10 22:14", title: "Capture d’écran : la lampe en forme de chat", cam: "screenshot", tags: ["capture", "lampe", "chat", "wizh"] },
  { m: "mem-tablette-mamie", at: "2026-11-22 16:40", title: "La tablette de Mamie", cam: "saved", from: "Messages · Maman 🙏", people: ["mamie"], tags: ["tablette", "mamie", "loupe"] },
];

/** Petit hachage stable (tailles de fichier, numéros). */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const size = (min: number, max: number, seed: string, unit = "Mo") => {
  const v = min + ((hash(seed) % 1000) / 1000) * (max - min);
  return unit === "Ko" ? `${Math.round(v)} Ko` : `${v.toFixed(1).replace(".", ",")} Mo`;
};

const hourOf = (at: string) => Number(/ (\d{1,2}):/.exec(at)?.[1] ?? 12);

function exifOf(s: Shot, n: number): { exif: string[]; file: string; device?: string } {
  const cam = s.cam ?? "back";
  const day = s.at.slice(0, 10).replace(/-/g, "");
  if (cam === "screenshot") return { exif: ["Capture d’écran", "1170 × 2532 · PNG"], file: `IMG_${n}.PNG · ${size(0.5, 1.4, s.m)}` };
  if (cam === "saved") return { exif: [`Enregistrée depuis ${s.from ?? "Messages"}`, "1600 × 1200 · JPEG"], file: `IMG-${day}-WA00${10 + (hash(s.m) % 80)}.jpg · ${size(160, 420, s.m, "Ko")}` };
  if (cam === "scan") return { exif: ["Numérisée", "2400 × 1600 · JPEG"], file: `SCAN_${n}.jpg · ${size(0.8, 1.6, s.m)}` };
  const h = hourOf(s.at);
  const dark = h >= 20 || h < 8;
  const iso = dark ? [1250, 1600, 2000][hash(s.m) % 3] : [32, 50, 80, 125, 200][hash(s.m) % 5];
  const speed = dark ? "1/15 s" : ["1/120 s", "1/250 s", "1/500 s", "1/60 s"][hash(s.m) % 4];
  const lines = cam === "front"
    ? ["jPhone 12 · Appareil photo avant", "TrueDepth 12 Mpx ƒ2,2 · 3088 × 2316", `ISO ${iso} · ${speed}${s.flash ? " · Flash" : ""}`]
    : ["jPhone 12 · Appareil photo arrière", "Grand-angle 26 mm ƒ1,6 · 12 Mpx · 3024 × 4032", `ISO ${iso.toLocaleString("fr-FR")} · ${speed} · ${s.flash ? "Flash" : "0 ev"}`];
  if (s.live) lines[0] += " · Live";
  return { exif: lines, file: `IMG_${n}.HEIC · ${size(1.6, 3.9, s.m)}` };
}

const photoId = (m: string) => `ph-${m.replace(/^mem-/, "")}`;

const PHOTOS: ItemDef[] = [...SHOTS]
  .sort((a, b) => a.at.localeCompare(b.at))
  .map((s, i) => {
    const { exif, file } = exifOf(s, 3204 + i * 37 + (hash(s.m) % 30));
    return {
      kind: "photo" as const,
      id: photoId(s.m),
      album: "Récentes",
      at: s.at,
      title: s.title,
      media: s.m,
      place: s.place,
      cam: s.cam ?? "back",
      exif,
      file,
      fav: s.fav,
      people: s.people,
      tags: s.tags,
      hidden: s.hidden,
      notify: false as const,
    };
  });

// Supprimées récemment : deux doublons de la semaine (30 jours avant effacement définitif).
const DELETED: ItemDef[] = [
  { kind: "photo", id: "ph-del-biscotte", album: "Récentes", at: "2026-11-26 15:31", title: "Biscotte (doublon)", media: "biscotte-2", place: V, cam: "back", deletedDaysLeft: 28, exif: ["jPhone 12 · Appareil photo arrière", "Grand-angle 26 mm ƒ1,6 · 12 Mpx · 3024 × 4032", "ISO 200 · 1/60 s · 0 ev"], file: "IMG_6011.HEIC · 2,2 Mo", notify: false },
  { kind: "photo", id: "ph-del-wizh", album: "Récentes", at: "2026-10-10 22:15", title: "Capture d’écran (doublon)", media: "mem-capture-wizh", cam: "screenshot", deletedDaysLeft: 9, exif: ["Capture d’écran", "1170 × 2532 · PNG"], file: "IMG_5873.PNG · 0,9 Mo", notify: false },
];

// ————————————————————————————————— Galerie : bibliothèque, souvenirs, albums

const P = photoId;
const LIBRARY: ItemDef = {
  kind: "library", id: "library", notify: false,
  // Répartition par année (audit 03 §3.3) : 4 812 photos au total, réelles comprises.
  years: { 2013: 84, 2014: 156, 2015: 210, 2016: 268, 2017: 301, 2018: 372, 2019: 498, 2020: 455, 2021: 612, 2022: 540, 2023: 497, 2024: 366, 2025: 281, 2026: 172 },
  videoYears: { 2013: 3, 2014: 6, 2015: 9, 2016: 11, 2017: 12, 2018: 16, 2019: 21, 2020: 24, 2021: 31, 2022: 26, 2023: 20, 2024: 17, 2025: 11, 2026: 7 },
  sync: ["Synchronisation avec Nuage+ en pause", "Stockage Nuage+ saturé · Wi-Fi non connecté"],
  memories: [
    { key: "an", title: "Il y a un an", sub: "29 novembre 2025", cover: "ph-mamie", ids: ["ph-mamie", P("mem-cadre-numerique")] },
    { key: "disco", title: "Synergie Disco Night", sub: "Hier", cover: "ph-selfie", ids: ["ph-flyer", "ph-selfie", "vid-dance"], music: "dance" },
    { key: "biscotte", title: "Biscotte au fil des jours", sub: "2024 – 2026", cover: P("mem-biscotte-carton"), ids: [P("mem-biscotte-carton"), P("mem-pull-avis"), P("mem-halloween-biscotte"), P("mem-noel24-train-sapin"), P("mem-valentin25-biscotte"), P("mem-ete-pq"), P("mem-ete-plateau-tele"), "ph-biscotte-1", "ph-biscotte-2"] },
    { key: "mamie", title: "Mamie Josette", sub: "2023 – 2026", cover: "ph-mamie", ids: [P("mem-mamie89-cake"), P("mem-mamie90-chaise-vide"), "ph-mamie", P("mem-cadre-numerique"), P("mem-tablette-mamie")] },
    { key: "ensemble", title: "Camille et Max", sub: "2024 – 2026", cover: P("mem-biarritz-soleil"), ids: [P("mem-valentin24-cafet"), P("mem-30ans-gateau"), P("mem-ecg-frigo"), P("mem-cles-beffroi"), P("mem-ecg-gateau"), P("mem-bruges-pralines"), P("mem-biarritz-soleil"), P("mem-valentin26-dessert"), P("mem-somme-velos")] },
    { key: "jojo", title: "Jojo et Max", sub: "2024 – 2026", cover: P("mem-fdlm24-garage"), ids: [P("mem-raclette-martine"), P("mem-max-dort-reveillon"), P("mem-30ans-laser"), P("mem-fdlm24-garage"), P("mem-jojo30-lan"), P("mem-frigo-escalier"), P("mem-raclette-2024"), P("mem-fdlm26"), P("mem-braderie-moules"), P("mem-vinyle-disco"), "ph-selfie"] },
    { key: "synergex", title: "Synergex au fil des ans", sub: "2023 – 2026", cover: P("mem-gobelet-8ans"), ids: [P("mem-gobelet-6ans"), P("mem-gobelet-7ans"), P("mem-pot-rachid"), P("mem-gobelet-8ans"), P("mem-galette-couronne"), "ph-flyer"] },
    { key: "noel", title: "Noëls en famille", sub: "2023 – 2025", cover: P("mem-noel24-train-sapin"), ids: [P("mem-noel23-gratin"), P("mem-noel23-pull"), P("mem-noel24-train-sapin"), P("mem-noel24-cafetiere"), P("mem-noel25-pulls")] },
    { key: "somme", title: "Baie de Somme", sub: "Mai 2026", cover: P("mem-somme-phoques"), ids: [P("mem-somme-velos"), P("mem-somme-phoques")] },
    { key: "biarritz", title: "Biarritz", sub: "Juillet 2025", cover: P("mem-biarritz-pluie"), ids: [P("mem-biarritz-pluie"), P("mem-biarritz-soleil"), P("mem-biarritz-carte-postale")] },
    { key: "bruges", title: "Bruges", sub: "Mai 2025", cover: P("mem-bruges-canal"), ids: [P("mem-bruges-canal"), P("mem-bruges-frites"), P("mem-bruges-pralines")] },
    { key: "ardeche", title: "Ardèche", sub: "Juillet 2024", cover: P("mem-ardeche-arche"), ids: [P("mem-ardeche-tente"), P("mem-ardeche-arche"), P("mem-ardeche-canoe"), P("mem-ardeche-sac")] },
    { key: "opale", title: "Côte d’Opale", sub: "Mai 2024", cover: P("mem-wimereux-digue"), ids: [P("mem-wimereux-digue"), P("mem-wimereux-gaufre"), P("mem-wimereux-fenetre")] },
  ],
  albums: [
    { name: "Biscotte 🐈", ids: [P("mem-biscotte-carton"), P("mem-pull-avis"), P("mem-halloween-biscotte"), P("mem-valentin25-biscotte"), P("mem-ete-pq"), P("mem-ete-plateau-tele"), "ph-biscotte-1", "ph-biscotte-2"] },
    { name: "Famille", ids: [P("mem-mamie89-cake"), P("mem-noel23-gratin"), P("mem-mamie90-chaise-vide"), P("mem-noel24-train-sapin"), P("mem-noel24-cafetiere"), P("mem-cadre-numerique"), P("mem-noel25-pulls"), P("mem-paques-oeufs"), P("mem-tablette-mamie")] },
    { name: "Vacances ☀️", ids: [P("mem-wimereux-digue"), P("mem-wimereux-gaufre"), P("mem-wimereux-fenetre"), P("mem-ardeche-tente"), P("mem-ardeche-arche"), P("mem-ardeche-canoe"), P("mem-ardeche-sac"), P("mem-bruges-canal"), P("mem-bruges-frites"), P("mem-bruges-pralines"), P("mem-biarritz-pluie"), P("mem-biarritz-soleil"), P("mem-biarritz-carte-postale"), P("mem-somme-velos"), P("mem-somme-phoques")] },
    { name: "Synergex ☕", ids: [P("mem-gobelet-6ans"), P("mem-gobelet-7ans"), P("mem-pot-rachid"), P("mem-gobelet-8ans"), P("mem-galette-couronne"), "ph-flyer"] },
    { name: "Cartes", ids: [P("mem-carte-dragon"), P("mem-capture-bonrecoin-vente")] },
  ],
  shared: [
    { name: "Jojo & Max 🤙", owner: "Jojo le Boss", ids: [], note: "Album partagé par Jojo le Boss" },
    { name: "Famille Duroc 🙏", owner: "Maman 🙏", ids: [P("mem-noel23-pull"), P("mem-mamie90-chaise-vide"), P("mem-paques-oeufs"), P("mem-tablette-mamie")], note: "Album partagé par Maman 🙏" },
    { name: "Camille ❤️ Max", owner: "❤️ Camille", ids: [P("mem-valentin24-cafet"), P("mem-ecg-frigo"), P("mem-ecg-gateau"), P("mem-biarritz-soleil"), P("mem-valentin26-dessert"), P("mem-somme-velos")], note: "Album partagé par ❤️ Camille" },
  ],
  people: [
    { key: "biscotte", name: "Biscotte", cover: "ph-biscotte-1", pos: "50% 35%", ids: [] },
    { key: "camille", name: "Camille", cover: P("mem-biarritz-soleil"), pos: "50% 70%", ids: [] },
    { key: "jojo", name: "Jojo", cover: "ph-selfie", pos: "28% 32%", ids: [] },
    { key: "maman", name: "Maman", cover: P("mem-paques-oeufs"), pos: "50% 50%", ids: [] },
    { key: "mamie", name: "Mamie Josette", cover: "ph-mamie", pos: "50% 30%", ids: [] },
    { key: "gaetan", name: "Gaëtan", cover: P("mem-bbq-tisane"), pos: "50% 50%", ids: [] },
  ],
  // Carte schématique (France du Nord au Sud, 0-100). Aucun lieu de la nuit.
  places: [
    { name: V, sub: "Nord", x: 60.5, y: 10.6, ids: [] },
    { name: "Roubaix", sub: "Nord", x: 64.6, y: 8.2, ids: [] },
    { name: "Lille", sub: "Nord", x: 62.4, y: 9.4, ids: [] },
    { name: "Marcq-en-Barœul", sub: "Nord", x: 63.6, y: 9.0, ids: [] },
    { name: "Wambrechies", sub: "Nord", x: 61.6, y: 8.6, ids: [] },
    { name: "Wimereux", sub: "Pas-de-Calais", x: 50.8, y: 7.7, ids: [] },
    { name: "Saint-Valery-sur-Somme", sub: "Somme", x: 51.2, y: 14, ids: [] },
    { name: "Bruges", sub: "Belgique", x: 63.2, y: 3.2, ids: [] },
    { name: "Vallon-Pont-d’Arc", sub: "Ardèche", x: 72.2, y: 74.7, ids: [] },
    { name: "Biarritz", sub: "Pyrénées-Atlantiques", x: 26.5, y: 84.4, ids: [] },
  ],
};

// Personnes et lieux : remplis d’après les photos (une seule source de vérité).
{
  const lib = LIBRARY as Extract<ItemDef, { kind: "library" }>;
  for (const s of SHOTS) {
    if (s.hidden) continue;
    for (const p of s.people ?? []) lib.people.find((x) => x.key === p)?.ids.push(P(s.m));
    if (s.place) lib.places.find((x) => x.name === s.place)?.ids.push(P(s.m));
  }
  const add = (key: string, ...ids: string[]) => lib.people.find((x) => x.key === key)?.ids.push(...ids);
  add("biscotte", "ph-biscotte-1", "ph-biscotte-2");
  add("jojo", "ph-selfie");
  add("mamie", "ph-mamie");
  lib.places.find((x) => x.name === V)?.ids.push("ph-selfie", "ph-biscotte-1", "ph-biscotte-2", "vid-dance");
  lib.places.find((x) => x.name === "Roubaix")?.ids.push("ph-mamie");
}

// ————————————————————————————————— Notes

const NOTES: ItemDef[] = [
  {
    kind: "note", id: "note-wifi-maison", title: "Wi-Fi du salon", at: "2024-09-01 21:14", folder: "Notes", pinned: true, notify: false,
    body: ["Réseau : Biscotte-5G", "Le mot de passe est sous la box.", "Camille dit que c’est « évident ». Ça ne l’est pas."],
  },
  {
    // [Proposition] fusion de « Pour Mamie » (phase 1) : les chaussons, pas le foulard (bible §10.2).
    kind: "note", id: "note-mamie", title: "Pour Mamie", at: "Dim. 23:12", folder: "Perso", pinned: true, notify: false,
    body: [
      "Dimanche 29, 11 h, Roubaix. 92 ans.",
      "Des chaussons. Pas connectés. Pas rose bonbon.",
      "Le cake penche : dire « artisanal », pas « accident ».",
      "Rappeler. Pour de vrai, pas « en rentrant ».",
    ],
  },
  {
    // Bible §8.2, 0:22 [Ajout]. Saisie avant le départ de 0:30 ; correction automatique en roue libre.
    kind: "note", id: "note-4-verites", title: "Mes 4 vérités", at: "0:22", folder: "Notes", notify: false,
    body: ["1. Ta synergie.", "2. La machine à café du 4e.", "3. Les Jeudis Synergie.", "4. Mes cartes Pokémon je les ai payées"],
  },
  {
    kind: "note", id: "note-demission", title: "Brouillon", at: "Mer. 23:52", folder: "Boulot 💼", notify: false,
    body: ["« Je poursuis d’autres synergies. » Trop lisse.", "« Je m’en vais. » Trop vrai.", "Garder les deux. Envoyer aucun."],
  },
  {
    kind: "note", id: "note-loyer", title: "Loyer", at: "2026-11-02 8:40", folder: "Notes", notify: false,
    body: ["980 € charges comprises, prélevés le 5.", "L’agence appelle la hausse une « harmonisation ».", "Traduction : la moquette sent encore le chou.", "Ne pas répondre au mail avant d’avoir bu un café."],
  },
  {
    kind: "note", id: "note-discours-mamie", title: "Discours pour Mamie", at: "Mar. 22:40", folder: "Perso", notify: false,
    body: [
      "Mamie, 92 ans.",
      "~~Quarante-sept cafés par jour pendant…~~ non.",
      "Tu m’as appris le vélo, les crêpes, et à ne jamais décrocher pendant le jeu de 19 h.",
      "L’an dernier j’étais là. L’année d’avant, non. Cette année : là. Promis.",
      "Finir par le cake. Dire « artisanal ».",
    ],
  },
  {
    kind: "note", id: "note-dentiste", title: "Dentiste", at: "Lun. 9:20", folder: "Notes", notify: false,
    body: ["Jeudi, 14 h 30 · Dr El Yazidi, rue Pasteur.", "Annuler si la semaine m’avale avant.", "Fil dentaire dans la trousse. Théorie, pour l’instant."],
  },
  {
    kind: "note", id: "note-idees-cadeaux", title: "Idées cadeaux 🎁", at: "Dim. 23:05", folder: "Perso", notify: false,
    body: [
      "**Mamie (92 ans)**",
      "- Des chaussons (voir « Pour Mamie »)",
      "- ~~Cadre photo numérique~~ déjà fait. Elle demande encore comment on l’allume.",
      "**Camille**",
      "- Concert Disco Revival, 14 février. FAIT 🤫",
      "**Maman**",
      "- PAS de tablette. Mamie en a une, ça suffit pour les chaînes.",
      "**Jojo**",
      "- Un vrai casque de DJ (le sien tient au scotch)",
      "**Gaëtan**",
      "- Un wagon HO. Demander lequel à Camille : « pas n’importe lequel ».",
      "**Biscotte**",
      "- Rien. Elle n’aime rien.",
    ],
  },
  {
    kind: "note", id: "note-motivation", title: "Lettre de motivation (brouillon)", at: "2026-11-02 21:30", folder: "Boulot 💼", notify: false,
    body: [
      "Madame, Monsieur,",
      "Passionné par l’énergie depuis neuf ans (correction automatique, je laisse), je souhaite aujourd’hui…",
      "~~transverse~~",
      "… mettre mon expertise au service d’une entreprise qui sait ce que je fais.",
      "Relire. Enlever « synergie ». Il reste trois mots.",
    ],
  },
  {
    kind: "note", id: "note-reunion", title: "Réunion du 12/11 · compte rendu", at: "2026-11-12 10:05", folder: "Boulot 💼", notify: false,
    body: [
      "Participants : JB, moi, quatorze personnes en visio, une plante.",
      "Décisions : aucune.",
      "Prochaine étape : une réunion pour préparer la prochaine réunion.",
      "Action pour moi : « prendre de la hauteur ». Le 4e, c’est déjà haut.",
    ],
  },
  {
    kind: "note", id: "note-jb", title: "Phrases de JB", at: "2026-10-15 17:42", folder: "Boulot 💼", notify: false,
    body: [
      "« On va pas se mentir, on va s’aligner. »",
      "« C’est un sujet. »",
      "« Prends de la hauteur, mais pas trop. »",
      "« On n’est pas là pour être bien. »",
      "2025 : « On a tous un rôle. Le tien, on le cherche. »",
      "2026 : « Je te mets en copie, pas en responsabilité. »",
      "2026 : « C’est un quick win, mais sur le long terme. »",
    ],
  },
  {
    kind: "note", id: "note-temoin", title: "Discours de témoin (pour quand Jojo trouvera quelqu’un)", at: "2026-07-07 23:51", folder: "Perso", notify: false,
    body: [
      "Jojo, on se connaît depuis le CP. Vingt-six ans que tu me dis : « frérot, cette fois c’est la bonne. »",
      "- La perruque du grenier de Martine (toujours la même, depuis 2009)",
      "- Le tapis de souris dans l’entrée",
      "- Ne PAS raconter la LAN",
      "- Remercier Martine pour les raclettes",
      "Conclure : « À l’amour, à la folie, et à la personne qui va devoir écouter tes vocaux. »",
      "(À mettre à jour quand il aura trouvé. Donc jamais ?)",
    ],
  },
  {
    kind: "note", id: "note-femme-parfaite", title: "Jojo : 2026 = femme parfaite.", at: "2026-01-01 00:05", folder: "Notes", notify: false,
    body: ["(Témoin : moi.)"],
  },
  {
    kind: "note", id: "note-vacances", title: "Vacances 2026 ??", at: "2025-08-30 21:15", folder: "Perso", notify: false,
    body: [
      "Ibiza (Jojo) : non.",
      "Biarritz : plus jamais. Six jours de pluie sur sept.",
      "Baie de Somme pour les 31 ans de Camille ? Il y a des phoques.",
      "Juillet : demander mes congés à JB AVANT qu’il invente un plan.",
    ],
  },
  {
    kind: "note", id: "note-cartes", title: "Cartes", at: "2025-06-07 12:10", folder: "Notes", notify: false,
    body: ["Cartes : ne plus acheter. (Sauf si.)", "Dragon holographique : acheté 180 €, revendu 60 €.", "Leçon : 120 €. Jojo dit que la leçon, c’est lui qui me l’a donnée gratuitement."],
  },
  {
    kind: "note", id: "note-clio", title: "Clio", at: "2024-02-10 11:52", folder: "Notes", notify: false,
    body: ["La porte passager ne ferme plus à clé.", "340 €. Plus tard.", "Qui volerait une Clio de 2011 ?"],
  },
  {
    kind: "note", id: "note-resolutions-2025", title: "Résolutions 2025", at: "2025-01-01 11:48", folder: "Notes", notify: false,
    body: ["1. 40 cafés max.", "2. Demander une augmentation (ou un titre).", "3. Rappeler Mamie Josette."],
  },
  {
    kind: "note", id: "note-resolutions-2024", title: "Résolutions 2024", at: "2024-01-01 12:05", folder: "Notes", notify: false,
    body: ["1. 30 cafés max.", "2. Comprendre mon poste.", "3. Rappeler Mamie Josette."],
  },
  {
    kind: "note", id: "note-playlist", title: "À passer à Jojo (fête de la musique)", at: "2026-06-20 22:30", folder: "Perso", notify: false,
    body: ["Pas le même tube deux fois.", "Un truc où on entend les paroles.", "Il n’écoutera pas. Noter quand même."],
  },
  {
    kind: "note", id: "note-camille", title: "Ce que Camille aime", at: "2025-05-10 22:10", folder: "Perso", notify: false,
    body: [
      "- Thé vert, pas de café (je sais)",
      "- Pas de roses : « trop facile »",
      "- Les chats > les chiens. Biscotte > tout.",
      "- Ne JAMAIS dire « t’as l’air fatiguée » après une garde",
      "- Après une nuit, elle dort de 9 h à 16 h : pas d’aspirateur",
      "- 21 mai. Ne pas oublier. (Bruges ✓, Somme ✓)",
    ],
  },
  {
    kind: "note", id: "note-gratin", title: "Gratin (recette de Maman, dictée au téléphone)", at: "2023-12-26 19:20", folder: "Perso", notify: false,
    body: [
      "- Beaucoup de crème. « Beaucoup, mon loulou. »",
      "- Ail frotté sur le plat",
      "- Four à 160°, « jusqu’à ce que ça sente »",
      "- Ne JAMAIS suivre les conseils de Mamie (dixit Maman)",
      "Résultat : raté. Maman dit que c’est le four.",
    ],
  },
  {
    kind: "note", id: "note-numeros", title: "Numéros utiles", at: "2025-09-09 20:02", folder: "Notes", notify: false,
    body: [
      "Véto : Clinique des 4 pattes, 18 rue Pasteur · 03 53 01 44 44",
      "Plombier Kowalski (la fuite de mars) · 06 39 98 51 51",
      "Garage Deûle Auto, demander Sébastien · 03 53 01 56 20",
      "Inès, si Camille ne répond pas · 06 39 98 24 07",
      "Friterie Chez Momo (soirs de garde) · 03 53 01 59 59",
    ],
  },
  {
    kind: "note", id: "note-films", title: "Films à voir (Camille)", at: "2024-10-20 22:40", folder: "Perso", notify: false,
    body: [
      "☑ Les Vacances de Monsieur Pluie",
      "☐ Les Neiges de septembre",
      "☐ Un chat pour Noël 3",
      "☑ Deux cafés et l’addition",
      "☐ Le Bal des comptables",
      "☐ Opération Raclette",
      "☐ Mon voisin le pigeon",
      "☐ Retour à Wimereux (il pleut dans la bande-annonce)",
    ],
  },
  {
    kind: "note", id: "note-business-jojo", title: "Idées de business de Jojo (à ne pas encourager)", at: "2024-12-01 18:00", folder: "Perso", notify: false,
    body: [
      "1. Un food-truck disco (??)",
      "2. Cours d’informatique pour seniors : « hacker gentil »",
      "3. Une appli pour savoir si ta mère est sur Facebouc",
      "4. Location de perruques (il a déjà le stock)",
    ],
  },
  {
    // [Proposition] note verrouillée : s’ouvre avec le code du téléphone, déjà connu à ce stade.
    kind: "note", id: "note-mdp", title: "Mots de passe (NE PAS LIRE CAMILLE)", at: "2026-03-02 14:05", folder: "Notes", locked: true, notify: false,
    body: [
      "Netflux : Biscotte2021!",
      "Nuage+ : pareil, mais avec deux !",
      "Mutuelle : oublié en mars (voir le mail)",
      "Spotifaille : celui de Jojo (il ne le sait pas)",
      "Box : sous la box. Camille a raison.",
      "Camille, si tu lis ça : tu avais dit que tu ne lirais pas.",
    ],
  },
];

// ————————————————————————————————— Wallette

const CN = "linear-gradient(135deg, #24476e 0%, #13263f 60%, #0b1726 100%)";
const WALLET: ItemDef = {
  kind: "wallet", id: "wallet", notify: false,
  cards: [
    {
      id: "cn", type: "payment", name: "Crédit Nordique", label: "VIZZA", bg: CN, number: "•• 4417",
      fields: [{ label: "Titulaire", value: "M. MAXIME DUROC" }],
      back: [{ label: "Compte", value: "Compte courant •• 4417" }, { label: "Plafond de paiement", value: "1 500 € sur 30 jours" }, { label: "Paiement sans contact", value: "Activé" }, { label: "Service client", value: "03 53 01 10 10" }],
    },
    {
      id: "badge", type: "badge", name: "Synergex", label: "BADGE D’ACCÈS", bg: "linear-gradient(135deg, #6f2dbd 0%, #3b1270 100%)", code: "barcode",
      fields: [{ label: "Nom", value: "Maxime DUROC" }, { label: "Fonction", value: "Chargé de synergie transverse junior" }, { label: "Accès", value: "Tour Synergie · 4e étage" }],
      status: "Désactivé le 27 nov. à 18:47",
      back: [{ label: "Émetteur", value: "Synergex · Services généraux" }, { label: "Valable depuis", value: "20 novembre 2017" }, { label: "En cas de perte", value: "Contacter Nadège (RH)" }],
    },
    {
      id: "mutuelle", type: "insurance", name: "Mutuelle Nord-Sourire", label: "TIERS PAYANT 2026", bg: "linear-gradient(135deg, #0b8f8a 0%, #05605c 100%)", code: "qr",
      fields: [{ label: "Adhérent", value: "Maxime DUROC" }, { label: "N° d’adhérent", value: "NS 59 2031 7718" }, { label: "Valable jusqu’au", value: "31/12/2026" }],
      back: [{ label: "Optique", value: "Remboursement disponible (depuis mars)" }, { label: "Dentaire", value: "Tiers payant" }, { label: "Espace adhérent", value: "Mot de passe oublié" }],
    },
    {
      id: "tram", type: "transit", name: "Valmont Mobilité", label: "PASS TRAM", bg: "linear-gradient(135deg, #e4572e 0%, #b13314 100%)", code: "qr",
      fields: [{ label: "Solde", value: "3 trajets" }, { label: "Lignes", value: "A et B" }],
      back: [{ label: "Dernier rechargement", value: "10 trajets · 14/01/2025" }],
    },
    {
      id: "concert", type: "ticket", name: "Disco Revival", label: "CONCERT", bg: "linear-gradient(160deg, #ff2d92 0%, #7a1fa2 55%, #1b1464 100%)", code: "qr",
      fields: [{ label: "Date", value: "dim. 14 févr. 2027 · 20:00" }, { label: "Lieu", value: "Le Colisée de Valmont" }, { label: "Places", value: "2 · rang F · 14-15" }],
      back: [{ label: "Commande", value: "14/10/2026" }, { label: "Billets", value: "Nominatifs : Maxime Duroc" }, { label: "Ouverture des portes", value: "19:00" }],
    },
    {
      id: "levain", type: "loyalty", name: "Boulangerie Au Levain", label: "FIDÉLITÉ", bg: "linear-gradient(135deg, #c88b3a 0%, #8a5a1e 100%)", stamps: { n: 8, of: 10 },
      fields: [{ label: "Tampons", value: "8 sur 10" }, { label: "Récompense", value: "Une baguette offerte" }],
    },
    {
      id: "momo", type: "loyalty", name: "Friterie Chez Momo", label: "CARTE FIDÈLE", bg: "linear-gradient(135deg, #f2c12e 0%, #d98e04 100%)", fg: "#2b1d00", stamps: { n: 7, of: 10 },
      fields: [{ label: "Cornets", value: "7 sur 10" }, { label: "Récompense", value: "Un cornet offert (sauce comprise)" }],
    },
    {
      id: "nordis", type: "loyalty", name: "Hyper Nordis", label: "NORDIS+", bg: "linear-gradient(135deg, #1d7f3a 0%, #0e4a20 100%)", code: "barcode",
      fields: [{ label: "Points", value: "1 284" }, { label: "Bon d’achat", value: "5 € dès 1 500 points" }],
    },
    {
      id: "laser", type: "ticket", name: "Laser Arena Valmont", label: "ENTRÉE", bg: "linear-gradient(135deg, #2c2c2e 0%, #111 100%)", expired: true,
      fields: [{ label: "Date", value: "sam. 16 mars 2024 · 21:00" }, { label: "Formule", value: "Anniversaire · 4 joueurs" }],
    },
    {
      id: "salon", type: "ticket", name: "Salon du modélisme ferroviaire", label: "ENTRÉE", bg: "linear-gradient(135deg, #3a5a40 0%, #1f3324 100%)", expired: true,
      fields: [{ label: "Date", value: "sam. 20 sept. 2025" }, { label: "Lieu", value: "Salle des fêtes de Valmont" }],
    },
  ],
  // Aucun paiement après 0:30 ni pendant la soirée (Max y entrait par la porte de service).
  payments: [
    { card: "cn", at: "Hier 12:31", merchant: "Le Self de la Tour", amount: "6,40 €", place: "Tour Synergie", icon: "🍽️" },
    { card: "cn", at: "Hier 11:02", merchant: "Disco & Paillettes", amount: "9,90 €", place: "En ligne · location", icon: "🪩" },
    { card: "cn", at: "Hier 8:36", merchant: "Proxi Beffroi", amount: "3,80 €", place: V, icon: "🥐" },
    { card: "cn", at: "Jeu. 20:31", merchant: "Ubair Eats", amount: "16,80 €", place: "Friterie Chez Momo", icon: "🍟" },
    { card: "cn", at: "Mar. 18:58", merchant: "Hyper Nordis", amount: "38,62 €", place: V, icon: "🛒" },
    { card: "cn", at: "Mar. 12:28", merchant: "Le Self de la Tour", amount: "6,40 €", place: "Tour Synergie", icon: "🍽️" },
    { card: "cn", at: "Dim. 10:12", merchant: "Boulangerie Au Levain", amount: "4,60 €", place: V, icon: "🥖" },
    { card: "cn", at: "2026-11-02 17:50", merchant: "Station Nordis", amount: "61,40 €", place: V, icon: "⛽" },
    { card: "cn", at: "2026-11-25 09:00", merchant: "Spotifaille", amount: "11,99 €", place: "Abonnement", icon: "🎧", status: "Prélèvement" },
    { card: "cn", at: "2026-11-21 10:40", merchant: "Kev Barbier", amount: "18,00 €", place: V, icon: "✂️" },
    { card: "cn", at: "2026-10-14 20:12", merchant: "Le Colisée de Valmont", amount: "78,00 €", place: "En ligne", icon: "🎟️" },
    { card: "cn", at: "2026-10-10 22:13", merchant: "Wizh", amount: "12,99 €", place: "En ligne", icon: "📦" },
    { card: "cn", at: "2026-10-06 18:40", merchant: "Clinique des 4 pattes", amount: "68,00 €", place: "18 rue Pasteur", icon: "🐈" },
  ],
};

// ————————————————————————————————— Rappels

const REMINDERS: ItemDef = {
  kind: "reminders", id: "reminders", notify: false,
  lists: [
    {
      id: "rappels", name: "Rappels", color: "#0a84ff", icon: "list",
      items: [
        // Bible §7, 58 : créé le 22 novembre [Document « NE PAS OUBLIER CETTE ANNÉE »].
        { title: "Dimanche : anniversaire de Mamie Josette 🎂 (NE PAS OUBLIER CETTE ANNÉE)", due: "Aujourd’hui", flag: true, note: "92 ans. 11 h, Roubaix." },
        { title: "Acheter les chaussons de Mamie", due: "Aujourd’hui", note: "Pas connectés. Pas rose bonbon." },
        { title: "Rappeler Mamie Josette", due: "2026-01-01", recur: "Chaque année", note: "Depuis 2024." },
        { title: "Rendre la perceuse à M. Vercruysse", due: "2026-10-03" },
        { title: "Garage Deûle Auto : rappeler pour le devis", due: "2024-03-01" },
        { title: "Résilier la salle de sport", due: "2024-01-31", note: "Payée vingt-trois mois. Venu deux fois." },
        { title: "Réserver les lunettes disco", done: true },
        { title: "Vaccin de Biscotte", done: true },
        { title: "Racheter un parapluie", done: true },
      ],
    },
    {
      id: "courses", name: "Courses 🛒", color: "#30d158", icon: "cart", shared: "❤️ Camille",
      items: [
        { title: "Café (le gros paquet)" },
        { title: "Croquettes Biscotte (les chères, elle voit la différence)", flag: true },
        { title: "Lait d’avoine (Camille)" },
        { title: "Piles pour la télécommande" },
        { title: "Produit pour le canapé", note: "Avis de Biscotte, mardi." },
        { title: "Fleurs pour Mamie (dimanche)" },
        { title: "Sacs poubelle 50 L", done: true },
        { title: "Litière", done: true },
      ],
    },
    {
      id: "boulot", name: "Boulot 💼", color: "#bf5af2", icon: "case",
      items: [
        { title: "Slides synergie T4 (pour JB)", due: "2026-11-20", note: "Version 12. Personne n’a lu la 11." },
        { title: "Répondre à Nadège (badge)", due: "Lun. 9:00" },
        { title: "Refuser l’invitation du Jeudi Synergie", due: "2026-12-02", recur: "Chaque semaine" },
        { title: "Comprendre mon poste", due: "2026-01-22", recur: "Chaque année" },
        { title: "Inscrire l’équipe au tournoi de baby-foot", done: true },
      ],
    },
    {
      id: "noel", name: "Cadeaux de Noël 🎁", color: "#ff453a", icon: "gift",
      items: [
        { title: "Maman : un plaid (PAS de tablette)" },
        { title: "Camille : le concert Disco Revival", done: true },
        { title: "Jojo : un vrai casque de DJ" },
        { title: "Gaëtan : un wagon HO", note: "Demander lequel à Camille." },
        { title: "Danièle : un livre de recettes" },
        { title: "Francis : un parapluie (il transfère la météo)" },
        { title: "Martine : un appareil à raclette (le sien a trente ans)" },
        { title: "Tonton Fred : rien, il vend des vérandas" },
      ],
    },
  ],
};

// ————————————————————————————————— Fichiers

const FILES: ItemDef = {
  kind: "files", id: "files", notify: false,
  quota: "50 Go sur 50 Go utilisés",
  folders: [
    { name: "Administratif", loc: "nuage", color: "#0a84ff" },
    { name: "Boulot", loc: "nuage", color: "#bf5af2" },
    { name: "Vacances", loc: "nuage", color: "#ff9f0a" },
    { name: "Documents numérisés", loc: "nuage", color: "#30d158" },
    { name: "Téléchargements", loc: "local", color: "#8e8e93" },
  ],
  files: [
    {
      id: "cv-v3", name: "CV_Maxime_Duroc_2026_FINAL_v3.pdf", folder: "Boulot", at: "2026-11-02 21:48", size: "184 Ko", type: "pdf", tags: ["Rouge"],
      doc: {
        title: "Maxime DUROC", header: "Curriculum vitæ", subheader: "Chargé de synergie transverse · 06 39 98 14 03 · max.duroc@gmaille.fr",
        blocks: [
          { k: "h", text: "Expérience" },
          { k: "p", text: "Synergex, Valmont-sur-Deûle — Chargé de synergie transverse junior, depuis novembre 2017. Animation de réunions, production de slides, transformation de slides en réunions." },
          { k: "h", text: "Formation" },
          { k: "p", text: "Sup de Co Métropole, Lille — Promotion 2017." },
          { k: "h", text: "Compétences" },
          { k: "list", items: ["Outils bureautiques (avancé)", "Résilience (testée)", "Anglais : lu, écrit, un peu chanté"] },
          { k: "h", text: "Centres d’intérêt" },
          { k: "list", items: ["Musique disco", "Cartes à collectionner (hors investissement)", "Les chats (de loin)"] },
        ],
      },
    },
    { id: "cv-v2", name: "CV_Maxime_Duroc_2026_FINAL_v2.pdf", folder: "Boulot", at: "2026-11-02 21:20", size: "181 Ko", type: "pdf" },
    {
      id: "paie-10", name: "Fiche_de_paie_2026-10.pdf", folder: "Administratif", at: "2026-11-02 08:12", size: "92 Ko", type: "pdf",
      doc: {
        title: "Bulletin de paie · octobre 2026", header: "Synergex SAS · Tour Synergie, parvis de la Synergie, Valmont-sur-Deûle",
        blocks: [
          { k: "kv", rows: [["Salarié", "Maxime Duroc"], ["Emploi", "Chargé de synergie transverse junior"], ["Entrée", "20/11/2017"], ["Salaire de base", "2 541,00 €"], ["Prime de synergie", "0,00 €"], ["Net à payer", "1 987,40 €"]] },
          { k: "p", text: "Pour être mieux, conservez ce bulletin sans limitation de durée." },
        ],
      },
    },
    {
      id: "bail", name: "Bail_Residence_du_Beffroi_apt32.pdf", folder: "Administratif", at: "2024-08-31 10:02", size: "1,2 Mo", type: "pdf",
      doc: {
        title: "Contrat de location", header: "Agence Deûle Immo · gestion locative",
        blocks: [
          { k: "kv", rows: [["Logement", "Résidence du Beffroi, bât. B, 3e étage, apt 32, 27 rue des Tanneurs"], ["Locataires", "Camille Delattre, Maxime Duroc"], ["Prise d’effet", "1er septembre 2024"], ["Loyer", "980 € charges comprises, prélevé le 5"], ["Animaux", "Autorisés (un chat)"]] },
          { k: "p", text: "Le locataire s’engage à ne pas entreposer d’objets dans les parties communes, plats cuisinés compris." },
        ],
        signature: "Lu et approuvé · C. Delattre · M. Duroc",
      },
    },
    {
      id: "mutuelle", name: "Attestation_mutuelle_2026.pdf", folder: "Administratif", at: "2026-01-12 09:30", size: "74 Ko", type: "pdf",
      doc: {
        title: "Attestation de droits 2026", header: "Mutuelle Nord-Sourire",
        blocks: [
          { k: "kv", rows: [["Adhérent", "Maxime Duroc"], ["Contrat", "Nord-Sourire Essentiel"], ["Période", "01/01/2026 – 31/12/2026"], ["Optique", "Forfait disponible"]] },
        ],
      },
    },
    {
      id: "entretien", name: "Entretien_annuel_2026.pdf", folder: "Boulot", at: "2026-01-22 16:40", size: "210 Ko", type: "pdf",
      doc: {
        title: "Compte rendu d’entretien annuel", header: "Synergex · Ressources humaines", subheader: "Jeudi 22 janvier 2026 · Évaluateur : J.-B. Hautecœur",
        blocks: [
          { k: "kv", rows: [["Objectif 2026", "Comprendre votre poste (reconduit)"], ["Participation aux Jeudis Synergie", "0 sur 48"], ["Point de vigilance", "Consommation de café (estimée à 47 gobelets par jour)"]] },
          { k: "p", text: "Commentaire du salarié : « Je reste à l’écoute. »" },
          { k: "p", text: "Commentaire de l’évaluateur : « C’est un sujet. »" },
        ],
      },
    },
    { id: "slides", name: "Synergie_transverse_T4_v12_FINAL.pptx", folder: "Boulot", at: "2026-11-19 18:02", size: "38,2 Mo", type: "ppt" },
    { id: "organigramme", name: "Organigramme_Synergex_2026.pdf", folder: "Boulot", at: "2026-03-04 10:15", size: "2,4 Mo", type: "pdf" },
    {
      id: "ordonnance", name: "Ordonnance_Dr_Vandamme.pdf", folder: "Documents numérisés", at: "2026-09-14 18:20", size: "640 Ko", type: "pdf",
      doc: {
        title: "Ordonnance", header: "Dr Vandamme · médecine générale · place du Marché, Valmont-sur-Deûle",
        blocks: [
          { k: "p", text: "M. Maxime Duroc, 32 ans." },
          { k: "list", items: ["Réduire la consommation de café.", "Moins de café.", "Vraiment."] },
          { k: "p", text: "À revoir dans trois mois, ou avant si palpitations." },
        ],
        signature: "Dr Vandamme",
      },
    },
    {
      id: "gite", name: "Gite_Les_Mouettes_confirmation.pdf", folder: "Vacances", at: "2024-04-12 20:31", size: "118 Ko", type: "pdf",
      doc: { title: "Confirmation de réservation", header: "Gîte Les Mouettes · Wimereux", blocks: [{ k: "kv", rows: [["Séjour", "du jeudi 9 au dimanche 12 mai 2024"], ["Voyageurs", "2"], ["Total", "285 €"], ["Vue", "Mer (par temps clair)"]] }] },
    },
    {
      id: "camping", name: "Camping_Les_Galets_dOr.pdf", folder: "Vacances", at: "2024-06-02 21:04", size: "96 Ko", type: "pdf",
      doc: { title: "Réservation emplacement", header: "Camping Les Galets d’Or · Vallon-Pont-d’Arc", blocks: [{ k: "kv", rows: [["Séjour", "20 → 27 juillet 2024 (7 nuits)"], ["Emplacement", "n° 112, à l’ombre"], ["Total", "312 €"]] }] },
    },
    {
      id: "bruges", name: "Het_Kleine_Huis_reservation.pdf", folder: "Vacances", at: "2025-04-30 22:12", size: "88 Ko", type: "pdf",
      doc: { title: "Booking confirmation · Confirmation de réservation", header: "Het Kleine Huis · Brugge", blocks: [{ k: "kv", rows: [["Arrivée", "samedi 24 mai 2025"], ["Départ", "dimanche 25 mai 2025"], ["Chambre", "Double, vue canal"], ["Total", "189 €"]] }] },
    },
    { id: "biarritz", name: "Biarritz_location_appartement.pdf", folder: "Vacances", at: "2025-03-08 19:45", size: "154 Ko", type: "pdf" },
    {
      id: "wizh", name: "Facture_Wizh_commande_2026-10-10.pdf", folder: "Téléchargements", at: "2026-10-10 22:15", size: "41 Ko", type: "pdf",
      doc: { title: "Facture", header: "Wizh · commande en ligne", blocks: [{ k: "kv", rows: [["Article", "Lampe en forme de chat (LED)"], ["Prix", "12,99 €"], ["Livraison", "Estimée : 7 à 12 jours"]] }] },
    },
    { id: "photo-id", name: "Photo_identite_CV.jpg", folder: "Téléchargements", at: "2026-11-02 21:05", size: "1,1 Mo", type: "img" },
  ],
};

// ————————————————————————————————— OùT’es (jamais Gaëtan, jamais la Clio, jamais une heure de cette nuit)

const FIND: ItemDef = {
  kind: "findmy", id: "findmy", notify: false,
  landmarks: [
    { name: "Commissariat central", x: 50, y: 47 },
    { name: "CHU de Valmont", x: 71, y: 36 },
    { name: "Résidence du Beffroi", x: 38, y: 60 },
    { name: "Tour Synergie", x: 60, y: 24 },
    { name: "Rue du Marché", x: 46, y: 66 },
    { name: "Domaine de la Colombière", x: 12, y: 44 },
  ],
  people: [
    { id: "camille", name: "❤️ Camille", where: "CHU de Valmont · Urgences", when: "live", x: 71, y: 36, icon: "C", color: "#ff6b81" },
    { id: "maman", name: "Maman 🙏", where: "18 rue du Marché · Domicile", when: "live", x: 46, y: 66, icon: "B", color: "#bf5af2" },
  ],
  devices: [
    { id: "phone", name: "jPhone de Max 🕺", where: "Commissariat central · 1 place de la République", when: "live", x: 50, y: 47, icon: "📱", note: "Ce jPhone" },
    { id: "pods", name: "jPods de Camille", where: "Domaine de la Colombière", when: "Hier", x: 12, y: 44, icon: "🎧", offline: true, note: "Prêtés à Max" },
    { id: "watch", name: "jMontre de Max", where: "Résidence du Beffroi", when: "Mar. 9:12", x: 38, y: 60, icon: "⌚", offline: true, battery: 0 },
    { id: "pad", name: "jPad de Camille", where: "Résidence du Beffroi", when: "Mer. 23:05", x: 38, y: 60, icon: "💻", battery: 64 },
  ],
  objects: [
    { id: "biscotte", name: "Biscotte", where: "Résidence du Beffroi", when: "live", x: 38.6, y: 61, icon: "🐈", note: "Balise sur le collier" },
    { id: "cles", name: "Clés", where: "Commissariat central", when: "7:02", x: 50.6, y: 47.6, icon: "🔑", note: "Porte-clés tasse" },
    { id: "sac", name: "Sac de sport", where: "Résidence du Beffroi", when: "2024-02-03 18:20", x: 37.6, y: 60.4, icon: "🎒" },
  ],
};

// ————————————————————————————————— Dictaphone (aucune voix inventée : mémos non téléchargés)

const MEMOS: ItemDef = {
  kind: "memos", id: "memos", notify: false,
  memos: [
    { id: "m-14", title: "Tour Synergie 14", at: "2026-11-20 16:02", dur: "0:01" },
    { id: "m-t3", title: "Réunion synergie T3 (pour comprendre plus tard)", at: "2026-09-29 10:00", dur: "1:02:14", cloud: true },
    { id: "m-fdlm", title: "Rue Jean-Jaurès", at: "2026-06-21 22:55", dur: "3:41", cloud: true },
    { id: "m-purr", title: "Ronronnement de Biscotte (rare)", at: "2026-03-02 21:30", dur: "0:07", cloud: true, fav: true },
    { id: "m-clio", title: "Bruit bizarre de la Clio (pour le garage)", at: "2025-10-12 17:40", dur: "0:23", cloud: true },
    { id: "m-jojo", title: "Idée de Jojo (il a insisté)", at: "2025-03-02 22:47", dur: "4:47", cloud: true },
    { id: "m-temoin", title: "Discours de témoin, essai 3", at: "2024-07-09 22:10", dur: "2:14", cloud: true },
    { id: "m-cake", title: "Roubaix", at: "2023-11-29 20:30", dur: "6:12", cloud: true },
  ],
};

export const ITEMS: ItemDef[] = [...PHOTOS, ...DELETED, LIBRARY, ...NOTES, WALLET, REMINDERS, FILES, FIND, MEMOS];

export const BASE: string[] = ITEMS.map((i) => i.id);

export const STEPS: Record<string, Step[]> = {};
