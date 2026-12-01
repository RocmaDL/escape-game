import "server-only";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// [Proposition] Fil Facebouc et pages du navigateur.
// Articles et pages livrés en silence au déverrouillage (onglets, favoris, liens) ; la recherche
// du Navigateur n’en livre aucun (action « open », engine.ts). Suite du groupe : extra/social2.ts.

export const ITEMS: ItemDef[] = [
  {
    kind: "post", id: "fb-boulangerie", author: "Au Levain de Valmont", at: "Hier 6:40", notify: false,
    text: "Dimanche on ouvre. Le pain, pas le débat. Il reste deux pains aux noix et zéro patience avant 8 h.",
    likes: 19, commentsCount: 2,
    comments: [
      { author: "Brigitte Duroc", text: "Gardez-moi le pas trop cuit 🙏" },
      { author: "Au Levain de Valmont", text: "Il est déjà dans un sac à votre nom. Enfin, au nom de « la dame du gratin »." },
    ],
  },
  {
    kind: "post", id: "fb-tram", author: "Valmont Mobilité", at: "Hier 7:15", notify: false,
    text: "Ligne A ralentie dimanche entre République et le CHU. Prenez un livre. Ou un inconnu patient. Les deux se trouvent sur le quai.",
    likes: 7, commentsCount: 1,
    comments: [{ author: "M. Vercruysse", text: "La dernière fois l’inconnu n’était pas patient. Moi non plus." }],
  },
  {
    kind: "post", id: "fb-khelifi", author: "Mme Khelifi", group: "Résidence du Beffroi – Entraide", at: "Mar. 7:48", notify: false,
    text: "Local vélos : ouvert, lumière allumée, un gant orphelin sur le guidon. Je ne dirai rien. Je dis tout. Photo dans le groupe, pas ici.",
    likes: 4, commentsCount: 2,
    comments: [
      { author: "Yannick (Proxi)", text: "Le gant est à moi. Le vélo non." },
      { author: "Mme Khelifi", text: "Alors le gant rentre. Le mystère reste." },
    ],
  },
  {
    kind: "post", id: "fb-josette", author: "Josette Duroc", at: "Hier 10:15", notify: false,
    text: "Deuxième texte ici. Brigitte dit que c’est Facebouc. Si vous lisez ceci, dites-le à Maxime : je ne sais pas si c’est parti, et le cake penche toujours.",
    likes: 11, commentsCount: 1,
    comments: [{ author: "Brigitte Duroc", text: "C’est parti maman. Le cake aussi, je passe le chercher. 🙏" }],
  },
  {
    kind: "post", id: "fb-marche", author: "Marché de la République", at: "Mer. 17:05", notify: false,
    text: "Demain : endives, chaussettes du monsieur du bout, et le café qui goûte le carton. Dans cet ordre, si vous tenez à votre matinée.",
    likes: 15, commentsCount: 0, comments: [],
  },

  {
    kind: "article", id: "art-tram", site: "Valmont Mobilité", section: "Infos trafic", date: "Aujourd’hui", url: "valmont-mobilite.fr/ligne-a",
    notify: false,
    title: "Ligne A : dimanche au ralenti",
    lead: "Travaux entre République et le CHU. Comptez un livre, ou vingt minutes.",
    body: [
      "Les rames passent toutes les douze minutes au lieu de six. Le quai de la République reste ouvert. Celui du golf, non : trop de gens s’y perdent en cherchant leur voiture.",
      "L’appli indique « perturbation ». Les habitués traduisent : « marchez si vous avez des jambes, râlez si vous avez du réseau ».",
    ],
  },
  {
    kind: "article", id: "art-levain", site: "Au Levain de Valmont", section: "Horaires", date: "Cette semaine", url: "aulevain-valmont.fr/dimanche",
    notify: false,
    title: "Ouvert dimanche, pain encore chaud à 7 h",
    lead: "La boulangerie de la rue du Marché ne fait pas la grasse matinée.",
    body: [
      "Deux personnes derrière le comptoir, une file qui commence sur le trottoir, et un sac déjà préparé pour « la dame du gratin ». Ils refusent de donner le nom. Tout le quartier le connaît.",
      "Carte bleue acceptée à partir de 9 h. Avant, pièces ou sourire. Le sourire ne paie pas, ils ont vérifié.",
    ],
  },
  {
    kind: "article", id: "art-meteo", site: "Météo Valmont", section: "Hier soir", date: "Hier", url: "meteovalmont.fr/ce-soir",
    notify: false,
    title: "Pluie fine dès 20 h, vent dans les manteaux",
    lead: "Rien de dramatique. Assez pour regretter une veste.",
    body: [
      "Le ciel se couvre en fin d’après-midi. La pluie reste légère, du genre qui mouille les épaules et pas les gros titres.",
      "Température en baisse après minuit. Les terrasses du centre rangeront les chaises sans faire d’histoire.",
    ],
  },
  {
    kind: "article", id: "art-self", site: "Le Self de la Tour", section: "Menu", date: "Cette semaine", url: "self-de-la-tour.fr/vendredi",
    notify: false,
    title: "Vendredi : frites, et une soupe qui hésite",
    lead: "Le menu est affiché. L’enthousiasme, moins.",
    body: [
      "Frites, poulet « selon arrivage », salade qui a déjà beaucoup voyagé. La soupe du jour change de nom et pas de couleur.",
      "Le café du quatrième est signalé en panne pour la troisième fois du mois. Le deuxième étage fait la queue comme un seul homme.",
    ],
  },
  {
    kind: "article", id: "art-veto", site: "Clinique des 4 pattes", section: "Gardes", date: "Cette semaine", url: "4pattes-valmont.fr/garde",
    notify: false,
    title: "Vétérinaire de garde : dimanche compris",
    lead: "Pour les chats qui s’expriment sur les canapés, et les autres.",
    body: [
      "La clinique de la rue Pasteur répond toute la nuit. Prévoir le carnet de vaccination, et une serviette si le patient a des opinions.",
      "Les croquettes « goût poisson sceptique » sont en rupture. Le reste du rayon tient bon.",
    ],
  },
  // ————————————————————————————————— [A2 Social] FACEBOUC : Brigitte, collègues, groupe des Magnolias
  {
    kind: "post", id: "fb-brigitte-mamie", author: "Brigitte Duroc", at: "Il y a 2 j", notify: false, media: "mamie",
    text: "Bon anniversaire en avance à ma maman Josette 🎂❤️ Dimanche c’est le grand jour ! Maxime j’espère que tu n’as pas oublié cette année 🙏🙏",
    likes: 34, commentsCount: 3, reactions: ["👍", "❤️", "🥰"], shares: 2,
    comments: [
      { author: "Josette Duroc", text: "Merci ma fille. C’est quoi ce site ?", at: "2 j", likes: 6 },
      { author: "Brigitte Duroc", text: "C’est Facebouc maman, tout le monde te voit 🙏", at: "2 j", reply: true },
      { author: "Josette Duroc", text: "Bonjour tout le monde", at: "2 j", likes: 21, reply: true },
    ],
  },
  {
    kind: "post", id: "fb-brigitte-chaine", author: "Brigitte Duroc", at: "Il y a 3 j", notify: false,
    text: "⚠️ CE N’EST PAS UNE BLAGUE ⚠️ Si vous ne partagez pas ce message dans les 10 minutes, votre frigo s’éteindra. Le mien s’est éteint en 2019. Je ne prends plus de risques 😱🙏 PARTAGEZ",
    likes: 12, commentsCount: 2, reactions: ["😮", "👍"], shares: 41,
    comments: [
      { author: "Josette Duroc", text: "Partagé 🙏 (où est le bouton)", at: "3 j" },
      { author: "Sylvie Carpentier", text: "Mon frigo marche toujours Brigitte. Je n’ai pas partagé. Je vous tiens au courant.", at: "3 j", likes: 4 },
    ],
  },
  {
    kind: "post", id: "fb-brigitte-gratin", author: "Brigitte Duroc", at: "Il y a 5 j", notify: false,
    slides: [{ emoji: "🥔🧀", text: "Mon gratin du dimanche", bg: "#8a5a1e" }],
    text: "Mon gratin dauphinois 😋 La recette est dans les commentaires. Le secret : beaucoup de crème, et ne JAMAIS écouter les conseils de Josette.",
    likes: 27, commentsCount: 3, reactions: ["❤️", "👍", "😆"], shares: 5,
    comments: [
      { author: "Brigitte Duroc", text: "Recette : 1 kg de patates, 1 litre de crème, 1 litre de crème. Four 2 h. Amen 🙏", at: "5 j", likes: 9 },
      { author: "Josette Duroc", text: "Pas d’ail ?", at: "5 j" },
      { author: "Brigitte Duroc", text: "Maman on en a parlé.", at: "5 j", reply: true, likes: 14 },
    ],
  },
  {
    kind: "post", id: "fb-brigitte-bonjour", author: "Brigitte Duroc", at: "Hier 7:01", notify: false,
    slides: [{ emoji: "☕🌸", text: "Bonne journée à tous mes amis ! Que Dieu bénisse votre café", bg: "#c2407a" }],
    text: "Bonjour à tous 🌸☕🙏",
    likes: 18, commentsCount: 1, reactions: ["❤️", "🥰"], shares: 3,
    comments: [{ author: "Sylvie Carpentier", text: "Bonne journée Brigitte 🌸 (il est 7 h, on dort)", at: "Hier" }],
  },
  {
    kind: "post", id: "fb-kelly", author: "Kelly Compta", at: "Il y a 40 min", notify: false,
    text: "Hier soir c’était LÉGENDAIRE 😂😂😂 Je ne me souviens de rien mais j’ai 214 stories pour me rafraîchir la mémoire 😂",
    likes: 46, commentsCount: 2, reactions: ["😆", "👍", "❤️"],
    comments: [
      { author: "Steven Stagiaire", text: "J’ai tout filmé aussi, on fait un montage ?", at: "30 min", likes: 2 },
      { author: "Kelly Compta", text: "NON 😂😂", at: "28 min", reply: true, likes: 11 },
    ],
  },
  {
    kind: "post", id: "fb-steven", author: "Steven Stagiaire", at: "Il y a 4 h", notify: false,
    text: "Ce que l’afterwork d’hier m’a appris sur le leadership 🧵 (1/12)\n\n1. Un buffet n’est jamais « juste un buffet ».\n2. La fontaine à chocolat est un écosystème.\n3. Quand le micro est ouvert, il est ouvert.\n\nAgree ? 🚀 #growthmindset",
    likes: 3, commentsCount: 1, reactions: ["👍"],
    comments: [{ author: "Brigitte Duroc", text: "Très bien jeune homme 👍🙏 Vous connaissez mon fils ?", at: "4 h", likes: 1 }],
  },
  {
    kind: "post", id: "fb-monique", author: "Monique R.", group: "Voisins Vigilants – Les Magnolias", at: "Lun. 18:20", notify: false,
    text: "RAPPEL : les poubelles jaunes, c’est le MARDI. Pas le lundi, Gérard. Pas le mercredi, Gérard. Le MARDI.",
    likes: 9, commentsCount: 3, reactions: ["👍", "😆"],
    comments: [
      { author: "Gérard Lemoine", text: "Pourquoi tu me tagues pas si c’est pour moi", at: "Lun." },
      { author: "Monique R.", text: "Je ne sais pas taguer Gérard.", at: "Lun.", reply: true },
      { author: "Paulette V.", text: "Moi je les sors le jeudi depuis 1997 et personne ne m’a rien dit", at: "Lun.", likes: 3 },
    ],
  },
  {
    kind: "post", id: "fb-paulette", author: "Paulette V.", group: "Voisins Vigilants – Les Magnolias", at: "Il y a 6 j", notify: false,
    text: "ALERTE 😱 Chat roux perdu, répond au nom de Caramel. … Fausse alerte, il était dans ma cuisine. Il me regarde. Je crois qu’il était là depuis le début.",
    likes: 14, commentsCount: 2, reactions: ["😆", "❤️"],
    comments: [
      { author: "Jean-Marc D.", text: "Content pour Caramel", at: "6 j", likes: 2 },
      { author: "Monique R.", text: "Ce n’est pas le groupe pour ça Paulette (je suis contente aussi)", at: "6 j", likes: 5 },
    ],
  },
  {
    kind: "post", id: "fb-jeanmarc", author: "Jean-Marc D.", group: "Voisins Vigilants – Les Magnolias", at: "Il y a 2 sem.", notify: false,
    text: "Quelqu’un a taillé ma haie en forme de canard pendant la nuit. Je ne suis pas en colère. Je veux juste savoir comment. C’est très réussi.",
    likes: 22, commentsCount: 2, reactions: ["😮", "😆"],
    comments: [
      { author: "Gérard Lemoine", text: "C’est un cygne", at: "2 sem." },
      { author: "Jean-Marc D.", text: "Gérard c’était toi ??", at: "2 sem.", reply: true },
    ],
  },
  {
    kind: "post", id: "fb-synergex-fontaine", author: "Synergex", at: "Il y a 2 j", notify: false,
    text: "J-2 avant la Synergie Disco Night 🪩 Au programme : buffet signé La Famiglia, fontaine à chocolat de 3 mètres, atelier « lâcher-prise ». Tenue disco exigée. La synergie, elle, est obligatoire.",
    likes: 58, commentsCount: 2, reactions: ["👍", "❤️", "😮"], shares: 4,
    comments: [
      { author: "Kelly Compta", text: "J’ai déjà ma perruque 😂😂", at: "2 j", likes: 7 },
      { author: "Steven Stagiaire", text: "Est-ce que l’atelier lâcher-prise compte comme formation ?", at: "2 j" },
    ],
  },
  {
    kind: "post", id: "fb-video-lasagnes", author: "La Famiglia Corleoni", at: "Il y a 4 j", notify: false, reel: true, media: "buffet",
    text: "Les lasagnes de Nonna en 60 secondes 🍝 (la recette complète reste dans la famille. Pour toujours.)",
    likes: 312, commentsCount: 1, reactions: ["❤️", "😮"], shares: 88,
    comments: [{ author: "Brigitte Duroc", text: "Il manque la crème 🙏", at: "4 j", likes: 3 }],
  },
  {
    kind: "post", id: "fb-video-chat", author: "Chats Qui Jugent", at: "Il y a 1 sem.", notify: false, reel: true,
    slides: [{ emoji: "🐈🎹", text: "Ce chat joue du piano. Mal. Mais avec conviction.", bg: "#2d3a55" }],
    text: "Le talent n’attend pas le nombre de pattes 🎹",
    likes: 18400, commentsCount: 0, reactions: ["😆", "❤️", "😮"], shares: 2300, comments: [],
  },
  {
    kind: "post", id: "fb-video-burger", author: "Burger Titan Valmont", at: "Il y a 2 sem.", notify: false, reel: true, media: "burger-titan",
    text: "Nettoyage annuel de notre burger de 6 m 🍔🚿 Il faut 3 heures, 2 nacelles et 1 stagiaire courageux.",
    likes: 940, commentsCount: 0, reactions: ["😮", "👍"], shares: 51, comments: [],
  },
  {
    kind: "post", id: "fb-brigitte-priere", author: "Brigitte Duroc", at: "", notify: { app: "facebouc", title: "Brigitte Duroc", body: "a publié : « Mon loulou a des petits soucis… »" },
    text: "Mon loulou a des petits soucis avec la police 😱 IL EST INNOCENT. Il ne ferait pas de mal à une mouche, il s’excuse quand il marche sur une fourmi. 1 partage = 1 prière 🙏🕯️🙏",
    likes: 61, commentsCount: 4, reactions: ["🥰", "😢", "👍"], shares: 37,
    comments: [
      { author: "Josette Duroc", text: "Partagé 🙏 Maxime appelle ta grand-mère", at: "à l’instant", likes: 8 },
      { author: "Sylvie Carpentier", text: "Courage Brigitte. Il a l’air si gentil sur les photos de communion.", at: "à l’instant", likes: 3 },
      { author: "Brigitte Duroc", text: "Merci Sylvie 🙏 Il avait 8 ans mais il n’a pas changé", at: "à l’instant", reply: true },
      { author: "Steven Stagiaire", text: "Je peux partager ça sur LinkedOut ? #resilience", at: "à l’instant" },
    ],
  },
  {
    kind: "post", id: "fb-brigitte-cierges", author: "Brigitte Duroc", at: "", notify: false,
    slides: [{ emoji: "🕯️🕯️🕯️", text: "3e cierge allumé", bg: "#4a2a10" }],
    text: "Troisième cierge 🙏🙏🙏 Le monsieur de l’église m’a fait une carte de fidélité. Au dixième, le onzième est offert.",
    likes: 29, commentsCount: 1, reactions: ["🥰", "😆"],
    comments: [{ author: "Josette Duroc", text: "Prends-en un pour moi", at: "à l’instant" }],
  },
  {
    kind: "comments", id: "fb-gerard-suite", post: "fb-gerard",
    comments: [
      // « at: "" » : heure de jeu de la livraison (projection.ts), jamais une heure dans le futur.
      { author: "Jean-Marc D.", text: "Il y avait des gyrophares en face vers 2 h. Quelqu’un sait ce qui se passe ?", at: "", likes: 2 },
      { author: "Monique R.", text: "On ne fait pas de commérages dans ce groupe. (Mais quelqu’un sait ?)", at: "", likes: 6 },
      { author: "Paulette V.", text: "Gérard ta caméra elle fait aussi la radio ?", at: "" },
      { author: "Gérard Lemoine", text: "Paulette c’est pas une radio c’est une caméra. Avec son wifi à elle. C’est le vendeur qui a dit.", at: "", reply: true },
      { author: "Paulette V.", text: "Moi j’ai entendu un bruit de portail, puis plus rien. J’ai remis mes boules Quies.", at: "", likes: 1 },
      { author: "Jean-Marc D.", text: "Ma femme dit que c’était un klaxon. Moi je dormais. Je dors toujours, techniquement.", at: "", likes: 3 },
      { author: "Paulette V.", text: "Gérard tu as encore laissé ta lumière de garage allumée, ça fait trois nuits", at: "" },
      { author: "Gérard Lemoine", text: "C’est pour la caméra Paulette", at: "", reply: true },
      { author: "Monique R.", text: "Je rappelle la règle n° 4 : on ne publie pas les vidéos des voisins sans leur accord. Même si on ne sait pas s’en servir.", at: "", likes: 4 },
    ],
  },

  // ————————————————————————————————— [A2 Social] INSTAGRIM : le fil d’accueil et les reels
  {
    kind: "post", id: "ig-jojo", app: "instagrim", handle: "jojo_h4ck", author: "Jojo 💻🕺", at: "Il y a 3 h", rank: 95, notify: false, media: "jm-bruno",
    text: "Elle ❤️ Le coup de foudre existe frérot. #amour #discoNight #elleEstParfaite",
    likes: 12, commentsCount: 2,
    comments: [
      { author: "kelly.compta", text: "😂😂😂😂😂", at: "2 h", likes: 9 },
      { author: "jojo_h4ck", text: "@kelly.compta pourquoi tu ris", at: "2 h" },
    ],
  },
  {
    kind: "post", id: "ig-kelly-tablier", app: "instagrim", handle: "kelly.compta", author: "Kelly 💅", at: "Hier 21:02", rank: 90, notify: false, media: "selfie-tablier",
    location: "Domaine de la Colombière", likedBy: "steven.stagiaire", tagged: ["le_maxou", "jojo_h4ck"],
    text: "Spotted : Max et ses potes en tablier 😂😂 La Famiglia a sorti les tabliers, on a sorti les téléphones #afterwork #synergie #tablierGate",
    likes: 74, commentsCount: 3,
    comments: [
      { author: "jojo_h4ck", text: "frérot t’es beau 😍", at: "12 h", likes: 3 },
      { author: "steven.stagiaire", text: "Je peux reposter sur LinkedOut ?", at: "12 h" },
      { author: "kelly.compta", text: "@steven.stagiaire NON 😂😂", at: "12 h", likes: 15 },
    ],
  },
  {
    kind: "post", id: "ig-steven-buffet", app: "instagrim", handle: "steven.stagiaire", author: "Steven | Growth Mindset 🚀", at: "Hier 22:12", rank: 85, notify: false, media: "buffet",
    location: "Domaine de la Colombière",
    slides: [
      { text: "Leçon n° 1 : le buffet, c’est du réseau.", emoji: "🍝", bg: "#0a6cff" },
      { text: "Leçon n° 2 : le réseau, c’est du buffet.", emoji: "🤝", bg: "#2d2a6e" },
      { text: "Leçon n° 3 : je suis stagiaire et j’ai mangé 4 parts.", emoji: "🚀", bg: "#6e2a5c" },
    ],
    text: "Ce que les lasagnes m’ont appris sur le leadership 🚀 Swipe ➡️ #growthmindset #networking #lasagnes #stagiaireMaisPasQue",
    likes: 23, commentsCount: 2,
    comments: [
      { author: "synergex_officiel", text: "Au-delà du possible 💙", at: "10 h", likes: 1 },
      { author: "lafamiglia.corleoni", text: "4 parts. On compte. 🤌", at: "9 h", likes: 7 },
    ],
  },
  {
    kind: "post", id: "ig-valmont-memes", app: "instagrim", handle: "valmont.memes", author: "Valmont Memes", at: "Il y a 5 h", rank: 80, notify: false, likedBy: "kelly.compta",
    slides: [
      { text: "Valmont en novembre", emoji: "🌧️", bg: "#34495e" },
      { text: "Valmont en juillet", emoji: "🌧️", bg: "#4d6b3c" },
      { text: "Valmont le jour de ton mariage", emoji: "⛈️", bg: "#2c2c3a" },
    ],
    text: "280 jours de pluie par an et on dit encore « il va faire beau cet après-midi » 😤 #valmont #nord #onYCroit",
    likes: 1204, commentsCount: 2,
    comments: [
      { author: "kelly.compta", text: "Le mariage 😂😂😂", at: "4 h", likes: 22 },
      { author: "burgertitan.valmont", text: "Notre burger aussi a besoin d’un parapluie 🍔☔", at: "3 h", likes: 40 },
    ],
  },
  {
    kind: "post", id: "ig-compta-memes", app: "instagrim", handle: "comptables.en.detresse", author: "Comptables en détresse", at: "Il y a 8 h", rank: 75, notify: false, likedBy: "kelly.compta",
    slides: [{ text: "Quand le tableur affiche #REF! un vendredi à 17 h 59", emoji: "😐", bg: "#1d6b3a" }],
    text: "Taguez votre collègue de la compta 😂 #compta #excel #vendredi",
    likes: 8402, commentsCount: 1,
    comments: [{ author: "kelly.compta", text: "C’est moi 😂😂 c’est littéralement moi", at: "7 h", likes: 3 }],
  },
  {
    kind: "post", id: "ig-synergex", app: "instagrim", handle: "synergex_officiel", author: "Synergex", at: "Hier 9:00", rank: 70, notify: false,
    slides: [
      { text: "10 conseils pour être mieux", emoji: "✨", bg: "#0a6cff" },
      { text: "Conseil n° 7 : ne soyez pas bien.", emoji: "🙅", bg: "#0050c8" },
      { text: "Conseil n° 8 : soyez mieux.", emoji: "📈", bg: "#003a91" },
    ],
    text: "Notre newsletter en 3 slides ✨ Ensemble, au-delà du possible. #synergie #transverse #mieux",
    likes: 31, commentsCount: 1,
    comments: [{ author: "steven.stagiaire", text: "Le conseil n° 7 a changé ma vie 🙏", at: "Hier" }],
  },
  {
    kind: "post", id: "ig-famiglia", app: "instagrim", handle: "lafamiglia.corleoni", author: "La Famiglia Corleoni", at: "Hier 11:00", rank: 65, notify: false,
    slides: [{ text: "La lasagne de Nonna. Recette secrète. Vraiment secrète. Ne demandez pas.", emoji: "🍝🤌", bg: "#6d1b24" }],
    text: "Rien d’autre. 🍝 #traiteur #depuis1987 #rienDAutre",
    likes: 402, commentsCount: 1,
    comments: [{ author: "steven.stagiaire", text: "Je peux avoir la recette pour mon LinkedOut ?", at: "Hier" }],
  },
  {
    kind: "post", id: "ig-burgertitan", app: "instagrim", handle: "burgertitan.valmont", author: "Burger Titan Valmont 🍔", at: "Il y a 2 j", rank: 60, notify: false, media: "burger-titan",
    text: "Menu XXL à 4 h du matin : on ne juge pas, on sert. 🍔 #burgertitan #6metres #insomnie",
    likes: 288, commentsCount: 1,
    comments: [{ author: "valmont.memes", text: "Le seul monument de Valmont 🙏", at: "2 j", likes: 12 }],
  },
  {
    kind: "post", id: "ig-biscotte", app: "instagrim", handle: "biscotte.lechat", author: "Biscotte 🐈", at: "Il y a 4 j", rank: 55, notify: false, media: "biscotte-2", likedBy: "le_maxou",
    text: "Je méprise, donc je suis. 🐈 (compte géré par mon humaine) #chat #mepris",
    likes: 96, commentsCount: 1,
    comments: [{ author: "le_maxou", text: "Elle m’a encore griffé ce matin ❤️", at: "4 j", likes: 4 }],
  },
  {
    kind: "post", id: "ig-reel-steven", app: "instagrim", handle: "steven.stagiaire", author: "Steven | Growth Mindset 🚀", at: "Il y a 9 h", rank: 50, notify: false, reel: true, media: "buffet",
    location: "Son original · steven.stagiaire",
    text: "POV : tu es stagiaire et tu filmes tout pour le LinkedOut 🎥 #pov #stagiaire",
    likes: 41, commentsCount: 1,
    comments: [{ author: "kelly.compta", text: "Tu m’as filmée en train de manger 😭😂", at: "8 h" }],
  },
  {
    kind: "post", id: "ig-reel-tram", app: "instagrim", handle: "valmont.memes", author: "Valmont Memes", at: "Il y a 1 j", rank: 49, notify: false, reel: true,
    slides: [{ text: "Moi quand le tram A passe toutes les 12 minutes au lieu de 6", emoji: "🚋🧍", bg: "#4a3a6e" }],
    location: "Musique originale · valmont.memes",
    text: "Vivre à Valmont, c’est apprendre la patience 🧘 #valmont #tram",
    likes: 3302, commentsCount: 0, comments: [],
  },
  {
    kind: "post", id: "ig-reel-chat", app: "instagrim", handle: "chats.qui.jugent", author: "Chats Qui Jugent", at: "Il y a 3 j", rank: 48, notify: false, reel: true,
    slides: [{ text: "Le chat de ta copine quand tu rentres à 7 h du matin", emoji: "🐈😾", bg: "#5c3a1e" }],
    location: "Son original · chats.qui.jugent",
    text: "Il sait. Il sait toujours. #chat #jugement",
    likes: 51200, commentsCount: 1,
    comments: [{ author: "biscotte.lechat", text: "Je confirme.", at: "3 j", likes: 880 }],
  },

  // ————————————————————————————————— [A2 Social] LA VOIX DE VALMONT : articles d’ambiance
  {
    kind: "article", id: "art-pompon", site: "La Voix de Valmont", section: "Chiens perdus", date: "Hier", url: "lavoixdevalmont.fr/chiens-perdus/pompon", notify: false,
    title: "Chien perdu : Pompon, caniche abricot, répond à « Pompon » ou à « fromage »",
    lead: "Sa propriétaire offre une récompense : une tarte au maroilles.",
    body: [
      "Pompon a disparu mardi soir près du marché de la République. Il porte un petit manteau à carreaux et « un regard qui en dit long ».",
      "« Il ne répond pas toujours à son nom, mais il répond toujours au mot fromage », précise sa maîtresse, Mme Dubois, 79 ans. La tarte est déjà au four.",
      "Mise à jour : Pompon a été aperçu devant la fromagerie Lemaire. Il refuse de partir.",
    ],
  },
  {
    kind: "article", id: "art-pluie", site: "La Voix de Valmont", section: "Société", date: "Il y a 3 jours", url: "lavoixdevalmont.fr/societe/toit-ville", notify: false,
    title: "280 jours de pluie par an : un élu propose de couvrir la ville d’un toit",
    lead: "Le projet, estimé à « beaucoup d’argent », a été voté à main levée. Sous un parapluie.",
    body: [
      "Lors du dernier conseil municipal, un adjoint a présenté un projet de « grand préau citoyen » couvrant le centre-ville. Coût estimé : « beaucoup ». Délai : « dès qu’il fera beau pour les travaux ».",
      "L’opposition dénonce « une idée qui prend l’eau ». La majorité répond qu’« au moins, elle ne la prendra plus ».",
    ],
  },
  {
    kind: "article", id: "art-fontaine", site: "La Voix de Valmont", section: "Sortir", date: "Il y a 4 jours", url: "lavoixdevalmont.fr/sortir/fontaine-chocolat", notify: false,
    title: "Une fontaine à chocolat de trois mètres attendue au Domaine de la Colombière",
    lead: "Le « plus grand afterwork du Nord » promet du disco, des lasagnes et un atelier lâcher-prise.",
    body: [
      "Le Domaine de la Colombière accueillera vendredi la « Synergie Disco Night » d’une grande entreprise de la ville. Au menu : un buffet du traiteur La Famiglia et une fontaine à chocolat de trois mètres, « livrée en trois morceaux et en une seule fois ».",
      "Les organisateurs rappellent que la tenue disco est exigée. Les paillettes, elles, sont « fortement recommandées, mais elles vous suivront jusqu’à Noël ».",
    ],
  },
  {
    kind: "article", id: "art-pigeon", site: "La Voix de Valmont", section: "Insolite", date: "La semaine dernière", url: "lavoixdevalmont.fr/insolite/pigeon-jean-pierre", notify: false,
    title: "Jean-Pierre, le pigeon à un pied qui a adopté un balcon",
    lead: "Il vient chaque matin à 7 h 01. Sa voisine de balcon a créé une page en son honneur.",
    body: [
      "Il s’appelle Jean-Pierre, il n’a qu’un pied et beaucoup d’aplomb. Depuis trois semaines, ce pigeon se pose chaque matin sur le même balcon et attend sa biscotte.",
      "« Il est très poli, il ne roucoule qu’après le café », témoigne la propriétaire du balcon, qui le soupçonne d’avoir « vu des choses ». Un vétérinaire confirme : « Il va très bien. Mieux que moi. »",
    ],
  },
];

