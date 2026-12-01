import "server-only";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// [Proposition] Vie déjà dans le téléphone au déverrouillage.
// Préfixe « a- » : à date égale, ces messages se rangent avant ceux de l’enquête.
// notify: false : pas de bannière. Les relances plus tard restent silencieuses aussi.

export const ITEMS: ItemDef[] = [
  { kind: "msg", id: "a-mam-1", thread: "t-maman", from: "me", at: "Hier 12:02", notify: false, text: "Maman je passe dimanche. Dis à mamie que j’apporte rien d’électrique." },
  { kind: "msg", id: "a-mam-2", thread: "t-maman", from: "Maman", at: "Hier 12:04", notify: false, text: "Elle veut des chaussons. Pas un robot. Elle a été claire. 🙏" },
  { kind: "msg", id: "a-mam-3", thread: "t-maman", from: "Maman", at: "Hier 18:40", notify: false, text: "J’ai fait un gratin. Il t’attend. Il refroidit. Il juge." },

  { kind: "msg", id: "a-cam-1", thread: "w-camille", from: "me", at: "Lun. 21:10", notify: false, text: "Biscotte a vomi sur le canapé. Je crois que c’est un avis." },
  { kind: "msg", id: "a-cam-2", thread: "w-camille", from: "Camille", at: "Lun. 21:11", notify: false, text: "C’est sa façon de dire qu’elle t’aime. Ou l’inverse. Nettoie avant que ça vote." },
  { kind: "msg", id: "a-cam-3", thread: "w-camille", from: "me", at: "Mar. 8:02", notify: false, text: "En retard. La synergie n’attend pas. Si : attendre, c’est son seul talent." },

  { kind: "msg", id: "a-jo-1", thread: "w-jojo", from: "Jojo", at: "Mar. 19:02", notify: false, text: "Frérot la chemise à paillettes est au pressing. Ils ont cru à une alerte." },
  { kind: "msg", id: "a-jo-2", thread: "w-jojo", from: "me", at: "Mar. 19:04", notify: false, text: "Dis-leur que c’est un vêtement. Pas une météo." },

  { kind: "msg", id: "a-disco-1", thread: "w-disco", from: "Steven", at: "Hier 16:02", notify: false, text: "Qui amène les gobelets ? Moi j’amène la caméra et le mindset 🚀" },
  { kind: "msg", id: "a-disco-2", thread: "w-disco", from: "Kelly", at: "Hier 16:11", notify: false, text: "Steven, si tu filmes le buffet, je te facture l’heure. En gobelets." },
  { kind: "msg", id: "a-disco-3", thread: "w-disco", from: "Dédé", at: "Hier 16:40", notify: false, text: "Je passe prendre les glaçons. Quelqu’un a vu mes clés de vestiaire ?" },

  { kind: "msg", id: "a-syn-1", thread: "w-synergies", from: "Kelly", at: "Lun. 9:12", notify: false, text: "Le café du 4e est encore mort. On descend au 2. Ça s’appelle de la transversalité." },
  { kind: "msg", id: "a-syn-2", thread: "w-synergies", from: "Steven", at: "Lun. 9:14", notify: false, text: "J’ai filmé la machine. Pour le LinkedIn. « Quand le café lâche, le mindset reste. »" },

  { kind: "msg", id: "a-spam-1", thread: "t-spam", from: "LASAGNES-PROMO", at: "Lun. 11:02", notify: false, text: "−10 % sur les lasagnes de 18 h à 18 h 10. La ponctualité se mérite." },
  { kind: "msg", id: "a-spam-2", thread: "t-spam", from: "LASAGNES-PROMO", at: "Mar. 18:09", notify: false, text: "Vous nous manquez. La lasagne, elle, n’attend pas. Enfin si : 4 minutes au micro-ondes." },

  { kind: "msg", id: "yan-1", thread: "t-yannick", from: "Yannick", at: "Hier 18:40", notify: false, text: "Maxime, votre mère a encore sonné. Elle a laissé un plat. Il déborde sur les biscottes." },
  { kind: "msg", id: "yan-2", thread: "t-yannick", from: "me", at: "Hier 18:55", notify: false, text: "Mettez-le au frais. Je passe. Je dis ça à chaque fois, je sais." },
  { kind: "msg", id: "yan-3", thread: "t-yannick", from: "Yannick", at: "Hier 19:01", notify: false, text: "Il est sur le frigo du magasin. Un client a demandé si c’était une promo." },

  { kind: "msg", id: "jos-1", thread: "t-josette", from: "Mamie Josette", at: "Dim. 11:18", notify: false, text: "Coucou c’est mamie. Le petit de la voisine m’a montré le bouton. Je crois que ça part." },
  { kind: "msg", id: "jos-2", thread: "t-josette", from: "Mamie Josette", at: "Dim. 11:19", notify: false, text: "Tu viens dimanche ? J’ai fait un cake. Il penche, mais le goût est droit." },
  { kind: "msg", id: "jos-3", thread: "t-josette", from: "me", at: "Dim. 14:02", notify: false, text: "J’arrive dimanche. Garde-moi le bout qui n’a pas brûlé." },

  { kind: "msg", id: "nad-1", thread: "w-nadege", from: "Nadège", at: "Lun. 8:55", notify: false, text: "Ton badge ne passe plus au tourniquet. Passe me voir avant de synergiser." },
  { kind: "msg", id: "nad-2", thread: "w-nadege", from: "me", at: "Lun. 8:57", notify: false, text: "Je synergise déjà dans l’ascenseur, Nadège." },
  { kind: "msg", id: "nad-3", thread: "w-nadege", from: "Nadège", at: "Lun. 9:01", notify: false, text: "L’ascenseur non plus ne te reconnaît pas. Le bâtiment a un avis." },

  { kind: "msg", id: "voi-1", thread: "w-voisins", from: "Mme Khelifi", at: "Mar. 7:40", notify: false, text: "Le local vélos était ouvert. Encore. Je note, je date, je soupire." },
  { kind: "msg", id: "voi-2", thread: "w-voisins", from: "Yannick", at: "Mar. 7:52", notify: false, text: "Pas moi. J’étais à la caisse. J’ai des témoins. Ils achetaient du pain." },
  { kind: "msg", id: "voi-3", thread: "w-voisins", from: "M. Vercruysse", at: "Mar. 8:10", notify: false, text: "Le chat du 3e a encore laissé un avis sur mon paillasson." },
  { kind: "msg", id: "voi-4", thread: "w-voisins", from: "me", at: "Mar. 8:16", notify: false, text: "Biscotte ne vote pas. Elle sanctionne. Je passe un coup d’éponge." },

  { kind: "msg", id: "mam-live", thread: "t-maman", from: "Maman", at: "", notify: false, text: "Mon loulou il paraît qu’il pleut. Tu as un manteau ? Un vrai, pas une chemise qui brille. 🙏" },
  { kind: "msg", id: "yan-live", thread: "t-yannick", from: "Yannick", at: "", notify: false, text: "Le plat de votre mère a trouvé preneur. Le client a cru que c’était un échantillon. Il a raison sur le volume." },
  { kind: "msg", id: "jos-live", thread: "t-josette", from: "Mamie Josette", at: "", notify: false, text: "J’ai rallumé la radio. Ils parlent de la pluie. Toi, tu manges quelque chose de chaud ?" },

  // ——— Messages vocaux WhatsUp (fichier audio:<id> produit par B3 ; sinon forme d’onde décorative + transcription)
  {
    kind: "msg", id: "a-cam-v1", thread: "w-camille", from: "Camille", at: "Lun. 23:41", notify: false,
    voice: { duration: "4:12", transcript: "Alors écoute, je te fais un vocal rapide parce que je suis en pause. Donc là, on a un monsieur qui arrive avec une télécommande… je te passe les détails, mais elle marchait encore. Elle a changé de chaîne pendant la radio, je te jure. Et l’interne me regarde, il me dit « Camille, on fait quoi ? », et moi je dis… attends, Biscotte, descends de là… donc je dis… [Transcription interrompue : message trop long]" },
  },
  { kind: "msg", id: "a-cam-v1b", thread: "w-camille", from: "me", at: "Lun. 23:52", notify: false, text: "J’ai écouté les 4 minutes. Je veux savoir ce que tu as dit à l’interne." },
  { kind: "msg", id: "a-cam-v1c", thread: "w-camille", from: "Camille", at: "Lun. 23:53", notify: false, text: "Je te raconte dans un vocal 😘" },
  { kind: "msg", id: "a-cam-v1d", thread: "w-camille", from: "me", at: "Lun. 23:53", notify: false, text: "Non." },
  {
    kind: "msg", id: "a-cam-v2", thread: "w-camille", from: "Camille", at: "Hier 7:58", notify: false,
    voice: { duration: "3:47", transcript: "Coucou c’est moi, je sors de garde, je suis morte, donc je fais court. Ce soir je suis de nuit encore, donc tu manges sans moi, il reste des pâtes. Pas celles du haut, celles du haut c’est pour Biscotte… non, Biscotte ne mange pas de pâtes, je veux dire le paquet à côté des croquettes. Et pense à l’anniversaire de ta mamie dimanche. Et aussi… [Transcription interrompue : message trop long]" },
  },
  {
    kind: "msg", id: "a-jo-v1", thread: "w-jojo", from: "Jojo", at: "Hier 19:15", notify: false,
    voice: { duration: "0:09", transcript: "Frérot. Chemise à paillettes, pantalon pattes d’éléphant, et j’ai trouvé une perruque dans le grenier de ma mère. Je suis prêt. Le monde, lui, ne l’est pas." },
  },
  {
    kind: "msg", id: "a-disco-v1", thread: "w-disco", from: "Kelly", at: "Hier 23:30", notify: false,
    voice: { duration: "0:07", transcript: "(musique très forte) ON EST LÀÀÀ ! Steven arrête de filmer ! (rires) Je dis rien mais je dis tout 😂" },
  },

  // ——— Messagerie vocale du Téléphone (fil « voicemail », hors Messages)
  {
    kind: "msg", id: "vm-maman-1", thread: "voicemail", from: "Maman 🙏", at: "6:44", notify: false,
    voice: { duration: "0:38", transcript: "Mon loulou, c’est maman. Il est 6 h 44, je sais que tu ne dors pas, une mère sait. Ta Camille dit que tu n’es pas rentré. Rappelle-moi. Ou envoie un pouce. Le pouce bleu, pas l’autre. J’ai allumé un cierge. Bisous. … Comment on raccroche ce truc ? Gérard ? Ah non, c’est pas Gérard, c’est le répondeur…" },
  },
  {
    kind: "msg", id: "vm-maman-2", thread: "voicemail", from: "Maman 🙏", at: "6:57", notify: false,
    voice: { duration: "0:11", transcript: "C’est encore maman. C’est mon quatorzième appel, je compte. Bon. Quinze avec celui-là." },
  },
  {
    kind: "msg", id: "vm-jojo", thread: "voicemail", from: "Jojo le Boss", at: "6:12", notify: false,
    voice: { duration: "0:24", transcript: "Frérot ! T’es sur messagerie, t’es nul. Écoute, j’ai rencontré quelqu’un. Elle a des mains énormes, c’est rassurant. Rappelle-moi. Ou pas, je suis occupé. Rappelle quand même." },
  },
  {
    kind: "msg", id: "vm-synergex", thread: "voicemail", from: "Synergex – Standard", at: "Hier 18:52", notify: false,
    voice: { duration: "0:31", transcript: "Bonjour. Ceci est un message automatique de Synergex. Merci de restituer votre badge, votre plante verte et votre enthousiasme avant vendredi. Pour être mieux, tapez 1. Pour être bien, ce n’est plus possible." },
  },
  {
    kind: "msg", id: "vm-camille", thread: "voicemail", from: "❤️ Camille", at: "Hier 21:15", notify: false,
    voice: { duration: "4:02", transcript: "Coucou, c’est moi, petite pause. Bois de l’eau. De l’EAU, Max. Et sois gentil avec mon frère, il ne sort jamais, il va être perdu sans ses trains. Bon, je t’explique ma garde : on a eu un monsieur qui… [Messagerie pleine : enregistrement interrompu]" },
  },
  {
    kind: "msg", id: "vm-dentiste", thread: "voicemail", from: "Dr El Yazidi", at: "Mar. 10:05", notify: false,
    voice: { duration: "0:19", transcript: "Bonjour, ici le cabinet du docteur El Yazidi. Petit rappel pour votre rendez-vous de jeudi. Merci d’arriver cinq minutes en avance, et avec vos dents." },
  },
  {
    kind: "msg", id: "vm-josette", thread: "voicemail", from: "Mamie Josette", at: "Dim. 16:20", notify: false,
    voice: { duration: "1:02", transcript: "Allô ? Allô, Maxime ? C’est mamie. … Je crois que c’est le répondeur. Bonjour, le répondeur. Dites à Maxime que mamie a appelé. Il pleut ici. J’ai fait un cake. Il penche. Voilà. Je raccroche. Où est le bouton… Josette, appuie sur le rouge… Ah, voilà." },
  },
  {
    kind: "msg", id: "vm-maman-3", thread: "voicemail", from: "Maman 🙏", at: "", notify: false,
    voice: { duration: "0:27", transcript: "Mon loulou, j’ai oublié de te dire : le gratin, je le mets au congélateur. Il sera là quand tu sortiras. Il t’attendra. Comme moi. Et la voisine dit que tu es innocent, elle l’a lu sur Facebouc. Bisous 🙏" },
  },
  {
    kind: "msg", id: "vm-jojo-2", thread: "voicemail", from: "Jojo le Boss", at: "", notify: false,
    voice: { duration: "0:16", transcript: "Frérot, c’est encore moi. Bruno te passe le bonjour. Enfin Bruna. Bref : si t’as un truc à pirater, appelle. Mais pas pendant le brunch." },
  },

  // ——— Gmaille : promotions, réseaux sociaux, vieux échanges (catégorie déduite de l’adresse)
  {
    kind: "mail", id: "mail-disco-costumes", from: "Disco & Paillettes", fromAddr: "offres@disco-paillettes.fr", at: "Hier 11:02", notify: false,
    subject: "Votre chemise à paillettes : retour prévu demain ✨",
    body: [
      "Bonjour Maxime,",
      "Merci d’avoir loué notre modèle « Nuit Fiévreuse » (taille L). Retour attendu demain avant midi.",
      "Rappel : chaque paillette manquante est facturée 0,12 €. Notre modèle en compte 4 812. Nous comptons.",
    ],
    signature: "L’équipe Disco & Paillettes · Pour se désabonner, arrêtez de danser.",
  },
  {
    kind: "mail", id: "mail-capsules", from: "Mousse & Moi", fromAddr: "no-reply@mousse-et-moi.fr", at: "Jeu. 7:30", notify: false,
    subject: "Félicitations : vous êtes notre client n° 1 de la région ☕",
    body: [
      "Avec 47 capsules par jour, vous êtes officiellement notre meilleur client du Nord.",
      "Pour vous remercier, voici un bon de réduction de 2 % sur votre prochaine palette.",
      "Notre service médical vous salue chaleureusement.",
    ],
  },
  {
    kind: "mail", id: "mail-facebouc", from: "Facebouc", fromAddr: "notification@facebouc.fr", at: "6:31", notify: false,
    subject: "Brigitte Duroc vous a identifié dans une publication",
    body: [
      "Brigitte Duroc vous a identifié : « Partagez si vous aussi vous aimez votre fils 🙏❤️ 1 partage = 1 prière ».",
      "Vous avez 14 nouvelles notifications. 13 viennent de Brigitte Duroc.",
    ],
  },
  {
    kind: "mail", id: "mail-linkedout", from: "LinkedOut", fromAddr: "messages@linkedout.pro", at: "Hier 23:47", notify: false,
    subject: "Steven a mentionné votre nom dans une publication",
    body: [
      "Steven (Stagiaire · Growth Mindset 🚀) a mentionné votre nom : « Quand la synergie déraille : 5 leçons de leadership tirées de l’afterwork d’hier ».",
      "Sa publication a été vue 3 000 fois. Votre profil, 41 fois. Dont 38 fois par la DRH.",
      "Statut suggéré : « Ouvert à de nouvelles opportunités ».",
    ],
  },
  {
    kind: "mail", id: "mail-instagrim", from: "Instagrim", fromAddr: "no-reply@instagrim.app", at: "0:31", notify: false,
    subject: "kelly.compta a publié 4 stories en 2 heures",
    body: ["kelly.compta a publié de nouvelles stories. Ne les manquez pas : elles disparaissent dans 24 heures. Contrairement aux preuves."],
  },
  {
    kind: "mail", id: "mail-camille-planning", from: "Camille Delattre", fromAddr: "camille.delattre@chu-valmont.fr", at: "Mar. 13:12", notify: false,
    subject: "Fwd: Planning des nuits",
    body: [
      "Je te le transfère pour que tu arrêtes de me demander si je suis là ce week-end.",
      "Nuits : mardi, vendredi, samedi. Oui, vendredi. Oui, celui de ton afterwork. Oui, encore.",
      "Biscotte mange à 19 h. Pas à 19 h 05. Elle a une montre, je te jure.",
    ],
    signature: "Camille · Infirmière, service des urgences · Envoyé depuis mon téléphone, entre deux patients",
  },
  {
    kind: "mail", id: "mail-josette", from: "Josette Duroc", fromAddr: "josette.duroc1938@valmont-net.fr", at: "Dim. 10:02", notify: false,
    subject: "(sans objet)",
    body: [
      "MAXIME C’EST MAMIE JE T’ÉCRIS AVEC LA TABLETTE QUE TA MÈRE M’A OFFERTE.",
      "COMMENT ON ENLÈVE LES MAJUSCULES. JE CROIS QUE LA TABLETTE EST FÂCHÉE.",
      "TU VIENS DIMANCHE ? BISOUS. MAMIE.",
    ],
  },
  {
    kind: "mail", id: "mail-mutuelle-flandres", from: "Jojo (boulot)", fromAddr: "j.vasseur@mutuelle-des-flandres.fr", at: "Mer. 15:44", notify: false,
    subject: "RE: RE: RE: Ton imprimante",
    body: [
      "Frérot, je t’écris depuis le boulot parce que mon tél n’a plus de batterie.",
      "Pour ton imprimante : as-tu essayé de l’éteindre et de la rallumer ? Et de la brancher ? Je demande, c’est la procédure.",
      "Ce soir c’est l’afterwork. Je sors la chemise. Prépare-toi.",
    ],
    signature: "Jordan Vasseur · Technicien support niveau 1 (niveau 12 dans la vraie vie)",
  },
];

