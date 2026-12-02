import "server-only";
import type { ItemDef } from "../content";
import type { Step } from "../events";
import type { WaStatus } from "@/shared/types";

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
    voice: { duration: "0:20", transcript: "Alors écoute, je te fais un vocal rapide parce que je suis en pause. Donc là, on a un monsieur qui arrive avec une télécommande… je te passe les détails, mais elle marchait encore. Elle a changé de chaîne pendant la radio, je te jure." },
  },
  { kind: "msg", id: "a-cam-v1b", thread: "w-camille", from: "me", at: "Lun. 23:52", notify: false, text: "Et la télécommande, elle est où maintenant ?" },
  { kind: "msg", id: "a-cam-v1c", thread: "w-camille", from: "Camille", at: "Lun. 23:53", notify: false, text: "Je te raconte dans un vocal 😘" },
  { kind: "msg", id: "a-cam-v1d", thread: "w-camille", from: "me", at: "Lun. 23:53", notify: false, text: "Non." },
  {
    // Durée de la bible (§8.1 : 3 min 47). Le fichier audio:a-cam-v2 doit suivre (agent Médias).
    kind: "msg", id: "a-cam-v2", thread: "w-camille", from: "Camille", at: "Hier 7:58", notify: false,
    voice: { duration: "3:47", transcript: "Coucou c’est moi, je sors de garde, je suis morte, donc je fais court. Ce soir je suis de nuit encore, donc tu manges sans moi, il reste des pâtes. Pas celles du haut, celles du haut c’est pour Biscotte…" },
  },
  {
    kind: "msg", id: "a-jo-v1", thread: "w-jojo", from: "Jojo", at: "Hier 19:15", notify: false,
    voice: { duration: "0:09", transcript: "Frérot. Chemise à paillettes, pantalon pattes d’éléphant, et j’ai trouvé une perruque dans le grenier de ma mère. Je suis prêt. Le monde, lui, ne l’est pas." },
  },
  {
    kind: "msg", id: "a-disco-v1", thread: "w-disco", from: "Kelly", at: "Hier 23:30", notify: false,
    voice: { duration: "0:04", transcript: "(musique très forte) ON EST LÀÀÀ ! Steven, arrête de filmer ! (rires)" },
  },

  // ——— Messagerie vocale du Téléphone (fil « voicemail », hors Messages)
  {
    kind: "msg", id: "vm-maman-1", thread: "voicemail", from: "Maman 🙏", at: "6:44", notify: false,
    // Fichier identique à media/out/audio/vm-maman.m4a (transcription : media/src/audio/durations.json).
    voice: { duration: "0:16", transcript: "Oui, bonjour, c’est la maman de Max. Brigitte. Duroc. Mon loulou, si tu entends ce message, c’est que tu ne réponds pas. Rappelle ta mère. Je fais un gratin. Je le fais quand même, au cas où. Comment on raccroche, ce truc ?" },
  },
  {
    // L’ancien fichier vm-maman-2.m4a disait « quinze » : ce message n’a plus de fichier (14 appels, bible §10.3).
    kind: "msg", id: "vm-maman-657", thread: "voicemail", from: "Maman 🙏", at: "6:57", notify: false,
    voice: { duration: "0:06", transcript: "C’est encore maman. Quatorze appels, je compte. Rappelle ta mère.", offline: true },
  },
  {
    kind: "msg", id: "vm-jojo", thread: "voicemail", from: "Jojo le Boss", at: "6:12", notify: false,
    voice: { duration: "0:11", transcript: "Frérot ! T’es sur messagerie, t’es nul. Écoute, j’ai rencontré quelqu’un. Elle a des mains énormes, c’est rassurant. Rappelle-moi. Ou pas, je suis occupé. Rappelle quand même." },
  },
  {
    kind: "msg", id: "vm-synergex", thread: "voicemail", from: "Synergex – Standard", at: "Hier 18:52", notify: false,
    // Transcription du fichier réel (media/src/audio/durations.json).
    voice: { duration: "0:17", transcript: "Bonjour Monsieur Duroc, Sandrine, service des Ressources humaines de Synergex. Je vous rappelle que votre badge sera désactivé lundi à neuf heures. Merci de restituer votre mug « Champion de la synergie », ainsi que la plante verte de l’accueil, que vous avez, je cite, adoptée. Bonne journée, et restez mieux." },
  },
  {
    kind: "msg", id: "vm-camille", thread: "voicemail", from: "❤️ Camille", at: "Hier 21:15", notify: false,
    voice: { duration: "0:09", transcript: "Coucou, c’est moi, petite pause. Bois de l’eau. De l’EAU, Max. Et sois gentil avec mon frère… [Messagerie pleine]" },
  },
  {
    kind: "msg", id: "vm-dentiste", thread: "voicemail", from: "Dr El Yazidi", at: "Mar. 10:05", notify: false,
    voice: { duration: "0:11", transcript: "Bonjour, ici le cabinet du docteur El Yazidi. Petit rappel pour votre rendez-vous de jeudi. Merci d’arriver cinq minutes en avance, et avec vos dents." },
  },
  {
    kind: "msg", id: "vm-josette", thread: "voicemail", from: "Mamie Josette", at: "Dim. 16:20", notify: false,
    voice: { duration: "0:22", transcript: "Allô ? Allô, Maxime ? C’est mamie. … Je crois que c’est le répondeur. Bonjour, le répondeur. Dites à Maxime que mamie a appelé. Il pleut ici. J’ai fait un cake. Il penche. Voilà. Je raccroche. Où est le bouton… Josette, appuie sur le rouge… Ah, voilà." },
  },
  {
    kind: "msg", id: "vm-maman-3", thread: "voicemail", from: "Maman 🙏", at: "", notify: false,
    voice: { duration: "0:14", transcript: "Mon loulou, j’ai oublié de te dire : le gratin, je le mets au congélateur. Il sera là quand tu sortiras. Il t’attendra. Comme moi. Et la voisine dit que tu es innocent, elle l’a lu sur Facebouc. Bisous 🙏" },
  },
  {
    kind: "msg", id: "vm-jojo-2", thread: "voicemail", from: "Jojo le Boss", at: "", notify: false,
    voice: { duration: "0:09", transcript: "Frérot, c’est encore moi. Bruno te passe le bonjour. Enfin Bruna. Bref : si t’as un truc à pirater, appelle. Mais pas pendant le brunch." },
  },

  // ——— Gmaille : promotions, réseaux sociaux, vieux échanges (catégorie déduite de l’adresse)
  {
    // Bible §8.1 : les lunettes disco (la chemise à paillettes est celle de Jojo).
    kind: "mail", id: "mail-disco-costumes", from: "Disco & Paillettes", fromAddr: "commandes@disco-paillettes.fr", at: "Hier 11:02", notify: false, read: true, layout: "receipt",
    subject: "Retrait confirmé : vos lunettes « Boule à facettes » ✨",
    body: [
      "Bonjour Maxime, votre location est confirmée : lunettes « Boule à facettes », taille unique, 9,90 €.",
      "Retour attendu lundi avant midi. Chaque facette manquante est facturée 0,12 €. Nous comptons.",
    ],
    brand: { name: "Disco & Paillettes", color: "#2a0a3d", fg: "#ffd60a", mark: "✨ DISCO & PAILLETTES" },
    blocks: [
      { k: "hero", title: "C’est prêt pour ce soir ✨", sub: "Location n° DP-26-1147 · retirée en boutique", bg: "linear-gradient(135deg,#2a0a3d,#7b2ff7)", fg: "#fff" },
      { k: "items", items: [{ emoji: "🕶️", name: "Lunettes « Boule à facettes »", detail: "Taille unique · location 3 jours", price: "9,90 €" }], total: ["Total payé", "9,90 €"] },
      { k: "kv", rows: [["Retrait", "Vendredi 27 novembre, 11 h 02"], ["Retour", "Lundi 30 novembre avant midi"], ["Caution", "Aucune (on vous fait confiance)"]] },
      { k: "small", text: "Chaque facette manquante est facturée 0,12 €. Notre modèle en compte 412. Nous comptons." },
      { k: "small", text: "Disco & Paillettes · 6 rue de la Fête, Valmont-sur-Deûle · Se désabonner" },
    ],
  },
  {
    kind: "mail", id: "mail-capsules", from: "Mousse & Moi", fromAddr: "no-reply@mousse-et-moi.fr", at: "Jeu. 7:30", notify: false, read: true, layout: "newsletter",
    brand: { name: "Mousse & Moi", color: "#3b2416", fg: "#f3d9b1", mark: "MOUSSE & MOI" },
    blocks: [
      { k: "hero", title: "Vous êtes notre client n° 1 de la région ☕", sub: "47 capsules par jour. Personne ne vous arrive à la cheville.", bg: "linear-gradient(160deg,#3b2416,#8a5a2b)", fg: "#fff" },
      { k: "p", text: "Pour vous remercier, voici un bon de réduction de 2 % sur votre prochaine palette." },
      { k: "code", text: "FIDELE-CAFE" },
      { k: "btn", label: "Commander une palette", color: "#8a5a2b" },
      { k: "small", text: "Notre service médical vous salue chaleureusement. · Se désabonner" },
    ],
    subject: "Félicitations : vous êtes notre client n° 1 de la région ☕",
    body: [
      "Avec 47 capsules par jour, vous êtes officiellement notre meilleur client du Nord.",
      "Pour vous remercier, voici un bon de réduction de 2 % sur votre prochaine palette.",
      "Notre service médical vous salue chaleureusement.",
    ],
  },
  {
    kind: "mail", id: "mail-facebouc", from: "Facebouc", fromAddr: "notification@facebouc.fr", at: "6:31", notify: false, layout: "notif",
    brand: { name: "Facebouc", color: "#1877f2", fg: "#fff", mark: "facebouc" },
    blocks: [
      { k: "card", initials: "BD", color: "#cc79a7", title: "Brigitte Duroc vous a identifié dans une publication", text: "« Partagez si vous aussi vous aimez votre fils 🙏❤️ 1 partage = 1 prière »" },
      { k: "btn", label: "Voir la publication", color: "#1877f2" },
      { k: "small", text: "Vous avez 14 nouvelles notifications. 13 viennent de Brigitte Duroc." },
      { k: "small", text: "Ce message a été envoyé à max.duroc@gmaille.fr. Facebouc, Valmont-sur-Deûle. Se désabonner" },
    ],
    subject: "Brigitte Duroc vous a identifié dans une publication",
    body: [
      "Brigitte Duroc vous a identifié : « Partagez si vous aussi vous aimez votre fils 🙏❤️ 1 partage = 1 prière ».",
      "Vous avez 14 nouvelles notifications. 13 viennent de Brigitte Duroc.",
    ],
  },
  {
    kind: "mail", id: "mail-linkedout", from: "LinkedOut", fromAddr: "messages@linkedout.pro", at: "Hier 23:47", notify: false, layout: "notif",
    subject: "Steven a mentionné votre nom dans une publication",
    brand: { name: "LinkedOut", color: "#0a66c2", fg: "#fff", mark: "Linked Out" },
    blocks: [
      { k: "card", initials: "S", color: "#30d158", title: "Steven (Stagiaire · Growth Mindset 🚀) a mentionné votre nom", text: "« Quand la synergie déraille : 5 leçons de leadership tirées de l’afterwork de ce soir. »" },
      { k: "kv", rows: [["Vues de sa publication", "3 000"], ["Vues de votre profil", "41 (dont 38 par la DRH)"]] },
      { k: "btn", label: "Voir la publication", color: "#0a66c2" },
      { k: "small", text: "Statut suggéré : « Ouvert à de nouvelles opportunités ». · Se désabonner des mentions" },
    ],
    body: [
      "Steven (Stagiaire · Growth Mindset 🚀) a mentionné votre nom : « Quand la synergie déraille : 5 leçons de leadership tirées de l’afterwork de ce soir ».",
      "Sa publication a été vue 3 000 fois. Votre profil, 41 fois. Dont 38 fois par la DRH.",
      "Statut suggéré : « Ouvert à de nouvelles opportunités ».",
    ],
  },
  {
    kind: "mail", id: "mail-instagrim", from: "Instagrim", fromAddr: "no-reply@instagrim.app", at: "0:31", notify: false, layout: "notif",
    brand: { name: "Instagrim", color: "#c13584", fg: "#fff", mark: "Instagrim" },
    blocks: [
      { k: "card", initials: "K", color: "#ff9f0a", title: "kelly.compta a publié 4 stories en 2 heures", text: "Ne les manquez pas : elles disparaissent dans 24 heures." },
      { k: "btn", label: "Voir les stories", color: "#c13584" },
      { k: "small", text: "Instagrim · Vous recevez ce message car vous suivez kelly.compta. Se désabonner" },
    ],
    subject: "kelly.compta a publié 4 stories en 2 heures",
    body: ["kelly.compta a publié de nouvelles stories. Ne les manquez pas : elles disparaissent dans 24 heures. Contrairement aux preuves."],
  },
  {
    kind: "mail", id: "mail-camille-planning", from: "Camille Delattre", fromAddr: "camille.delattre@chu-valmont.fr", at: "Mar. 13:12", notify: false, read: true,
    files: [{ name: "Planning_nuits_novembre.pdf", size: "88 Ko" }],
    subject: "Fwd: Planning des nuits",
    body: [
      "Je te le transfère pour que tu arrêtes de me demander si je suis là ce week-end.",
      "Nuits : lundi, jeudi, vendredi, samedi. Oui, vendredi. Oui, celui de ton afterwork. Oui, encore.",
      "Biscotte mange à 19 h. Pas à 19 h 05. Elle a une montre, je te jure.",
    ],
    signature: "Camille · Infirmière, service des urgences · Envoyé depuis mon téléphone, entre deux patients",
  },
  {
    kind: "mail", id: "mail-josette", from: "Josette Duroc", fromAddr: "josette.duroc1934@valmont-net.fr", at: "Dim. 10:02", notify: false, read: true,
    subject: "(sans objet)",
    body: [
      "MAXIME C’EST MAMIE JE T’ÉCRIS AVEC LA TABLETTE QUE TA MÈRE M’A OFFERTE.",
      "COMMENT ON ENLÈVE LES MAJUSCULES. JE CROIS QUE LA TABLETTE EST FÂCHÉE.",
      "TU VIENS DIMANCHE ? BISOUS. MAMIE.",
    ],
  },
  {
    // Bible §10.2 : l’idée de s’incruster naît vendredi à 19:12 ; ici, Jojo ne parle pas de la soirée.
    kind: "mail", id: "mail-mutuelle-flandres", from: "Jojo (boulot)", fromAddr: "j.vasseur@mutuelle-des-flandres.fr", at: "Mer. 15:44", notify: false, read: true,
    subject: "RE: RE: RE: Ton imprimante",
    thread: [
      { from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", at: "Lun. 20:31", body: ["Jojo, mon imprimante fait un bruit de fax."] },
      { from: "Jojo (boulot)", fromAddr: "j.vasseur@mutuelle-des-flandres.fr", at: "Mar. 9:12", body: ["T’as un fax ?"] },
      { from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", at: "Mar. 12:40", body: ["Non. C’est bien le problème."] },
    ],
    body: [
      "Frérot, je t’écris depuis le boulot parce que mon tél n’a plus de batterie.",
      "Pour ton imprimante : as-tu essayé de l’éteindre et de la rallumer ? Et de la brancher ? Je demande, c’est la procédure.",
      "Si ça marche pas, je passe ce week-end avec mon tournevis. Le petit. Le grand, c’est pour les cas désespérés.",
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
  "vm-maman-1", "vm-maman-657", "vm-jojo", "vm-synergex", "vm-camille", "vm-dentiste", "vm-josette",
  "mail-disco-costumes", "mail-capsules", "mail-facebouc", "mail-linkedout", "mail-instagrim", "mail-camille-planning", "mail-josette", "mail-mutuelle-flandres",
];

// WhatsUp › Actus : statuts du jour (servis par projection.ts, plus codés côté client).
// Bible §8.2 : statut de Kelly à 23:58. Sa photo n’est pas la vidéo Boney M., filmée avec le
// téléphone de Max (bible §8.2, 23:40) : son statut est un texte. Aucun indice.
export const WA_STATUS: WaStatus[] = [
  { who: "Kelly Compta 😂", color: "#ff9f0a", bg: "#c2185b", text: "Afterwork de l’année 😂😂 Je dis rien mais tout est dans mes stories", at: "Hier 23:58" },
  { who: "Steven (stagiaire)", color: "#30d158", bg: "#1565c0", text: "Networking & lasagnes 🤌 #mindset", at: "Hier 22:10", media: "buffet" },
  { who: "Maman 🙏", color: "#cc79a7", bg: "#6a1b9a", text: "Bon samedi 🌹🙏 Il pleut à Valmont mais pas dans nos cœurs", at: "6:30" },
  { who: "Jojo le Boss", color: "#ffb340", bg: "#00796b", text: "AMOUREUX 😍 (ne pas me déranger sauf urgence ou lasagnes)", at: "6:41" },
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
    { delay: 50, effects: [{ deliver: ["vm-maman-3"], silent: true }, VOICEMAIL_NOTIF("Maman 🙏 · 0:14")] },
  ],
  "env:4": [
    { delay: 100, effects: [{ deliver: ["vm-jojo-2"], silent: true }, VOICEMAIL_NOTIF("Jojo le Boss · 0:09")] },
  ],
};