export const BASE: string[] = [
  "fb-boulangerie", "fb-tram", "fb-khelifi", "fb-josette", "fb-marche",
  // [A2 Social]
  "fb-brigitte-mamie", "fb-brigitte-chaine", "fb-brigitte-gratin", "fb-brigitte-bonjour", "fb-kelly", "fb-steven",
  "fb-monique", "fb-paulette", "fb-jeanmarc", "fb-synergex-fontaine", "fb-video-lasagnes", "fb-video-chat", "fb-video-burger",
  "ig-jojo", "ig-kelly-tablier", "ig-steven-buffet", "ig-valmont-memes", "ig-compta-memes", "ig-synergex", "ig-famiglia",
  "ig-burgertitan", "ig-biscotte", "ig-reel-steven", "ig-reel-tram", "ig-reel-chat",
  "art-pompon", "art-pluie", "art-fontaine", "art-pigeon", "art-tram", "art-levain", "art-meteo", "art-self", "art-veto",
];

export const STEPS: Record<string, Step[]> = {
  // [A2 Social] Brigitte réagit sur Facebouc ; la suite des 14 commentaires arrive avec le post de Gérard.
  "env:2": [{ delay: 80, effects: [{ deliver: ["fb-brigitte-priere"] }] }],
  "env:3": [{ delay: 30, effects: [{ deliver: ["fb-gerard-suite"], silent: true }] }],
  "env:5": [{ delay: 120, effects: [{ deliver: ["fb-brigitte-cierges"], silent: true }] }],
};