export const BASE: string[] = [
  "a-mam-1", "a-mam-2", "a-mam-3",
  "a-cam-1", "a-cam-2", "a-cam-3",
  "a-jo-1", "a-jo-2",
  "a-disco-1", "a-disco-2", "a-disco-3",
  "a-syn-1", "a-syn-2",
  "a-spam-1", "a-spam-2",
  "yan-1", "yan-2", "yan-3",
  "jos-1", "jos-2", "jos-3",
  "nad-1", "nad-2", "nad-3",
  "voi-1", "voi-2", "voi-3", "voi-4",
  "a-cam-v1", "a-cam-v1b", "a-cam-v1c", "a-cam-v1d", "a-cam-v2", "a-jo-v1", "a-disco-v1",
  "vm-maman-1", "vm-maman-2", "vm-jojo", "vm-synergex", "vm-camille", "vm-dentiste", "vm-josette",
  "mail-disco-costumes", "mail-capsules", "mail-facebouc", "mail-linkedout", "mail-instagrim", "mail-camille-planning", "mail-josette", "mail-mutuelle-flandres",
];

const VOICEMAIL_NOTIF = (body: string) => ({ notify: { app: "telephone" as const, title: "Nouveau message vocal", body, link: "#/telephone/messagerie" } });

export const STEPS: Record<string, Step[]> = {
  "env:1": [
    { delay: 18, effects: [{ deliver: ["mam-live"], silent: true }] },
    { delay: 90, effects: [{ deliver: ["yan-live"], silent: true }] },
  ],
  "env:2": [
    { delay: 80, effects: [{ deliver: ["jos-live"], silent: true }] },
  ],
  "env:3": [
    { delay: 50, effects: [{ deliver: ["vm-maman-3"], silent: true }, VOICEMAIL_NOTIF("Maman 🙏 · 0:27")] },
  ],
  "env:4": [
    { delay: 100, effects: [{ deliver: ["vm-jojo-2"], silent: true }, VOICEMAIL_NOTIF("Jojo le Boss · 0:16")] },
  ],
};
