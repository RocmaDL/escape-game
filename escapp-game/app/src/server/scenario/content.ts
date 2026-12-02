import "server-only";
import type { AppId, Item } from "@/shared/types";

// Contenu du téléphone de Max, tiré du document de conception (escapp-editor/story/story.json).
// Chaque élément n’est envoyé à un appareil qu’une fois « livré » par le moteur d’événements.
// Les ajouts qui ne viennent pas du document sont marqués « [Proposition] » en commentaire.

// `link` (lien de bannière) n’est ajouté qu’aux genres qui n’ont pas déjà un champ `link`
// (MsgItem.link est l’aperçu de lien d’un message, phase 2) : l’intersection serait impossible.
type Def<T> = T extends unknown
  ? Omit<T, "t"> & {
      /** Bannière dans la fiction à la livraison. false = livraison silencieuse. */
      notify?: { app: AppId; title: string; body: string } | false;
    } & ("link" extends keyof T ? unknown : { /** Lien ouvert en touchant la bannière. */ link?: string })
  : never;
export type ItemDef = Def<Item>;

const AV = "Maître Lacombe-Fontaine";

export const ITEMS: ItemDef[] = [
  // ————————————————————————————————— MESSAGES (SMS)
  {
    kind: "msg", id: "av-0", thread: "t-avocat", from: AV, at: "7:02",
    text: "Êtes-vous bien Monsieur Maxime Duroc, né à Roubaix le 14 mars 1994 ? Je me présente : Maître Hubert Lacombe-Fontaine, votre avocat commis d’office. Votre situation me semble profondément injuste, et j’ai appris par des voies que je ne saurais dévoiler que vous aviez conservé votre téléphone. Veuillez agréer…",
  },
  {
    kind: "msg", id: "av-1", thread: "t-avocat", from: AV, at: "",
    text: "Monsieur Duroc, la situation est grave. Vous êtes accusé du meurtre de Monsieur Philippe-Henri Vanderbeck. Le commandant Morel, qui mène l’enquête, joue au golf avec la victime chaque dimanche : n’attendez rien de la police. Je vous transmets ce que j’ai pu obtenir. Fouillez aussi votre propre téléphone : la vérité s’y trouve peut-être. Veuillez agréer…",
  },
  {
    kind: "request", id: "req-env2", thread: "t-avocat", puzzle: "env2", at: "",
    prompt: "Pour réclamer le rapport du légiste, j’ai besoin de l’heure exacte de votre arrivée chez Monsieur Vanderbeck. Si vous êtes arrivé après le décès, nous tenons quelque chose. Répondez-moi en quatre chiffres (HHMM).",
    input: { kind: "digits", length: 4 },
  },
  { kind: "msg", id: "av-env2-a", thread: "t-avocat", from: AV, at: "", text: "Victoire partielle, Monsieur Duroc : j’ai le rapport. Lisez-le assis. Je vous l’envoie par courriel, avec les photos de la police." },
  {
    kind: "msg", id: "av-env2-b", thread: "t-avocat", from: AV, at: "",
    text: "C’est une bonne piste, mais ce n’est pas assez fort pour vous disculper : votre GPS a lâché en route, la police dira que vous avez pu arriver plus tôt, au volant de cette voiture. On ne peut pas savoir si c’est si fiable que ça.",
  },
  {
    kind: "request", id: "req-env3", thread: "t-avocat", puzzle: "env3", at: "",
    prompt: "Si je donne la plaque complète à la police, ils seront obligés de relever les empreintes sur la voiture. Même le commandant Morel ne pourra pas refuser. Avez-vous vu ce SUV quelque part ?",
    input: { kind: "text", placeholder: "Plaque, ex. AB-123-CD" },
  },
  { kind: "msg", id: "av-env3-a", thread: "t-avocat", from: AV, at: "", text: "Les empreintes sont revenues. Elles ne sont pas les vôtres. Elles sont bien plus surprenantes. Je vous transmets le relevé, et un lien qu’un de vos collègues a eu l’amabilité de publier." },
  // [Proposition] relance douce vers la vidéo, sans donner la solution.
  // Blocage n° 2 (audit 07) : l’étape suivante est un appel ; l’avocat le dit, à sa façon.
  { kind: "msg", id: "av-env3-b", thread: "t-avocat", from: AV, at: "", text: "Il nous manque une image de cette nuit-là. Les témoins se trompent, les caméras beaucoup moins. Votre ami informaticien a-t-il des talents avouables ? Téléphonez-lui : pour ma part, je ne communique que par écrit, et je n’attends rien de vous avant d’avoir vu ces images." },
  {
    kind: "request", id: "req-env4", thread: "t-avocat", puzzle: "env4", at: "",
    prompt: "Votre ami m’a fait suivre sa « vidéo ». Je n’ai pas tout compris, mais je sais une chose : un pseudo ne vaut rien devant un juge. Donnez-moi le nom complet du propriétaire de ce SUV, je demande la carte grise.",
    input: { kind: "text", placeholder: "Prénom et nom" },
  },
  {
    kind: "msg", id: "av-env4-a", thread: "t-avocat", from: AV, at: "", text: "La carte grise est arrivée. Le SUV appartient à Enzo Vanderbeck, le fils de la victime. L’affaire prend un tour familial.",
    att: [{ type: "doc", doc: "doc-cartegrise" }],
  },
  {
    kind: "request", id: "req-env5", thread: "t-avocat", puzzle: "env5", at: "",
    prompt: "Si Enzo a sauté de la voiture avant l’accident, ce n’est pas lui qui conduisait. Trouvez-moi l’adresse exacte de ce carrefour : il y a un radar de feu rouge, je réclame la photo.",
    input: { kind: "text", placeholder: "Numéro et rue" },
  },
  {
    kind: "msg", id: "av-env5-a", thread: "t-avocat", from: AV, at: "", text: "La photo du radar est là. Elle innocente le fils… et soulève une nouvelle question. J’y joins le dossier de l’hôpital.",
    att: [{ type: "image", media: "radar-flou", item: "ph-radar-flou" }, { type: "doc", doc: "doc-hopital" }],
  },
  // [Proposition] pousse vers Jojo pour le défloutage.
  { kind: "msg", id: "av-env5-b", thread: "t-avocat", from: AV, at: "", text: "Le conducteur est flou. Votre ami prétend pouvoir « déflouter » n’importe quoi, pourvu qu’on lui donne un nom. Je ne veux pas savoir comment. Je ne veux même pas savoir si c’est un verbe. Si vous séchez, demandez-moi un indice." },
  { kind: "msg", id: "av-env5-c", thread: "t-avocat", from: AV, at: "", text: "Mon chat Montesquieu est persuadé de votre innocence. C’est un excellent juge de caractère." },
  {
    kind: "msg", id: "av-env6-a", thread: "t-avocat", from: AV, at: "", text: "J’ai reçu l’expertise du SUV. Lisez la dernière ligne. Puis relisez-la.",
    att: [{ type: "doc", doc: "doc-expertise" }],
  },
  { kind: "msg", id: "av-env6-b", thread: "t-avocat", from: AV, at: "", text: "Nous avons tout. Je vais recueillir votre déposition, ici même : quatre questions, qui conduisait, pourquoi, comment Monsieur Vanderbeck est mort, et pourquoi vous étiez là. Le procureur n’attend aucune réponse juste. Surprenons-le." },
  { kind: "msg", id: "av-refus-appel", thread: "t-avocat", from: AV, at: "", text: "Je ne communique que par écrit, Monsieur Duroc : les murs ont des oreilles, et le commandant Morel aussi. Veuillez agréer…" },
  // Audience : l’avocat commente comme un match de foot [Document : « vraie fin », développée en Proposition].
  { kind: "msg", id: "trial-1", thread: "t-avocat", tag: "trial", from: AV, at: "9:00", text: "9 h 00. Coup d’envoi. Le procureur attaque d’entrée avec la vidéo du micro. Ça pique." },
  { kind: "msg", id: "trial-2", thread: "t-avocat", tag: "trial", from: AV, at: "9:12", text: "9 h 12. Contre-attaque : rapport du légiste. Décès à 1 h 30, vous arrivez à 1 h 35. Le président fronce un sourcil. C’est bon signe, je crois." },
  { kind: "msg", id: "trial-3", thread: "t-avocat", tag: "trial", from: AV, at: "9:25", text: "9 h 25. Photo du radar défloutée. La cravate. Silence dans la salle. Le commandant Morel regarde ses chaussures." },
  { kind: "msg", id: "trial-4", thread: "t-avocat", tag: "trial", from: AV, at: "9:31", text: "9 h 31. L’expertise du SUV : frein à main non serré. Le procureur demande une suspension. REFUSÉE." },
  { kind: "msg", id: "trial-5", thread: "t-avocat", tag: "trial", from: AV, at: "9:40", text: "9 h 40. Coup de théâtre : Monsieur Gaëtan Delattre se présente au tribunal. À pied. Il se rend. Il sera poursuivi pour homicide involontaire." },
  { kind: "msg", id: "trial-6", thread: "t-avocat", tag: "trial", from: AV, at: "9:52", text: "9 h 52. Coup de sifflet final. Vous êtes libre, Monsieur Duroc. Le commandant Morel est muté à la brigade fluviale. Ce fut un honneur. Montesquieu vous salue. Veuillez agréer…" },

  // Maman
  { kind: "msg", id: "mam-0", thread: "t-maman", from: "Maman", at: "Hier 22:14", text: "Mon loulou tu as bien mangé ? 🙏" },
  { kind: "msg", id: "mam-1", thread: "t-maman", from: "Maman", at: "6:51", unread: true, text: "Mon loulou t’es où 😱🙏", voice: { duration: "0:04", transcript: "Mon loulou, t’es où ? Réponds à ta mère." } },
  { kind: "msg", id: "mam-2", thread: "t-maman", from: "Maman", at: "6:52", unread: true, text: "Je t’ai appelé 11 fois" },
  { kind: "msg", id: "mam-3", thread: "t-maman", from: "Maman", at: "6:58", unread: true, text: "Ta copine dit que tu es pas rentré !!! 😱😱 Réponds à ta mère" },
  { kind: "msg", id: "mam-env2-a", thread: "t-maman", from: "Maman", at: "", text: "J’ai allumé un cierge 🙏" },
  { kind: "msg", id: "mam-env2-b", thread: "t-maman", from: "Maman", at: "", text: "J’ai allumé un deuxième cierge au cas où 🙏🙏" },
  {
    kind: "msg", id: "mam-env4-a", thread: "t-maman", from: "Maman", at: "", text: "Mon loulou t’as vu ça c’est pas croyable 😱🙏",
    att: [{ type: "article", article: "art-burger" }],
  },
  { kind: "msg", id: "mam-env4-b", thread: "t-maman", from: "Maman", at: "", text: "Tu manges bien au moins ?" },
  // [Proposition] fin
  { kind: "msg", id: "mam-fin", thread: "t-maman", from: "Maman", at: "", text: "MON LOULOU !!! Je le savais 🙏🙏🙏 Je fais un gratin. Deux gratins." },

  // Spam
  { kind: "msg", id: "spam-env4", thread: "t-spam", from: "LASAGNES-PROMO", at: "", text: "Félicitations ! Vous avez gagné un an de lasagnes La Famiglia 🎉 Répondez STOP pour ne plus jamais manger." },

  // ————————————————————————————————— WHATSUP
  { kind: "msg", id: "cam-0", thread: "w-camille", from: "me", at: "Hier 19:20", text: "Ce soir je vais à l’afterwork, je vais leur montrer qui je suis." },
  { kind: "msg", id: "cam-1", thread: "w-camille", from: "Camille", at: "Hier 19:20", text: "Fais pas de bêtises…" },
  { kind: "msg", id: "cam-2", thread: "w-camille", from: "Camille", at: "Hier 19:20", text: "Emmène Gaëtan, il s’ennuie, Julie est en soirée. Moi je suis de garde jusqu’à 8 h 😴" },
  { kind: "msg", id: "cam-3", thread: "w-camille", from: "me", at: "Hier 19:23", text: "Ok. Il va boire sa tisane dans un coin, ça va être sauvage." },
  { kind: "msg", id: "cam-4", thread: "w-camille", from: "Camille", at: "Hier 19:24", text: "Sois gentil avec lui 😘 Et donne pas à manger à Biscotte, je l’ai déjà fait" },
  { kind: "msg", id: "cam-5", thread: "w-camille", from: "Camille", at: "2:14", unread: true, text: "T’es rentré ? Réponds stp", voice: { duration: "0:05", transcript: "T’es rentré ? Réponds, s’il te plaît. Je suis en pause." } },
  // Le document fait dire à Camille « Gaëtan répond pas non plus » dès 7:04 : ce signalement
  // d’absence désignait Gaëtan quatre enveloppes trop tôt (bible §10.1, messages de Camille
  // anodins jusqu’à l’enveloppe 5). Décision du 2 déc. 2026 : elle ne parle que de Max.
  { kind: "msg", id: "cam-env1", thread: "w-camille", from: "Camille", at: "", text: "T’es où ?? Tu réponds pas. Je finis à 8 h, t’as intérêt à être à la maison 😠" },
  { kind: "msg", id: "cam-env2", thread: "w-camille", from: "Camille", at: "", text: "La police m’a appelée. Ils disent que t’es en garde à vue ?! Pour MEURTRE ???" },
  { kind: "msg", id: "cam-env3", thread: "w-camille", from: "Camille", at: "", text: "Gaëtan est rentré, Julie me dit. Il a mangé un truc pas frais apparemment, il est malade." },
  { kind: "msg", id: "cam-env4", thread: "w-camille", from: "Camille", at: "", text: "Grosse nuit aux urgences, un gosse de riche a sauté d’une voiture, il réclamait sa maman et son SUV 😳. Et toi t’es en prison. Super week-end." },
  { kind: "msg", id: "cam-env5", thread: "w-camille", from: "Camille", at: "", text: "Je comprends rien, Gaëtan s’est enfermé dans la salle de bain avec ses trains miniatures." },
  { kind: "msg", id: "cam-env6", thread: "w-camille", from: "Camille", at: "", text: "Max… Gaëtan vient de m’appeler en pleurs. Il est rentré à 4 h du matin couvert de boue, à pied. Il dit qu’il a fait « la plus grosse connerie de sa vie ». Julie est partie chez sa mère. Qu’est-ce qui se passe ??" },
  { kind: "msg", id: "cam-fin", thread: "w-camille", from: "Camille", at: "", text: "Libéré ?! Je finis ma garde et j’arrive. La prochaine fois, c’est toi qui gardes le chat." },

  { kind: "msg", id: "jo-0", thread: "w-jojo", from: "me", at: "Hier 19:12", text: "Ce soir on s’incruste à l’afterwork." },
  { kind: "msg", id: "jo-1", thread: "w-jojo", from: "Jojo", at: "Hier 19:12", text: "FRÉROT. Je sors la chemise à paillettes 🕺🕺" },
  { kind: "msg", id: "jo-2", thread: "w-jojo", from: "me", at: "Hier 19:31", text: "Camille veut que j’emmène Gaëtan" },
  { kind: "msg", id: "jo-3", thread: "w-jojo", from: "Jojo", at: "Hier 19:31", text: "Gaëtan la Tisane ?? 😂 Ok il gardera nos vestes" },
  {
    kind: "msg", id: "jo-4", thread: "w-jojo", from: "Jojo", at: "Hier 23:04", text: "J’ai rencontré la femme de ma vie 😍",
    att: [{ type: "image", media: "bruno-flou", item: "ph-bruno" }],
  },
  { kind: "msg", id: "jo-5", thread: "w-jojo", from: "Jojo", at: "6:40", unread: true, text: "Frérot j’ai trouvé l’amour 😍😍😍", voice: { duration: "0:06", transcript: "Frérot. J’ai trouvé l’amour. Elle s’appelle Bruno. Ou Bruna. Bref, c’est sérieux." } },
  { kind: "msg", id: "jo-env1", thread: "w-jojo", from: "Jojo", at: "", text: "Elle s’appelle Bruna je crois. Ou Bruno. Elle a une voix grave c’est trop sexy 😍" },
  { kind: "msg", id: "jo-env3", thread: "w-jojo", from: "Jojo", at: "", text: "Bruno m’a fait des lasagnes au petit-déj. C’est ça l’amour frérot." },
  // [Proposition] Blocage n° 2 (audit 07) : Jojo répond à l’avocat et réclame un appel.
  { kind: "msg", id: "jo-env3-b", thread: "w-jojo", from: "Jojo", at: "", text: "Frérot ton avocat m’a écrit, il parle comme un dictionnaire 😂 Il veut des images de cette nuit ? APPELLE-MOI 📞 Je pirate tout, mais j’écris avec un doigt, Bruno dort sur l’autre bras 😍" },
  {
    kind: "msg", id: "jo-video", thread: "w-jojo", from: "Jojo", at: "", text: "Voilà la vidéo de la DingDong Cam 📹 Elle est abîmée, j’ai récupéré ce que j’ai pu. Sur la vitre arrière du SUV y a un autocollant, « @labestia » je crois. J’ai fait suivre à ton avocat.",
    att: [{ type: "video", video: "vid-cam" }],
  },
  { kind: "msg", id: "jo-album", thread: "w-jojo", from: "Jojo", at: "", text: "J’ai enfin synchronisé mon tél, l’album « Jojo & Max 🤙 » s’est rempli d’un coup. Y a l’enregistrement de 22 h, je l’avais complètement oublié 😅" },
  {
    kind: "msg", id: "jo-env6", thread: "w-jojo", from: "Jojo", at: "", text: "Frérot… c’est Gaëtan au volant. Avec ta cravate sur la tête. Je suis désolé. Enfin non, c’est lui qui devrait être désolé.",
    att: [{ type: "image", media: "radar-net", item: "ph-radar-net" }],
  },
  { kind: "msg", id: "jo-env6-b", thread: "w-jojo", from: "Jojo", at: "", text: "Pour comparer j’ai pris la photo du mariage dans ton album Famille. Julie a le même foulard léopard que… bref. Regarde." },
  { kind: "msg", id: "jo-fin", thread: "w-jojo", from: "Jojo", at: "", text: "FRÉROT LIBRE 🕺🕺🕺 Bruno et moi on ouvre un food-truck disco. « La Montagne qui danse ». T’es notre premier client." },

  {
    kind: "msg", id: "disco-0", thread: "w-disco", from: "Kelly", at: "Hier 17:30", text: "Le programme de ce soir 🕺🕺 Venez déguisés sinon amende de 5 € (pour la cagnotte apéro)",
    att: [{ type: "image", media: "flyer", item: "ph-flyer" }],
  },
  {
    kind: "msg", id: "disco-1", thread: "w-disco", from: "Steven", at: "Hier 20:45", text: "Le discours du Président 🎤 (je le mets sur LinkedIn)",
    att: [{ type: "video", video: "vid-micro" }],
  },
  { kind: "msg", id: "disco-2", thread: "w-disco", from: "Kelly", at: "Hier 20:47", text: "😂😂😂😂" },
  { kind: "msg", id: "disco-3", thread: "w-disco", from: "Kelly", at: "Hier 23:12", text: "Le DJ passe Boney M pour la 4e fois" },
  { kind: "msg", id: "disco-dede", thread: "w-disco", from: "Dédé", at: "0:41", text: "QUELQU’UN A VU LA VOITURE DE MONSIEUR ENZO ??? Je suis sorti fumer 5 minutes !!! Le petit dormait dedans !!!" },
  { kind: "msg", id: "disco-dede-2", thread: "w-disco", from: "Kelly", at: "0:42", text: "😂😂" },
  { kind: "msg", id: "disco-dede-3", thread: "w-disco", from: "Steven", at: "0:43", text: "Je partage sur LinkedIn" },

  // [Proposition] Blocage n° 1 (audit 07) : Kelly renvoie, sans le savoir, vers sa story du parking.
  // Aucun visuel ni plaque ici : la plaque ne se lit que dans la story (bible §10.1).
  { kind: "msg", id: "kel-env2", thread: "w-kelly", from: "Kelly", at: "", text: "max t’es au commissariat ?? 😂😂 tout le bureau en parle. t’as vu mes stories d’hier au moins ? celle du parking à la fin on dirait un clip 😂😂🚗" },

  { kind: "msg", id: "syn-0", thread: "w-synergies", from: "Kelly", at: "Hier 19:06", text: "Max t’es une légende 😂😂" },
  { kind: "msg", id: "syn-1", thread: "w-synergies", from: "Steven", at: "Hier 19:06", text: "J’ai filmé pour le LinkedIn" },
  { kind: "msg", id: "syn-env1-a", thread: "w-synergies", from: "Kelly", at: "", text: "Quelqu’un a vu Max ?? 😂" },
  { kind: "msg", id: "syn-env1-b", thread: "w-synergies", from: "Steven", at: "", text: "La vidéo du micro fait 3 000 vues sur LinkedIn" },
  { kind: "msg", id: "syn-env1-c", thread: "w-synergies", from: "Kelly", at: "", text: "Max t’as vu Luca ? Il te cherche, tu lui dois 20 balles pour les bonbons 😂" },

  { kind: "msg", id: "gae-env6", thread: "w-gaetan", from: "Gaëtan", at: "", text: "Max. Je suis désolé. J’ai pas mis le frein à main. Je vais me rendre. Dis à Camille de nourrir mes trains." },

  // ————————————————————————————————— GMAILLE
  {
    kind: "mail", id: "mail-licenciement", from: "Synergex – Ressources Humaines", fromAddr: "rh@synergex.biz", at: "Hier 18:47", read: true,
    subject: "Fin de notre collaboration (synergique)",
    body: [
      "Monsieur Duroc,",
      "Nous avons le regret de vous informer de notre décision de mettre fin à votre contrat de Chargé de synergie transverse junior, poste que vous occupiez depuis neuf ans.",
      "Motifs : consommation excessive de café (47 gobelets par jour en moyenne), refus répété de participer aux Jeudis Synergie, impression de cartes Pokémon sur l’imprimante couleur de la direction.",
      "Nous vous souhaitons de réussir, ailleurs, au-delà du possible.",
    ],
    signature: "Philippe-Henri Vanderbeck, Président-directeur général, Synergex",
  },
  {
    kind: "mail", id: "mail-newsletter", from: "Synergex Inside", fromAddr: "inside@synergex.biz", at: "Hier 9:00", read: true,
    subject: "10 conseils pour être mieux 🚀",
    body: [
      "1. Arrivez avant votre manager. 2. Partez après lui. 3. Souriez en réunion, même seul. 4. Dites « synergie » au moins trois fois par jour. 5. Le café est un privilège, pas un droit. 6. Remplacez « problème » par « opportunité ». 7. Ne soyez pas bien. 8. Soyez mieux. 9. Rien. 10. Relisez le conseil 7.",
      "Rappel : ce soir, Synergie Disco Night au Domaine de la Colombière. Tenue disco obligatoire.",
    ],
    signature: "La Direction de la Transformation Transverse",
  },
  {
    kind: "mail", id: "mail-wish", from: "Wizh", fromAddr: "no-reply@wizh.shop", at: "Avant-hier", read: true,
    subject: "Votre commande est en route (jour 47)",
    body: ["Bonne nouvelle ! Votre lampe en forme de chat est en route.", "Livraison estimée : entre demain et jamais.", "Suivi : le colis a quitté un entrepôt. Lequel ? Mystère."],
  },
  {
    kind: "mail", id: "mail-av-env1", from: AV, fromAddr: "h.lacombe-fontaine@barreau-valmont.fr", at: "",
    subject: "Pièces du dossier : ce que la police a contre vous",
    body: [
      "Monsieur Duroc,",
      "Voici ce que le commandant Morel a versé au dossier. Je ne vous cache pas que tout vous accable. Lisez tout, ne paniquez pas, et ne parlez à personne en uniforme.",
      "Je vous écrirai dès que j’aurai besoin de vous.",
    ],
    signature: "Hubert Lacombe-Fontaine, avocat au barreau de Valmont. Veuillez agréer…",
    att: [
      { type: "doc", doc: "doc-objets" },
      { type: "image", media: "main-adresse", item: "ph-main" },
      { type: "doc", doc: "doc-pv" },
      { type: "doc", doc: "doc-temoignage" },
    ],
  },
  {
    kind: "mail", id: "mail-av-env2", from: AV, fromAddr: "h.lacombe-fontaine@barreau-valmont.fr", at: "",
    subject: "Rapport du légiste et photos de la police",
    body: [
      "Monsieur Duroc,",
      "Le rapport du légiste, deux photos prises par la police et leur procès-verbal. Regardez la voiture. Ce n’est pas la vôtre. Ce n’est la voiture de personne de raisonnable.",
    ],
    signature: "H. L.-F. Veuillez agréer…",
    att: [
      { type: "doc", doc: "doc-legiste" },
      { type: "image", media: "suv-police", item: "ph-suv-police" },
      { type: "image", media: "portail", item: "ph-portail" },
      { type: "doc", doc: "doc-pv-police" },
    ],
  },
  {
    kind: "mail", id: "mail-av-env3", from: AV, fromAddr: "h.lacombe-fontaine@barreau-valmont.fr", at: "",
    subject: "Relevé d’empreintes (et une story)",
    body: [
      "Monsieur Duroc,",
      "Le relevé d’empreintes ci-joint. Et une « story », comme disent les jeunes, publiée hier à 21 h 31 par un certain Steven. Je n’ai pas compris pourquoi elle disparaît au bout de vingt-quatre heures, mais j’ai fait une capture.",
    ],
    signature: "H. L.-F. Veuillez agréer…",
    att: [{ type: "doc", doc: "doc-empreintes" }, { type: "story", story: "story-couloir" }],
  },
  {
    kind: "mail", id: "mail-av-env6", from: AV, fromAddr: "h.lacombe-fontaine@barreau-valmont.fr", at: "",
    subject: "Expertise technique du véhicule",
    body: ["Monsieur Duroc,", "L’expert a rendu son rapport sur le SUV. Ce n’est pas un meurtre. C’est une bêtise. Une énorme bêtise."],
    signature: "H. L.-F. Veuillez agréer…",
    att: [{ type: "doc", doc: "doc-expertise" }],
  },

  // ————————————————————————————————— DOCUMENTS (pièces imprimées)
  {
    kind: "doc", id: "doc-objets", title: "Inventaire des objets saisis", header: "Commissariat central de Valmont", subheader: "Garde à vue n° 2026-1147 · M. Maxime Duroc",
    face: "typewriter",
    blocks: [
      { k: "list", items: ["1 t-shirt taché de sang", "1 trousseau de clés Renault", "1 tablier « La Famiglia »", "1 paire de lunettes disco", "3 tickets boisson"] },
      { k: "p", text: "Téléphone portable : néant." },
    ],
    stamp: "SAISI", signature: "Brigadier Lefranc",
  },
  {
    kind: "doc", id: "doc-pv", title: "Procès-verbal d’interpellation", header: "Police nationale · Commissariat central de Valmont", subheader: "Affaire Vanderbeck",
    face: "typewriter",
    blocks: [
      { k: "p", text: "1 h 52. Individu retrouvé inconscient dans l’allée du 15 allée des Magnolias. Véhicule Renault Clio grise stationnée devant le portail, lequel est défoncé. Inscription manuscrite sur la main gauche : « 15 allée des Magnolias »." },
      { k: "p", text: "L’individu, réveillé, déclare : « Gné ? » puis se rendort." },
    ],
    stamp: "PV", signature: "Cdt P. Morel",
  },
  {
    kind: "doc", id: "doc-temoignage", title: "Déposition de Mme Marie-Christine Vanderbeck", header: "Police nationale · Commissariat central de Valmont", subheader: "Témoin · 2 h 10",
    face: "typewriter",
    blocks: [
      { k: "quote", text: "Il est entré chez moi. Mon mari était déjà mort dans l’allée. Je me suis défendue. C’est un fou, il l’avait menacé devant tout le monde." },
      { k: "p", text: "Question : avec quoi vous êtes-vous défendue ? Réponse : avec ce qui me tombait sous la main." },
    ],
    signature: "M.-C. Vanderbeck",
  },
  {
    kind: "doc", id: "doc-legiste", title: "Rapport du médecin légiste (préliminaire)", header: "Institut médico-légal de Valmont", subheader: "Victime : Philippe-Henri Vanderbeck, 61 ans",
    face: "medical",
    blocks: [
      { k: "kv", rows: [["Heure du décès", "aux alentours de 1 h 30"], ["Cause", "écrasement thoracique sous un véhicule lourd"], ["Traces de coups", "aucune"]] },
      { k: "p", text: "Observation annexe : traces de sauce tomate et de basilic sur la chemise de la victime." },
    ],
    signature: "Dr F. Lecoq, médecin légiste",
  },
  {
    kind: "doc", id: "doc-pv-police", title: "Procès-verbal de constatations", header: "Police nationale · Commissariat central de Valmont", subheader: "15 allée des Magnolias",
    face: "typewriter",
    blocks: [
      { k: "p", text: "Véhicule n’appartenant pas au suspect. SUV de couleur jaune à bandes violettes, immobilisé en bas de l’allée, dans un massif d’hortensias." },
      { k: "p", text: "Propriétaire en cours d’identification (plaque partiellement illisible)." },
    ],
    stamp: "PV", signature: "Cdt P. Morel",
  },
  {
    kind: "doc", id: "doc-empreintes", title: "Relevé d’empreintes", header: "Service régional d’identité judiciaire", subheader: "Véhicule GZ-777-LB",
    face: "official",
    blocks: [
      { k: "p", text: "Traces papillaires exploitables sur le véhicule GZ-777-LB, partie arrière (hayon du coffre) : identifiées comme appartenant à Mme Marie-Christine Vanderbeck." },
      { k: "p", text: "Volant : aucune trace exploitable (surface nettoyée par la boue et la pluie)." },
      { k: "p", text: "Empreintes du suspect Duroc sur le véhicule : aucune." },
    ],
    stamp: "IDENTIFIÉ", signature: "Technicienne R. Baert",
  },
  {
    kind: "doc", id: "doc-cartegrise", title: "Certificat d’immatriculation", header: "République française · Certificat d’immatriculation", subheader: "Duplicata obtenu par Me Lacombe-Fontaine",
    face: "official",
    blocks: [
      { k: "kv", rows: [["A. Immatriculation", "GZ-777-LB"], ["C.1 Titulaire", "VANDERBECK Enzo"], ["D.1 Marque", "MARZETTI"], ["D.3 Modèle", "Bestia GT"], ["Couleur", "jaune et violet"], ["Prix d’achat", "140 000 €"], ["Payé par", "Chicha Royale SARL"]] },
    ],
    stamp: "DUPLICATA",
  },
  {
    kind: "doc", id: "doc-hopital", title: "Fiche d’admission aux urgences", header: "CHU de Valmont · Service des urgences", subheader: "Admission 1 h 21",
    face: "medical",
    blocks: [
      { k: "kv", rows: [["Patient", "Enzo V., 24 ans"], ["Motif", "polytraumatisme léger après saut d’un véhicule en marche"], ["État", "amnésie partielle"]] },
      { k: "p", text: "Le patient répète en boucle les paroles du conducteur : « Pourquoi elle m’a fait ça, Julie ?! »" },
      { k: "p", text: "Réclame sa maman et son SUV." },
    ],
    signature: "Infirmière C. Delattre",
  },
  {
    kind: "doc", id: "doc-expertise", title: "Expertise technique du véhicule", header: "Cabinet Vermeulen · Expertise automobile", subheader: "Marzetti Bestia GT · GZ-777-LB",
    face: "official",
    blocks: [
      { k: "kv", rows: [["Frein de stationnement", "non serré"], ["Boîte de vitesses", "point mort"], ["Pente de l’allée", "12 %"]] },
      { k: "p", text: "Le véhicule a dévalé l’allée sans conducteur." },
      { k: "p", text: "Conclusion : accident. Aucune manœuvre volontaire n’est compatible avec les constatations." },
    ],
    stamp: "CONCLUSIONS", signature: "J. Vermeulen, expert près la cour d’appel",
  },

  // ————————————————————————————————— INSTAGRIM (stories)
  {
    kind: "story", id: "story-fou", account: "kelly.compta", at: "Hier 19:05",
    frames: [
      { media: "kelly-bureau-1", caption: "Le gars est complètement fou 😂😂" },
      { media: "kelly-bureau-2", caption: "« Vanderbeck, tu vas me le payer ! »" },
    ],
  },
  { kind: "story", id: "story-buffet", account: "steven.stagiaire", at: "Hier 22:09", frames: [{ media: "buffet", caption: "Buffet by La Famiglia 🤌 #networking" }] },
  // L’autocollant d’heure (« 00:28 », « 00:30 ») est porté par l’appli (champ `sticker`) :
  // il n’est jamais dessiné dans l’image (media/src/images/parking.html et depart.html).
  { kind: "story", id: "story-parking", account: "kelly.compta", at: "0:28", frames: [{ media: "parking", caption: "Le parking c’est le vrai afterwork 🚗✨", sticker: "00:28" }] },
  { kind: "story", id: "story-depart", account: "kelly.compta", at: "0:30", frames: [{ media: "depart", caption: "Max part en mission 😂 « J’y vais ! »", sticker: "00:30" }] },
  // [Social 2] Story « Amis proches » (anneau vert) : Steven ajoute Max à sa liste à l’enveloppe 3 (audit 04 §5.1).
  { kind: "story", id: "story-couloir", account: "steven.stagiaire", at: "Hier 21:31", frames: [{ media: "couloir", caption: "Ambiance 👀 #teambuilding" }], notify: false, closeFriends: true },

  // ————————————————————————————————— FACEBOUC
  { kind: "post", id: "fb-maman", author: "Brigitte Duroc", at: "Hier", text: "Partagez si vous aussi vous aimez votre fils 🙏❤️ 1 partage = 1 prière", likes: 23, commentsCount: 2, comments: [{ author: "Josette Duroc", text: "Partagé 🙏" }, { author: "Brigitte Duroc", text: "Merci maman 🙏" }] },
  { kind: "post", id: "fb-synergex", author: "Synergex", at: "Hier 9:30", text: "Ce soir, Synergie Disco Night ! On n’est pas là pour être bien, on est là pour être mieux. 🕺✨", likes: 41, commentsCount: 1, comments: [{ author: "Kelly Compta", text: "Trop hâte 😂😂" }] },
  { kind: "post", id: "fb-golf", author: "Synergex", at: "Il y a 3 sem.", text: "Tournoi de golf caritatif : notre Président Philippe-Henri Vanderbeck et son fidèle partenaire, le commandant Patrick Morel. Ensemble, au-delà du par. 🏌️", media: "golf", likes: 12, commentsCount: 0, comments: [] },
  { kind: "post", id: "fb-pigeon", author: "Brigitte Duroc", at: "Il y a 1 sem.", text: "Qui a déjà vu un pigeon avec un seul pied ? 😱🙏 Il vient tous les jours sur mon balcon. Je l’ai appelé Jean-Pierre.", likes: 8, commentsCount: 0, comments: [] },
  {
    // Daté à l’heure de jeu où il est livré (le « 8 h 12 » du document tombait dans le futur) ;
    // ses commentaires aussi (« at: "" », remplis par projection.ts).
    // [Social 2] Groupe public dont Max n’est pas membre : la publication lui est suggérée (bible §6.2).
    kind: "post", id: "fb-gerard", author: "Gérard Lemoine", group: "Voisins Vigilants – Les Magnolias", at: "",
    suggested: "Suggestion pour vous · Parce que vous étiez près de l’allée des Magnolias cette nuit",
    text: "Quelqu’un a entendu ce boucan cette nuit ? Ma DingDong Cam a sûrement tout filmé, mais je sais pas m’en servir. Mon petit-fils vient dimanche.",
    likes: 3, commentsCount: 14,
    comments: [
      { author: "Monique R.", text: "Gérard c’est pas le groupe pour ça" },
      { author: "Paulette V.", text: "Moi j’ai cru que c’était l’orage" },
      { author: "Monique R.", text: "Gérard c’est TOUJOURS pas le groupe pour ça" },
      { author: "Jean-Marc D.", text: "Encore les jeunes et leurs rodéos" },
      { author: "Gérard Lemoine", text: "Comment on supprime un commentaire" },
    ],
  },

  // ————————————————————————————————— NAVIGATEUR
  {
    kind: "article", id: "art-rodeo", site: "La Voix de Valmont", section: "Faits divers", date: "Il y a 2 semaines", url: "lavoixdevalmont.fr/faits-divers/rodeos",
    title: "Rodéos urbains : les SUV jaunes et violets sèment la terreur",
    lead: "Chaque samedi soir, des SUV de luxe aux couleurs criardes font crisser leurs pneus dans le centre-ville.",
    byline: "Par Nadine Pelletier",
    body: [
      "Jaunes à bandes violettes, aux couleurs du club de foot d’un petit village de Calabre, ces SUV ne passent pas inaperçus. Sur les portières, un autocollant : un chef moustachu qui tient une olive.",
      "« Nous, on fait des lasagnes », se défend le traiteur La Famiglia Corleoni, installé à Valmont depuis 1987. Interrogée, la police dit « ne rien voir ». Un riverain : « Ils ne voient rien, mais ils mangent bien. »",
      "La mairie promet « une concertation » pour le printemps. En attendant, les commerçants du centre baissent le rideau dès 23 h. Un fleuriste a retrouvé ses seaux renversés et une gerbe coincée sous un pare-chocs. « C’était pour un enterrement, en plus. » Il n’a pas voulu dire lequel.",
      "Trois lecteurs ont écrit à la rédaction. L’un demande une amende. Le deuxième demande la recette des lasagnes. Le troisième demande qu’on arrête de l’appeler à 1 h du matin. Nous ne savons pas lequel des trois a raison.",
    ],
    media: "rodeo", mediaCaption: "Deux SUV aperçus samedi dernier. (Photo d’un lecteur)",
    // [Social 2] Commentaires des lecteurs (audit 04 §7.3).
    comments: [
      { who: "Gilbert_59", text: "Un SUV jaune m’a klaxonné en italien. Je n’ai pas compris, mais j’ai senti que c’était méchant.", at: "il y a 2 semaines", likes: 41 },
      { who: "Valmontoise_en_colère", text: "Et la police, elle fait quoi ? Ah oui. Du golf.", at: "il y a 2 semaines", likes: 87 },
      { who: "Nonna_Fan", text: "Les lasagnes de la Famiglia sont excellentes, je ne vois pas le rapport.", at: "il y a 13 jours", likes: 12 },
      { who: "La rédaction", text: "Nous non plus.", at: "il y a 13 jours", likes: 64 },
    ],
  },
  {
    kind: "article", id: "art-synergex", site: "La Voix de Valmont", section: "Économie", date: "Le mois dernier", url: "lavoixdevalmont.fr/economie/synergex",
    title: "Synergex visée par une enquête pour comptes douteux",
    lead: "Le « leader européen de la transformation transverse » peine à expliquer ce qu’il vend.",
    byline: "Par Marc-Antoine Leleu",
    body: [
      "Quatre cents salariés, une tour de verre et un chiffre d’affaires que personne ne comprend. Le parquet financier s’intéresse à Synergex.",
      "Contacté, le PDG Philippe-Henri Vanderbeck a répondu : « On n’est pas là pour être bien, on est là pour être mieux. » Nous n’avons pas compris non plus.",
      "Dans les couloirs, un salarié qui a exigé l’anonymat résume le métier : « On met des mots sur des slides, puis des slides sur les mots. » Le comité d’entreprise a voté une deuxième machine à café. La première est en grève depuis mardi.",
    ],
    comments: [
      { who: "Ancien_Synergex", text: "J’y ai travaillé six ans. Je ne sais toujours pas ce que je faisais.", at: "le mois dernier", likes: 203 },
      { who: "Stev3n_Growth", text: "Synergex, c’est une famille 🚀 (stagiaire)", at: "il y a 3 semaines", likes: 2 },
      { who: "Comptable_anonyme", text: "Les comptes sont très clairs. Enfin, ils sont jolis.", at: "il y a 3 semaines", likes: 58 },
    ],
  },
  {
    kind: "article", id: "art-cafe", site: "Santé Magazine Plus", section: "Vos questions", date: "2024", url: "santemagplus.fr/47-cafes",
    title: "Peut-on mourir de 47 cafés par jour ?",
    lead: "Notre médecin répond.",
    byline: "Par la rédaction santé",
    body: [
      "« Oui, mais lentement. » Un lecteur nous écrit qu’il en boit 47 par jour depuis neuf ans « pour supporter la synergie ». Nous lui conseillons de changer de travail, ou de synergie.",
      "Il a joint une photo de sa tasse. On n’y voit que la tasse. Notre médecin ajoute, en bas du mail : « Buvez de l’eau. C’est moins cher, et ça ne tremble pas. »",
    ],
  },
  {
    kind: "article", id: "art-dingdong", site: "Tuto Senior", section: "High-tech", date: "2025", url: "tutosenior.fr/dingdong-cam",
    title: "DingDong Cam : le mode d’emploi pour les nuls (Gérard, c’est pour vous)",
    lead: "Votre caméra de sonnette crée son propre réseau Wi-Fi.",
    byline: "Par la rédaction, en gros caractères",
    body: [
      "Chaque DingDong Cam diffuse un réseau nommé « DingDongCam- » suivi d’un numéro. Le mot de passe par défaut ? Souvent votre prénom et votre année de naissance. Changez-le.",
      "Les vidéos sont gardées 48 heures. Après, pouf.",
      "Si l’image est floue, c’est prévu : la caméra filme surtout les phares, la pluie et les chats du quartier. La notice papier est dans la boîte. Gérard, la boîte est encore dans le garage, sous le sac de sel.",
    ],
  },
  {
    kind: "article", id: "art-horoscope", site: "La Voix de Valmont", section: "Horoscope", date: "Aujourd’hui", url: "lavoixdevalmont.fr/horoscope",
    title: "Horoscope du jour",
    byline: "Par Mme Irma, de son salon",
    body: [
      "Bélier : évitez les ascenseurs. Taureau : une lasagne vous veut du bien.",
      "Gémeaux : votre badge ne passe plus. Ce n’est pas un signe, c’est le vigile. Cancer : un gratin vous attend quelque part, soyez patient.",
      "Lion : ne montez pas sur scène. Vierge : relisez vos mails avant de les envoyer, surtout celui de 3 h.",
      "Poissons : une rencontre avec la justice est à prévoir. Gardez votre téléphone chargé.",
      "Verseau : quelqu’un pense à vous. C’est le fisc.",
    ],
  },
  {
    kind: "article", id: "art-batte", site: "La Voix de Valmont", section: "Archives · 1989", date: "Juin 1989", url: "lavoixdevalmont.fr/archives/1989/softball",
    title: "Marie-Christine Hennequin, batte d’or régionale de softball",
    lead: "« Quand je frappe, je ne rate jamais. »",
    byline: "Archives de juin 1989",
    body: [
      "La jeune joueuse du club de Valmont a remporté le titre régional avec un record de coups sûrs. Son entraîneur : « Une frappe pareille, on n’en voit qu’une par génération. Je plains la balle. »",
      "Le club cherche encore la batte. Elle a disparu du vestiaire le soir de la finale. « Elle reviendra, dit l’entraîneur. Les bonnes reviennent toujours. » La photo d’archives la montre en blouse rouge, sans écharpe, la batte déjà levée.",
    ],
    media: "softball", mediaCaption: "Marie-Christine Hennequin, 21 ans. (Archives)",
  },
  {
    kind: "article", id: "art-burger", site: "La Voix de Valmont", section: "Faits divers", date: "Aujourd’hui", url: "lavoixdevalmont.fr/faits-divers/burger-titan",
    title: "Un jeune homme saute d’un SUV jaune en marche devant le Burger Titan !",
    lead: "Retrouvé inconscient, il ne se souvient de rien.",
    byline: "Par Nadine Pelletier, sur place",
    body: [
      "Cette nuit, peu avant 1 h, un SUV jaune à bandes violettes a grillé le feu rouge du carrefour du Burger Titan, célèbre pour sa statue de burger de six mètres. Un passager a sauté du véhicule en marche.",
      "Le jeune homme a été conduit aux urgences du CHU. Le conducteur, lui, a poursuivi sa route « comme un taré », selon un témoin qui mangeait un menu XXL.",
      "Le gérant a offert un menu au témoin « pour le choc ». Le feu clignote encore ce matin. La statue de six mètres n’a rien déclaré. Le parking, lui, sent encore le caoutchouc chaud.",
    ],
    media: "burger-titan", mediaCaption: "Le carrefour du Burger Titan, ce matin.",
    comments: [
      { who: "Kev_Titan", text: "J’étais là ! Le gars a sauté comme dans un film. Mon menu XXL a refroidi.", at: "il y a 1 heure", likes: 33 },
      { who: "Brigitte D.", text: "Partagez 🙏", at: "il y a 20 minutes", likes: 1 },
    ],
  },
  {
    kind: "article", id: "art-final", site: "La Voix de Valmont", section: "Faits divers", date: "Aujourd’hui, 10 h", url: "lavoixdevalmont.fr/faits-divers/affaire-vanderbeck",
    title: "Affaire Vanderbeck : coup de théâtre au tribunal",
    lead: "Le salarié licencié est libéré. Le beau-frère se rend, à pied.",
    byline: "Par la rédaction, au tribunal",
    body: [
      "Tout accusait Maxime Duroc. Son avocat, Me Lacombe-Fontaine, a démonté le dossier pièce par pièce. Le commandant Morel, partenaire de golf de la victime, est muté à la brigade fluviale.",
      "Interrogé à la sortie, Maxime Duroc a déclaré : « Je veux juste un café. Un seul. »",
      "Sur les marches, un homme en peignoir a affirmé qu’il « avait toujours su ». Il n’a pas précisé quoi. Le café d’en face affiche complet jusqu’à midi.",
    ],
  },

  // ————————————————————————————————— GALERIE
  { kind: "photo", id: "ph-selfie", album: "Récentes", at: "Hier 20:05", title: "Selfie en tablier", media: "selfie-tablier", place: "Domaine de la Colombière", cam: "front", people: ["jojo", "gaetan"], tags: ["selfie", "soirée", "disco", "tablier"], fav: true, exif: ["jPhone 12 · Appareil photo avant", "TrueDepth 12 Mpx ƒ2,2 · 3088 × 2316", "ISO 1 000 · 1/30 s · Flash"], file: "IMG_6024.HEIC · 2,1 Mo" },
  { kind: "photo", id: "ph-bruno", album: "Récentes", at: "Hier 23:04", title: "Photo reçue de Jojo", media: "bruno-flou", cam: "saved", tags: ["soirée", "flou"], exif: ["Enregistrée depuis WhatsUp · Jojo le Boss", "1600 × 1200 · JPEG"], file: "IMG-20261127-WA0031.jpg · 214 Ko" },
  { kind: "photo", id: "ph-biscotte-1", album: "Récentes", at: "Avant-hier 10:14", title: "Biscotte", media: "biscotte-1", place: "Valmont-sur-Deûle", cam: "back", people: ["biscotte"], tags: ["chat", "canapé"], fav: true, exif: ["jPhone 12 · Appareil photo arrière", "Grand-angle 26 mm ƒ1,6 · 12 Mpx · 3024 × 4032", "ISO 125 · 1/60 s · 0 ev"], file: "IMG_6009.HEIC · 2,6 Mo" },
  { kind: "photo", id: "ph-biscotte-2", album: "Récentes", at: "Avant-hier 15:30", title: "Biscotte (encore)", media: "biscotte-2", place: "Valmont-sur-Deûle", cam: "back", people: ["biscotte"], tags: ["chat"], exif: ["jPhone 12 · Appareil photo arrière", "Grand-angle 26 mm ƒ1,6 · 12 Mpx · 3024 × 4032", "ISO 200 · 1/60 s · 0 ev"], file: "IMG_6010.HEIC · 2,3 Mo" },
  { kind: "photo", id: "ph-flyer", album: "Récentes", at: "Hier 17:30", title: "Flyer de la soirée", media: "flyer", cam: "saved", tags: ["flyer", "soirée", "disco", "synergex"], exif: ["Enregistrée depuis WhatsUp · Kelly Compta 😂", "1080 × 1350 · JPEG"], file: "IMG-20261127-WA0012.jpg · 286 Ko" },
  { kind: "photo", id: "ph-main", album: "Pièces de l’avocat", at: "", title: "L’adresse sur la main", media: "main-adresse" },
  { kind: "photo", id: "ph-mamie", album: "Famille", at: "2025-11-29 15:40", title: "Anniversaire de Mamie Josette", media: "mamie", place: "Roubaix", cam: "back", people: ["mamie"], tags: ["anniversaire", "mamie", "gâteau"], fav: true, exif: ["jPhone 12 · Appareil photo arrière", "Grand-angle 26 mm ƒ1,6 · 12 Mpx · 3024 × 4032", "ISO 400 · 1/60 s · 0 ev"], file: "IMG_5402.HEIC · 2,8 Mo" },
  { kind: "photo", id: "ph-suv-police", album: "Pièces de l’avocat", at: "", title: "Photo de la voiture (police)", media: "suv-police" },
  { kind: "photo", id: "ph-portail", album: "Pièces de l’avocat", at: "", title: "Le portail défoncé (police)", media: "portail" },
  { kind: "photo", id: "ph-radar-flou", album: "Pièces de l’avocat", at: "", title: "Photo du radar", media: "radar-flou" },
  { kind: "photo", id: "ph-radar-net", album: "Pièces de l’avocat", at: "", title: "Photo du radar, défloutée par Jojo", media: "radar-net" },
  { kind: "photo", id: "ph-mariage", album: "Famille", at: "2020-06-12 16:20", title: "Mariage de Gaëtan et Julie", media: "mariage", place: "Valmont-sur-Deûle", cam: "back", tags: ["mariage", "famille"], exif: ["jPhone 8 · Appareil photo arrière", "12 Mpx · 4032 × 3024", "ISO 25 · 1/900 s"], file: "IMG_1187.JPG · 3,1 Mo" },
  { kind: "photo", id: "ph-jm-1", album: "Jojo & Max 🤙", at: "Hier 23:10", title: "Selfie avec Bruno", media: "jm-bruno" },
  { kind: "photo", id: "ph-jm-2", album: "Jojo & Max 🤙", at: "Hier 21:50", title: "Le buffet", media: "buffet-3" },
  {
    kind: "video", id: "vid-micro", title: "Discours du Président", at: "Hier 20:45", duration: "0:42", poster: "micro-1", mp4: true,
    frames: [
      { media: "micro-1", sub: "Le PDG : « On n’est pas là pour être bien, on est là pour être mieux ! »", ms: 2600 },
      { media: "micro-2", sub: "Max monte sur la scène…", ms: 2000 },
      { media: "micro-3", sub: "Max : « Ta synergie, tu peux te la garder ! »", ms: 2600 },
      { media: "micro-3", sub: "« J’irai te le dire chez toi ! »", ms: 2400 },
      { media: "micro-4", sub: "Rires. La sécurité arrive.", ms: 2200 },
    ],
  },
  {
    kind: "video", id: "vid-dance", album: "Récentes", title: "Boney M 🕺", at: "Hier 23:40", duration: "0:18", poster: "dance-1", mp4: true, place: "Domaine de la Colombière", people: ["jojo", "gaetan"], tags: ["danse", "disco", "soirée"], fav: true,
    frames: [
      { media: "dance-1", sub: "♪ Le DJ relance le même tube disco ♪", ms: 2000 },
      { media: "dance-2", sub: "Gaëtan : « Regarde, je fais le ventilateur ! »", ms: 2200 },
      { media: "dance-3", sub: "Max noue sa cravate sur le front de Gaëtan. « RAMBO ! »", ms: 2600 },
    ],
  },
  {
    kind: "video", id: "vid-cam", album: "Pièces de l’avocat", title: "DingDong Cam – 14 allée des Magnolias", at: "1:29", duration: "1:12", poster: "cam-1", mp4: true,
    frames: [
      { media: "cam-0", sub: "01:15:10 — Le SUV jaune vient de défoncer le portail.", ms: 2200 },
      { media: "cam-1", sub: "01:29:53 — SUV en haut de l’allée, portière ouverte.", ms: 2200 },
      { media: "cam-2", sub: "01:30:07 — Il dévale l’allée. Personne au volant.", ms: 2200 },
      { media: "cam-glitch", sub: "Signal perdu.", ms: 1200 },
      { media: "cam-3", sub: "01:36:13 — La porte de la maison s’ouvre. Une femme en robe de chambre sort.", ms: 2200 },
      { media: "cam-4", sub: "01:36:28 — Elle lève la batte.", ms: 2200 },
      { media: "cam-5", sub: "01:36:31 — BONK. Elle reste debout, la batte à la main.", ms: 2200 },
    ],
  },
  {
    kind: "video", id: "vid-rec22", album: "Jojo & Max 🤙", title: "Enregistrement 22 h 00", at: "Hier 22:00", duration: "0:51", poster: "rec-1", audioOnly: true, mp4: true,
    frames: [
      { media: "rec-1", sub: "(chuchotements derrière la fontaine à chocolat)", ms: 2000 },
      { media: "rec-2", sub: "Le PDG : « Tes copains Corleoni sont venus me menacer dans mon propre bureau ! »", ms: 3000 },
      { media: "rec-3", sub: "Enzo : « C’est des partenaires business, papa ! »", ms: 2400 },
      { media: "rec-2", sub: "Le PDG : « Je te raye du testament. Pas un centime. »", ms: 2600 },
      { media: "rec-3", sub: "Enzo : « Tu vas le regretter, je te le jure ! »", ms: 2400 },
      { media: "rec-4", sub: "Jojo : « Chut, chut, il va nous entendre… » (fou rire)", ms: 2600 },
    ],
  },

  // ————————————————————————————————— NOTES, SANTÉ, RÉGLAGES, MAPZ
  { kind: "note", id: "note-resolutions", title: "Résolutions 2026", at: "2026-01-01 00:12", folder: "Notes", pinned: true, body: ["1. Arrêter de dire oui à tout.", "2. Démissionner (ou se faire virer, ça compte ?).", "3. Rappeler Mamie Josette.", "4. Courir (lundi).", "5. Moins de café. 46 ?"] },
  // [Proposition] liste partagée avec Camille (cases à cocher iOS).
  {
    kind: "note", id: "note-courses", title: "Courses", at: "Mar. 22:41", folder: "Notes", shared: "❤️ Camille",
    body: ["☑ Croquettes Biscotte (les chères, elle voit la différence)", "☐ Café (beaucoup)", "☐ Lait d’avoine (Camille)", "☐ Produit pour le canapé", "☐ Fleurs pour Mamie (dimanche)", "☐ Dignité", "Camille : « Dignité : plus en stock. »"],
  },
  // Santé : historique de la semaine jour par jour (décision de la synthèse, audit 03 §3.7).
  // Vendredi = la soirée (23 000 pas entre 20 h et 0 h 30 [Document], puis plus rien) ;
  // jeudi = 42 pas [Document « 42 pas »]. Granularité : l’heure, jamais la minute. Aucune donnée
  // entre 1 h et 7 h, ni sommeil ni rythme cardiaque cette nuit : rien qui date l’arrivée ou le décès.
  {
    kind: "health", id: "health", yesterday: 25240,
    hours: [
      { h: "18h", steps: 560 }, { h: "19h", steps: 980 }, { h: "20h", steps: 4600 }, { h: "21h", steps: 6200 }, { h: "22h", steps: 3100 }, { h: "23h", steps: 7400 },
    ],
    comment: "Vous avez fait plus de pas hier que pendant les 10 jours précédents réunis.",
    // Un mois de pas (jPhone seul, la jMontre est déconnectée depuis mardi). Moyenne de novembre ~2 300.
    // Contrôle : du 17 au 26, 24 086 pas, moins que les 25 240 de vendredi (phrase de tendance).
    days: [
      { date: "2026-10-29", steps: 2330, km: 1.7 },
      { date: "2026-10-30", steps: 3010, km: 2.1, floors: 1 },
      { date: "2026-10-31", steps: 4870, km: 3.5, floors: 1 },
      { date: "2026-11-01", steps: 1240, km: 0.9 },
      { date: "2026-11-02", steps: 3105, km: 2.2, floors: 1 },
      { date: "2026-11-03", steps: 3420, km: 2.4, floors: 1 },
      { date: "2026-11-04", steps: 2875, km: 2.0, floors: 1 },
      { date: "2026-11-05", steps: 2210, km: 1.6 },
      { date: "2026-11-06", steps: 3650, km: 2.6, floors: 1 },
      { date: "2026-11-07", steps: 980, km: 0.7 },
      { date: "2026-11-08", steps: 2600, km: 1.8, floors: 1 },
      { date: "2026-11-09", steps: 3010, km: 2.1, floors: 1 },
      { date: "2026-11-10", steps: 3330, km: 2.4, floors: 1 },
      { date: "2026-11-11", steps: 640, km: 0.5 },
      { date: "2026-11-12", steps: 2480, km: 1.8 },
      { date: "2026-11-13", steps: 3920, km: 2.8, floors: 1 },
      { date: "2026-11-14", steps: 1870, km: 1.3 },
      { date: "2026-11-15", steps: 720, km: 0.5 },
      { date: "2026-11-16", steps: 2950, km: 2.1, floors: 1 },
      { date: "2026-11-17", steps: 2804, km: 2.0, floors: 1 },
      { date: "2026-11-18", steps: 3120, km: 2.2, floors: 1 },
      { date: "2026-11-19", steps: 2210, km: 1.6 },
      { date: "2026-11-20", steps: 3388, km: 2.4, floors: 1 },
      { date: "2026-11-21", steps: 1530, km: 1.1 },
      { date: "2026-11-22", steps: 512, km: 0.4 },
      { date: "2026-11-23", steps: 3412, km: 2.4, floors: 1 },
      { date: "2026-11-24", steps: 4108, km: 2.9, floors: 2 },
      { date: "2026-11-25", steps: 2960, km: 2.1, floors: 1 },
      { date: "2026-11-26", steps: 42, km: 0, note: "Télétravail" },
      { date: "2026-11-27", steps: 25240, km: 17.9, floors: 3, note: "23 000 pas entre 20 h et 0 h 30" },
      { date: "2026-11-28", steps: 1714, km: 1.2 },
    ],
    byHour: {
      "2026-11-26": [{ h: "8h", steps: 12 }, { h: "12h", steps: 18 }, { h: "19h", steps: 12 }],
      "2026-11-27": [
        { h: "7h", steps: 310 }, { h: "8h", steps: 620 }, { h: "9h", steps: 140 }, { h: "10h", steps: 60 }, { h: "11h", steps: 90 }, { h: "12h", steps: 470 },
        { h: "13h", steps: 220 }, { h: "14h", steps: 80 }, { h: "15h", steps: 60 }, { h: "16h", steps: 110 }, { h: "17h", steps: 240 }, { h: "18h", steps: 560 },
        { h: "19h", steps: 980 }, { h: "20h", steps: 4600 }, { h: "21h", steps: 6200 }, { h: "22h", steps: 3100 }, { h: "23h", steps: 7400 },
      ],
      "2026-11-28": [
        { h: "0h", steps: 1700 }, { h: "1h", steps: null }, { h: "2h", steps: null }, { h: "3h", steps: null }, { h: "4h", steps: null },
        { h: "5h", steps: null }, { h: "6h", steps: null }, { h: "7h", steps: 14 },
      ],
    },
    rows: [
      { label: "Sommeil", value: "Aucune donnée cette nuit", color: "#5e5ce6" },
      { label: "Fréquence cardiaque", value: "Aucune donnée · jMontre non connectée depuis mardi", color: "#ff453a" },
      { label: "Caféine", value: "47 gobelets hier · objectif 46", color: "#ac8e68" },
      { label: "Étages gravis", value: "3 hier", color: "#30d158" },
      { label: "État d’esprit", value: "Très désagréable · Travail · hier, 18:52", color: "#64d2ff" },
    ],
    // Nuits : la nuit du brouillon (mardi → mercredi) sans horaires ; aucune donnée cette nuit.
    sleep: [
      { night: "2026-11-22", total: "6 h 48", span: "23:40 – 7:40" },
      { night: "2026-11-23", total: "5 h 41", span: "0:10 – 7:58" },
      { night: "2026-11-24", total: "3 h 58" },
      { night: "2026-11-25", total: "7 h 12", span: "23:20 – 7:41" },
      { night: "2026-11-26", total: "6 h 30", span: "23:55 – 7:40" },
      { night: "2026-11-27", total: null },
    ],
    // [Proposition] Fiche médicale (bible §2 ; allergie légère aux poils de chat : il vit avec Biscotte).
    medical: [
      { label: "Nom", value: "Maxime Duroc" },
      { label: "Date de naissance", value: "14/03/1994 (32 ans)" },
      { label: "Taille", value: "1,79 m" },
      { label: "Poids", value: "81 kg" },
      { label: "Groupe sanguin", value: "A+" },
      { label: "Allergies et réactions", value: "Poils de chat (légère)" },
      { label: "Traitements", value: "Aucun" },
      { label: "Médecin traitant", value: "Dr Vandamme, place du Marché" },
      { label: "Contacts d’urgence", value: "❤️ Camille (compagne) · Maman 🙏 (mère)" },
      { label: "Donneur d’organes", value: "Oui" },
      { label: "Remarques", value: "En cas de malaise, appelez Camille : elle est infirmière. Pas Maman, elle va paniquer." },
    ],
    workouts: [
      { date: "2026-09-05 10:20", kind: "Marche", detail: "14,2 km · 4 h 10 · Braderie de Lille" },
      { date: "2026-01-05 18:40", kind: "Course à pied", detail: "1,24 km · 11 min 58 s · interrompue" },
      { date: "2024-07-23 13:05", kind: "Canoë", detail: "1 h 02 · 4,1 km · interrompu" },
    ],
  },
  {
    // « Dernière position 1:20 » : exception permise par la bible (§8.2 et §10.1, [Document]).
    // La position s’arrête à 1:20, en route ; les réseaux sont captés ensuite, à l’arrêt : rien
    // ne place Max devant chez le PDG à 1:20, avant le décès.
    kind: "wifi", id: "wifi", where: "Dernière position 1:20 (mode économie d’énergie) · Réseaux captés ensuite, à l’arrêt",
    networks: [
      { name: "Livebox-Vanderbeck", locked: true, strength: 3 },
      { name: "FreeWifi_Magnolias", locked: false, strength: 2 },
      { name: "DingDongCam-14", locked: true, strength: 2 },
      { name: "Wi-Fi de Mamie Paulette", locked: true, strength: 1 },
      { name: "PAS_DE_WIFI_POUR_LES_VOISINS", locked: true, strength: 1 },
    ],
  },
  // Mapz donne la durée (1 h 05), jamais l’heure de départ ni d’arrivée : l’heure de départ
  // ne vient que de la story de Kelly (0:30). Sinon l’enveloppe 2 se résout sans elle.
  { kind: "gps", id: "gps", from: "Domaine de la Colombière", departure: "", duration: "1 h 05", arrival: "non enregistrée", note: "Trajet reconstitué par le capteur de mouvement : 1 h 05 de conduite. Horodatage perdu : mode économie d’énergie, batterie à 1 %." },
];

import { EXTRA_ITEMS } from "./extra";

export const ALL_ITEMS: ItemDef[] = [...ITEMS, ...EXTRA_ITEMS];
export const ITEM_BY_ID: Map<string, ItemDef> = new Map(ALL_ITEMS.map((i) => [i.id, i]));
