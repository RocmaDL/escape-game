import "server-only";
import type { Attachment, MailBlock } from "@/shared/types";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Groupe « Communication » (phase 2) : la mémoire de Messages, WhatsUp et Gmaille
// (docs/audit/02-communication.md §6, bible §4 à §9). Journal d’appels : ../calls.ts.
// Exports : ITEMS (définitions), BASE (livrés en silence au déverrouillage), STEPS (étapes
// ajoutées aux déclencheurs d’events.ts).
//
// Règles suivies (bible §10) :
// - dates au format « AAAA-MM-JJ HH:MM » pour tout souvenir ; rien de daté entre 0:30 et
//   7:00 qui vienne de Max ; aucune suite de quatre chiffres qui ressemble à une heure de nuit ;
// - le fil de Gaëtan reste vide (document : il écrit « pour la première fois » à l’env. 6) ;
//   le groupe Famille Delattre ne dit rien du 27 ni du 28, et Julie n’apparaît nulle part ;
// - photos : identifiants `mem-*` de la bible §7 (chantier médias) ; le client affiche un
//   repli propre tant que le fichier manque ;
// - vocaux d’historique sans fichier : `offline` (jamais téléchargés, stockage saturé).
// Tout ce fichier est [Proposition] (ajouts listés dans le rapport de l’agent communication).

type MsgDef = Extract<ItemDef, { kind: "msg" }>;
type MailDef = Extract<ItemDef, { kind: "mail" }>;
type Extra = Partial<Omit<MsgDef, "kind" | "id" | "thread" | "from" | "at">> & { ref?: string };
type Row = [at: string, from: string, text?: string, extra?: Extra];

const img = (media: string, caption?: string): Attachment[] => [{ type: "image", media, ...(caption ? { caption } : {}) }];
const sys = (at: string, text: string): Row => [at, "", undefined, { system: text }];
const call = (at: string, from: string, c: NonNullable<MsgDef["call"]>): Row => [at, from, undefined, { call: c }];

/** Un fil : chaque ligne devient un message silencieux `${pre}-01`, `${pre}-02`… (ou `ref`). */
function conv(thread: string, pre: string, rows: Row[]): MsgDef[] {
  return rows.map(([at, from, text, extra], i) => {
    const { ref, ...rest } = extra ?? {};
    return { kind: "msg", id: ref ?? `${pre}-${String(i + 1).padStart(2, "0")}`, thread, from, at, notify: false, ...(text ? { text } : {}), ...rest } as MsgDef;
  });
}

// ————————————————————————————————— MESSAGES (SMS et iMessage)

const MAMAN = conv("t-maman", "hmam", [
  ["2023-11-29 21:40", "Maman", "Merci d’être venu mon loulou 🙏 Mamie dit que tu as maigri. C’est vrai ? 😱"],
  ["2023-11-29 21:52", "me", "Non maman. C’est la chemise."],
  ["2023-12-24 23:58", "Maman", "Tu as oublié le pull 🙏 Je te le garde", { att: img("mem-noel23-pull") }],
  ["2024-03-14 0:00", "Maman", "Joyeux anniversaire mon loulou 🎂🙏 30 ans !!! Tu manges bien ?"],
  ["2024-03-14 8:05", "me", "Merci maman. Je mange. Bisous."],
  ["2024-05-10 15:20", "Maman", "Ici il fait beau 🙏"],
  ["2024-05-10 15:31", "me", "Ici, non."],
  ["2024-07-22 11:00", "Maman", "Mettez de la crème 🙏 Il fait beau ? Ici oui"],
  ["2024-11-29 20:14", "Maman", "Tu as oublié les 90 ans de ta grand-mère 😱😱🙏", { att: img("mem-mamie90-chaise-vide") }],
  ["2024-11-29 20:16", "Maman", "Elle a demandé où tu étais. J’ai dit au travail. J’ai menti pour toi 🙏"],
  ["2024-11-29 23:48", "me", "Je suis nul. Je l’appelle demain."],
  ["2025-07-15 12:40", "Maman", "Ici il fait beau 🙏"],
  ["2025-07-15 12:58", "me", "Ici il pleut depuis quatre jours."],
  ["2025-07-15 13:01", "Maman", "Mettez quand même de la crème 🙏"],
  ["2025-11-29 17:20", "Maman", "Elle est contente mon loulou 🙏 Elle demande comment on l’allume."],
  ["2026-03-14 0:00", "Maman", "Joyeux anniversaire mon loulou 🎂🙏 32 ans !!!"],
  ["2026-03-14 0:01", "Maman", "🎂🎂🎂", { big: true }],
  ["2026-03-14 9:12", "me", "Merci maman. Bisous.", { reactions: [{ emoji: "🙏", from: "Maman" }] }],
  ["2026-04-05 10:48", "Maman", "Ils sont cachés 🙏 Tu as 32 ans mais c’est la tradition", { att: img("mem-paques-oeufs") }],
  ["2026-10-17 18:30", "Maman", "J’arrête le bridge. La présidente m’a regardée comme si j’avais triché 😱🙏"],
  ["2026-10-17 18:41", "me", "Tu avais triché ?"],
  ["2026-10-17 18:43", "Maman", "Un peu 🙏"],
  ["Dim. 15:10", "Maman", "Mamie a sa tablette 🙏🙏 Elle écrit tout en majuscules, je sais pas l’enlever", { att: img("mem-tablette-mamie") }],
  ["Lun. 19:30", "Maman", "Tu as bien mangé ? 🙏"],
  ["Lun. 21:02", "me", "Oui maman. Des pâtes."],
  ["Lun. 21:04", "Maman", "Des pâtes c’est pas manger 😱"],
  ["Mar. 19:28", "Maman", "Tu as bien mangé ?"],
  ["Mer. 19:31", "Maman", "Je t’appelle 🙏"],
  ["Jeu. 19:30", "Maman", "Camille travaille ce soir je sais 🙏 Tu as bien mangé ?"],
  ["Jeu. 20:10", "me", "Pâtes au beurre. Biscotte me surveille."],
]);

const JOSETTE = conv("t-josette", "hjos", [
  ["Dim. 11:24", "Mamie Josette", "MAXIME COMMENT ON ENLEVE LES GRANDES LETTRES"],
  ["Lun. 10:05", "Mamie Josette", "BONJOUR MAXIME. IL PLEUT A ROUBAIX. BISOUS. MAMIE."],
  ["Lun. 12:35", "me", "Bonjour Mamie. Ici aussi. Bisous."],
  ["Mer. 16:12", "Mamie Josette", "TA MERE DIT QUE TU MANGES DES PATES. C EST BIEN LES PATES. BISOUS. MAMIE."],
  ["Jeu. 18:02", "Mamie Josette", "J AI ACHETE LES BOUGIES. UN 9 ET UN 2. BISOUS. MAMIE."],
  ["Jeu. 18:20", "me", "Parfait. Pas de feu d’artifice, Mamie."],
]);

const YANNICK = conv("t-yannick", "hyan", [
  ["2024-09-02 18:20", "Yannick", "Bienvenue dans l’immeuble ! Votre mère est déjà passée. Elle a laissé un gratin."],
  ["2024-09-02 18:31", "me", "Déjà ? On a emménagé hier."],
  ["2024-09-02 18:33", "Yannick", "Elle a demandé si vous mangiez bien."],
  ["2026-10-14 19:02", "Yannick", "Votre mère a déposé un gratin. Je l’ai mis au frais. Il fait la taille du frigo."],
  ["2026-10-14 19:40", "me", "Merci Yannick. Mangez-en, elle ne verra pas la différence."],
  ["2026-10-14 19:41", "Yannick", "Elle verra. Elle voit tout."],
]);

const MARTINE = conv("t-martine", "hmar", [
  ["2023-12-31 18:30", "Martine", "Maxime ce soir raclette à 20 h. Viens avec ta Camille. Jordan a acheté 3 kilos de fromage. Bises"],
  ["2023-12-31 18:42", "me", "On arrive ! Je ramène le dessert."],
  ["2025-08-23 17:05", "Martine", "Maxime, Jordan a réparé la box. Il a crié mon mot de passe dans toute la cuisine. Les voisins le connaissent maintenant. Bises"],
  ["2026-06-21 23:30", "Martine", "Maxime, c’est la onzième fois qu’il passe la même chanson. Les voisins ont appelé. Dis-lui. Bises"],
  ["2026-06-21 23:34", "me", "Je lui dis. Il ne m’écoutera pas."],
]);

const JB = conv("t-jb", "hjb", [
  ["2025-01-15 17:40", "JB", "Max, on se fait un quick call demain avant ton entretien ? C’est un sujet."],
  ["2025-01-15 17:52", "me", "Lequel ?"],
  ["2025-01-15 17:53", "JB", "Le sujet."],
  ["2026-01-21 18:02", "JB", "Demain, entretien annuel. Prends de la hauteur. Mais pas trop."],
  ["2026-07-03 9:15", "JB", "Max, petit point Synergie Estivale : tes congés de juillet, on va devoir les décaler. Dans l’intérêt du collectif. On en parle ASAP ?"],
  ["2026-07-03 9:31", "me", "Les décaler à quand ?"],
  ["2026-07-03 9:40", "JB", "C’est un sujet."],
  ["Lun. 9:20", "JB", "Max, ton badge ne passe plus ? On s’aligne avec Nadège ASAP."],
  ["Hier 17:40", "JB", "Max, passe me voir avant de partir stp. C’est un sujet."],
]);

const INES = conv("t-ines", "hines", [
  ["2024-10-03 22:15", "me", "Bonsoir Inès, c’est Max. Camille ne répond pas depuis trois heures, tout va bien ?"],
  ["2024-10-03 22:40", "Inès", "Bonsoir Max. Elle est en salle de déchoc. Tout va bien. Elle te rappelle."],
  ["2024-10-03 22:41", "me", "Merci !"],
]);

const EX = conv("t-ex", "hex", [
  ["2024-01-01 0:47", "Laura", "Bonne année toi 🙂"],
  ["2025-01-01 0:33", "Laura", "Bonne année toi 🙂"],
  ["2026-01-01 1:12", "Laura", "Bonne année toi 🙂"],
]);

const KEV = conv("t-kev", "hkev", [
  ["2026-08-29 18:10", "Kev", "Salut Max, créneau samedi 10 h ?"],
  ["2026-08-29 18:40", "me", "Ok pour samedi."],
  ["2026-10-02 18:05", "Kev", "Créneau samedi 10 h ?"],
  ["2026-11-19 9:02", "Kev", "Ça pousse ? Créneau samedi 10 h ?"],
]);

const BANK = conv("t-bank", "hbank", [
  ["2024-04-06 15:20", "CREDITNORD", "CREDITNORD : paiement de 180,00 EUR chez LE BON RECOIN accepté."],
  ["2025-06-07 16:02", "CREDITNORD", "CREDITNORD : virement reçu de 60,00 EUR (LE BON RECOIN)."],
  ["2026-10-05 8:02", "CREDITNORD", "CREDITNORD : prélèvement DEULE IMMO LOYER de 980,00 EUR effectué. Solde : 341,18 EUR."],
  ["2026-11-05 8:03", "CREDITNORD", "CREDITNORD : prélèvement DEULE IMMO LOYER de 980,00 EUR effectué. Solde : 262,73 EUR."],
  ["2026-11-14 16:02", "CREDITNORD", "CREDITNORD : votre code de sécurité est 718 402. Ne le communiquez à personne, pas même à votre conseiller."],
  ["Hier 11:02", "CREDITNORD", "CREDITNORD : paiement de 9,90 EUR chez DISCO ET PAILLETTES accepté."],
  ["Hier 12:31", "CREDITNORD", "CREDITNORD : paiement de 6,40 EUR chez LE SELF DE LA TOUR accepté."],
  ["Hier 16:05", "CREDITNORD", "CREDITNORD : votre compte est débiteur (−299,93 EUR). Pensez à l’alimenter."],
]);

const OP = conv("t-op", "hop", [
  ["2025-05-24 10:12", "Orangina", "Orangina Mobile : Bienvenue en Belgique ! Appels, SMS et Internet au tarif de votre forfait. Les frites restent au tarif belge."],
  ["2026-10-02 8:00", "Orangina", "Orangina Mobile : votre facture d’octobre (19,99 EUR) est disponible dans votre Espace Client."],
  ["2026-11-02 8:00", "Orangina", "Orangina Mobile : votre facture de novembre (19,99 EUR) est disponible dans votre Espace Client."],
  ["Mer. 22:41", "Orangina", "Orangina Mobile : vous avez consommé 80 % de votre enveloppe Internet de 100 Go. Astuce : écoutez les vocaux en accéléré."],
]);

const DOCTO = conv("t-docto", "hdoc", [
  ["2025-02-03 17:00", "Doctoliste", "Doctoliste : rappel de votre rendez-vous demain à 18 h 15 avec le Dr Vandamme, place du Marché."],
  ["Mer. 18:00", "Doctoliste", "Doctoliste : rappel de votre rendez-vous demain, jeudi 26 novembre à 14 h 30, avec le Dr El Yazidi (chirurgien-dentiste), rue Pasteur. Pour annuler : doctoliste.fr"],
]);

const WIZH = conv("t-wizh", "hwiz", [
  ["2026-10-10 20:12", "WIZH", "WIZH : commande WZ-88-47 confirmée (lampe en forme de chat). Livraison estimée : 7 à 12 jours."],
  ["2026-10-28 10:20", "WIZH", "WIZH : votre colis a quitté le pays d’origine. Il nous dira lequel."],
  ["Jeu. 7:31", "WIZH", "WIZH : votre colis est toujours en route. Il va bien. Merci de votre patience."],
]);

const UBAIR = conv("t-ubair", "hubr", [
  ["Lun. 20:03", "UBAIR EATS", "UBAIR EATS : Nadia récupère votre commande chez Friterie Chez Momo."],
  ["Lun. 20:22", "UBAIR EATS", "UBAIR EATS : Nadia est arrivée ! Elle vous attend en bas."],
  ["Hier 16:30", "UBAIR EATS", "UBAIR EATS : ce soir, −30 % sur tout. Même sur les frites de Momo."],
]);

const GARAGE = conv("t-garage", "hgar", [
  ["2024-02-12 9:40", "DEULE AUTO", "DEULE AUTO : votre devis (barillet et poignée porte AVD, Clio) est prêt : 340,00 EUR TTC. Valable 3 mois."],
  ["2026-02-10 9:58", "DEULE AUTO", "DEULE AUTO : votre devis est toujours valable. Comme votre serrure : non."],
]);

const VETO = conv("t-veto", "hvet", [
  ["2024-10-01 10:00", "4PATTES", "4PATTES : rappel du vaccin annuel de BISCOTTE. Prenez rendez-vous au 03 53 01 44 44."],
  ["2025-10-01 10:00", "4PATTES", "4PATTES : rappel du vaccin annuel de BISCOTTE. Prenez rendez-vous au 03 53 01 44 44."],
  ["2026-10-01 10:00", "4PATTES", "4PATTES : rappel du vaccin annuel de BISCOTTE. Prenez rendez-vous au 03 53 01 44 44."],
  ["2026-10-02 9:45", "4PATTES", "4PATTES : rendez-vous confirmé pour BISCOTTE, mardi 6 octobre à 18 h 15. Merci de prévoir une caisse de transport."],
]);

const PHARMA = conv("t-pharma", "hpha", [
  ["2026-10-21 11:02", "PHARMABEFFROI", "PHARMABEFFROI : votre commande est prête. À retirer sous 8 jours."],
  ["Jeu. 17:10", "PHARMABEFFROI", "PHARMABEFFROI : votre commande est prête. À retirer sous 8 jours."],
]);

const NUAGE = conv("t-nuage", "hnua", [
  ["2026-09-18 22:47", "Nuage+", "Votre code de vérification Nuage+ est : 384 916. Ne le partagez avec personne."],
  ["2026-11-01 9:00", "Nuage+", "Nuage+ : votre stockage est presque plein (49,7 Go sur 50 Go). Vos photos ne sont plus sauvegardées."],
]);

const HYPER = conv("t-hyper", "hhyp", [
  ["2026-11-18 11:00", "HYPERNORDIS", "HYPERNORDIS : cette semaine, le café en capsules −20 % ! STOP au 36 180"],
  ["Mer. 10:00", "HYPERNORDIS", "HYPERNORDIS : le Black Friday commence ! Jusqu’à −50 % sur le petit électroménager. STOP au 36 180"],
]);

const ARNAQUE = conv("t-arnaque", "harn", [
  ["Mar. 9:33", "+33 6 39 98 90 41", "Votre colis est bloqué au centre de tri. Réglez 1,99 € de frais de réexpédition : colis-suivi-fr.info"],
]);

// ————————————————————————————————— WHATSUP

const CAMILLE = conv("w-camille", "hcam", [
  ["2024-02-10 18:20", "Camille", "Tu as fait réparer la porte ?", { ref: "hcam-porte" }],
  ["2024-02-10 18:24", "me", "Elle est en mode portes ouvertes. Comme Synergex.", { replyTo: "hcam-porte" }],
  ["2024-02-14 2:31", "Camille", "Pause à 3 h. Cafèt. Tu viens ? (C’est romantique, il y a des néons)"],
  ["2024-02-14 9:12", "Camille", "Meilleure Saint-Valentin de ma vie. Il y avait du ketchup ❤️"],
  ["2024-03-14 8:02", "Camille", "30 ans. Ta Clio en a 13 et elle a l’air plus fatiguée que toi. De peu."],
  ["2024-03-18 7:40", "Camille", "Joyeux anniversaire de ta tachycardie ❤️ 52 cafés, une nuit de mars, et me voilà coincée avec toi."],
  ["2024-03-18 7:52", "me", "Meilleure décision médicale de ma vie.", { reactions: [{ emoji: "❤️", from: "Camille" }] }],
  ["2024-04-06 15:02", "me", "Regarde ce que j’ai trouvé.", { att: img("mem-capture-bonrecoin-achat") }],
  ["2024-04-06 15:03", "Camille", "180 € ???"],
  ["2024-04-06 15:03", "me", "C’est un investissement."],
  ["2024-04-06 15:04", "Camille", "Dans quoi ?"],
  ["2024-04-06 15:04", "me", "Dans moi."],
  ["2024-08-17 22:40", "Camille", "Merci d’avoir fait semblant de t’intéresser aux aiguillages ❤️"],
  ["2024-08-17 22:44", "me", "Je ne faisais pas semblant. Enfin, pas tout le temps."],
  ["2024-08-31 16:05", "Camille", "Gaëtan a monté le frigo presque seul. Il dit que c’est la tisane."],
  ["2024-08-31 16:09", "me", "Je rends la camionnette et j’arrive. Dis à Biscotte que le carton est à elle."],
  ["2024-09-14 19:32", "me", "Biscotte a vomi sur mon pull.", { att: img("mem-pull-avis") }],
  ["2024-09-14 19:33", "Camille", "C’est un avis."],
  ["2025-02-14 21:30", "Camille", "Bon appétit à vous deux ❤️ Ne lui donne pas de pâtes."],
  ["2025-02-14 21:34", "me", "Elle n’a pas parlé de la soirée.", { att: img("mem-valentin25-biscotte") }],
  ["2025-03-18 7:45", "Camille", "3 ans ❤️", { att: img("mem-ecg-gateau") }],
  ["2025-09-20 18:40", "Camille", "Il a pleuré de joie. En silence. Avec sa tisane."],
  ["2025-09-20 18:46", "me", "Dis-lui qu’il méritait le 2e."],
  ["2026-03-14 8:05", "Camille", "32 ans. Je t’aime même avec ta Clio."],
  ["2026-03-14 8:20", "me", "Elle a une boule à facettes maintenant. Elle a changé."],
  ["2026-03-18 7:41", "Camille", "4 ans ❤️ Combien de cafés aujourd’hui ?"],
  ["2026-03-18 7:58", "me", "47. Pour toi je descends à 46. ❤️"],
  ["2026-07-14 16:20", "Camille", "Il fait 34°. Ça va avec Biscotte ?"],
  ["2026-07-14 16:31", "me", "Elle a pris le pouvoir.", { att: img("mem-ete-pq") }],
  ["2026-10-10 20:15", "me", "J’ai commandé une rivale à Biscotte.", { att: img("mem-capture-wizh") }],
  ["2026-10-10 20:17", "Camille", "Elle va la détruire."],
  ["2026-10-10 20:18", "me", "C’est une lampe. Elle va l’éclairer."],
  ["2026-11-15 14:02", "Camille", "Elle le mérite.", {
    link: { url: "lebonrecoin.fr/annonce/arbre-a-chat-4-etages", site: "Le Bon Recoin", title: "Arbre à chat 4 étages – 15 €", desc: "Très bon état. Le chat n’en voulait pas." },
  }],
  ["2026-11-15 14:10", "me", "Elle a vomi sur le dernier."],
  ["2026-11-15 14:11", "Camille", "Elle le méritait aussi."],
  call("Lun. 21:12", "Camille", { dur: "2 min" }),
  ["Mer. 18:30", "Camille", "Tu peux racheter des croquettes ? SAUMON. Pas poulet."],
  ["Mer. 18:36", "me", "Saumon. Noté.", { edited: true }],
  call("Jeu. 19:41", "me", { dur: "4 min" }),
  ["Jeu. 19:46", "Camille", "J’y vais. Biscotte a mangé. Ne la crois pas."],
]);

const JOJO = conv("w-jojo", "hjo", [
  ["2024-01-01 0:02", "Jojo", "frérot t’as dormi pendant le décompte 😂 2024 commence sans toi", { att: img("mem-max-dort-reveillon") }],
  ["2024-01-01 0:03", "Jojo", "", { att: img("mem-raclette-martine") }],
  ["2024-01-01 11:40", "me", "Je me reposais les yeux."],
  ["2024-01-01 11:41", "Jojo", "Pendant 3 heures ???"],
  ["2024-03-16 23:50", "Jojo", "Joyeux 30 ans frérot 🕺 T’as perdu au laser game contre un gamin de 11 ans"],
  ["2024-03-17 10:05", "me", "Il trichait."],
  ["2024-06-21 17:10", "Jojo", "Frérot ce soir garage de ma mère, 100 % disco, ma mère fait des crêpes 🕺"],
  ["2024-07-08 10:15", "Jojo", "Merci frérot pour le tapis. Ma mère veut le mettre dans l’entrée.", { att: img("mem-jojo30-lan") }],
  ["2024-08-31 21:02", "Jojo", "Frérot j’ai plus de dos"],
  ["2025-01-01 0:01", "Jojo", "2 ans de suite frérot. Tradition.", { att: img("mem-raclette-2024") }],
  ["2025-06-07 14:30", "Jojo", "Frérot t’as perdu 120 balles sur un dragon."],
  ["2025-06-07 14:33", "me", "J’ai gagné une leçon."],
  ["2025-06-07 14:33", "Jojo", "Elle t’a coûté 120 balles."],
  ["2025-07-07 23:15", "Jojo", "Elle m’a dit que j’étais trop gentil. C’est un compliment ?"],
  ["2025-07-07 23:18", "me", "Non."],
  ["2025-07-07 23:19", "Jojo", "Frérot la femme parfaite existe. Je le sens."],
  ["2025-08-23 15:20", "Jojo", "J’ai remis la box de ma mère. Mot de passe : martine1966. Les vieux mettent toujours leur prénom et leur année, frérot. TOUJOURS."],
  ["2026-01-01 0:01", "Jojo", "2026 = L’ANNÉE DE LA FEMME PARFAITE. Note-le frérot."],
  ["2026-01-01 0:03", "me", "Noté."],
  ["2026-03-14 9:00", "Jojo", "Ta Clio est enfin disco frérot 🕺"],
  ["2026-06-21 23:58", "Jojo", "Onze fois frérot. Record."],
  ["2026-07-07 22:47", "Jojo", "Elle m’a demandé si je vivais encore chez ma mère. J’ai dit non. Ma mère a crié « JORDAN À TABLE »."],
  ["2026-09-05 13:10", "me", "5 €.", { att: img("mem-vinyle-disco") }],
  ["2026-09-05 13:12", "Jojo", "Frérot c’est le meilleur investissement de ta vie. Mieux que le dragon."],
  call("Mar. 19:10", "me", { dur: "3 min" }),
  // Bible §8.2 : Max ivre (23:05) et le message de 0:24, lu par Jojo à 6:12.
  ["Hier 23:05", "me", "elle a lair… grande"],
  ["0:24", "me", "jy vais. chez lui. tu viens ?"],
]);

const DISCO = conv("w-disco", "hdis", [
  sys("2026-11-12 10:00", "Kelly a créé le groupe « Synergie Disco Night 🕺 »"),
  sys("2026-11-12 10:00", "Kelly vous a ajouté"),
  ["2026-11-12 10:02", "Kelly", "Bienvenue à tous 🕺🕺 Vendredi 27, 20 h, Domaine de la Colombière. Tenue disco exigée sinon amende de 5 € 😂😂"],
  ["2026-11-12 10:05", "Steven", "Ravi de participer à ce moment fédérateur 🚀 #teambuilding"],
  ["2026-11-12 10:12", "Dédé", "Bonjour à tous. Le parking sera ouvert dès 19 h."],
  ["2026-11-20 16:40", "Kelly", undefined, {
    poll: { q: "Vous venez déguisés ? 😂", options: [{ label: "Oui 🕺", votes: 41, mine: true }, { label: "Tenue de bureau (amende 5 €)", votes: 12 }, { label: "Je ne viens pas", votes: 3 }] },
  }],
  sys("Hier 18:50", "Nadège a retiré Maxime Duroc"),
  sys("Hier 19:02", "Kelly a ajouté Maxime Duroc"),
  ["Hier 19:03", "Kelly", "Un afterwork sans Max c’est pas un afterwork 😂😂"],
  ["Hier 19:04", "Nadège", "Kelly."],
  ["Hier 19:04", "Kelly", "Quoi ? 😂"],
  ["Hier 20:58", "Patricia", "Le DJ demande s’il peut passer autre chose que du disco. La réponse est non."],
  ["Hier 23:20", "Thierry", "Qui a laissé un tablier « La Famiglia » dans les toilettes ?"],
  ["Hier 23:40", "Patricia", "J’ai perdu une chaussure compensée. Si vous la trouvez, elle s’appelle Ginette."],
  ["Hier 23:55", "Steven", "Live LinkedOut dans 5 min : « Danser, c’est manager son corps » 🚀", {
    reactions: [{ emoji: "😂", from: "Kelly" }, { emoji: "😂", from: "Patricia" }, { emoji: "😂", from: "Thierry" }],
  }],
]);

const SYNERGIES = conv("w-synergies", "hsyn", [
  sys("2026-09-07 9:30", "Kelly a créé le groupe « Les Synergiques 🔥 »"),
  sys("2026-09-07 9:30", "Kelly vous a ajouté"),
  ["2026-09-07 9:31", "Kelly", "Bienvenue au stagiaire 😂😂"],
  ["2026-09-07 9:33", "Steven", "Ravi de rejoindre cette aventure humaine 🚀 #onboarding"],
  ["2026-09-07 9:40", "me", "Bienvenue. La machine du 4e est en panne. C’est tout ce qu’il faut savoir."],
  ["2026-10-01 12:21", "Kelly", "Self : lasagnes ou poisson pané ? 😂"],
  ["2026-10-01 12:22", "Steven", "Lasagnes. On ne change pas une équipe qui gagne 🚀"],
  ["2026-10-01 12:24", "me", "Poisson pané. Je vis dangereusement."],
  ["2026-11-20 9:05", "Kelly", "Joyeux 9 ans de synergie Max 😂😂🎉"],
  ["2026-11-20 9:07", "me", "Toujours junior."],
  ["2026-11-20 9:08", "Steven", "Inspirant 🚀 #fidélité"],
  ["2026-11-20 9:09", "Kelly", undefined, { deleted: "them" }],
]);

const KELLY = conv("w-kelly", "hkel", [
  ["2023-11-20 9:15", "Kelly", "6 ans et toujours junior 😂😂"],
  ["2024-11-20 9:20", "Kelly", "7 ans 😂😂 on te met une plaque ?"],
  ["2025-11-20 8:58", "Kelly", "8 ans !! Je t’ai laissé un gobelet sur ton bureau 😂😂"],
  ["2025-11-20 9:10", "me", "Il est imprimé à mon chiffre. Tu me connais trop."],
  ["2026-01-09 15:40", "Kelly", "Le roi de la synergie 😂😂", { att: img("mem-galette-couronne") }],
  ["2026-10-14 15:12", "Kelly", "Max ta note de frais : « 47 cafés ». C’est pas une catégorie 😂"],
  ["2026-10-14 15:20", "me", "C’est une catégorie de vie."],
  ["2026-10-14 15:21", "Kelly", "Je mets « fournitures » 😂"],
  ["Hier 19:07", "Kelly", "Désolée pour la story 😂 (non)", { reactions: [{ emoji: "👎", from: "me" }] }],
]);

const STEVEN = conv("w-steven", "hste", [
  ["2026-09-07 18:00", "Steven", "Hello Max ! Steven, nouveau stagiaire Growth 🚀 Je peux te poser 3 questions sur ton parcours pour un post ?"],
  ["2026-09-07 18:31", "me", "Non."],
  ["2026-09-07 18:32", "Steven", "Top, je note « disponible » 🚀"],
  ["2026-10-02 9:00", "Steven", "Tu as vu ma demande LinkedOut ? 🚀"],
  ["2026-10-16 9:00", "Steven", "Tu as vu ma demande LinkedOut ? 🚀"],
  ["2026-11-03 9:00", "Steven", "Petite relance pour ma demande LinkedOut 🚀"],
  ["2026-11-13 12:15", "Steven", "Agree ? 🚀", {
    link: { url: "linkedout.pro/posts/steven-growth-2-mois", site: "LinkedOut", title: "5 choses que mon stage m’a apprises en 2 mois", desc: "Steven · Stagiaire Growth chez Synergex · 412 réactions" },
  }],
  ["Hier 23:46", "Steven", "Je t’ai identifié 🚀", {
    unread: true,
    link: { url: "linkedout.pro/posts/steven-growth-synergie", site: "LinkedOut", title: "Quand la synergie déraille : 5 leçons de leadership tirées de l’afterwork de ce soir", desc: "Steven · Stagiaire Growth chez Synergex" },
  }],
]);

const DANIELE = conv("w-daniele", "hdan", [
  ["2024-12-25 19:10", "Danièle", "Merci pour la journée Max. Biscotte a été très sage avec la locomotive. Presque. 🌷"],
  ["2024-12-25 19:25", "me", "Merci pour la cafetière. Je réduis. Un peu."],
  ["2025-05-21 9:00", "Danièle", "Bonjour Max. Merci de gâter ma fille pour ses 30 ans ❤️ Bruges, quelle bonne idée ! Prenez un parapluie."],
  ["2025-05-21 9:14", "me", "On en a pris deux. Il pleuvra quand même."],
  ["2026-05-25 10:05", "Danièle", "Merci pour la baie de Somme ❤️ Elle m’a envoyé les phoques !"],
]);

const RACHID = conv("w-rachid", "hrac", [
  ["2024-11-29 16:30", "Rachid", "Pot de départ à 18 h au 4e. Ramène des gobelets, t’as tous ceux de la boîte 😄"],
  ["2024-11-29 16:33", "me", "J’arrive. Je ramène aussi ma jalousie."],
  ["2024-11-30 10:00", "Rachid", "Merci pour hier. Je suis libre. LIBRE. 🌱"],
  ["2025-04-05 13:20", "Rachid", "Premier marché ce matin. J’ai vendu 14 poireaux. 14 personnes heureuses."],
  ["2025-10-09 19:02", "Rachid", "Toujours chez Synergex ?"],
  ["2025-10-09 19:30", "me", "Toujours. Je synergise."],
  ["2025-10-09 19:31", "Rachid", "Courage. La terre t’attend."],
  ["2026-11-20 18:15", "Rachid", "9 ans 😅 Tu veux des poireaux pour fêter ça ?"],
]);

const SEB = conv("w-seb", "hseb", [
  ["2023-09-14 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["2023-09-14 17:45", "me", "Chaud."],
  ["2023-09-15 9:10", "Seb", "T’es parti à la mi-temps."],
  ["2024-01-11 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["2024-05-16 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["2024-11-14 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["2025-03-06 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["2025-09-18 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["2026-02-05 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["2026-06-11 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["2026-11-12 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["2026-11-19 17:30", "Seb", "Max t’es chaud jeudi ?"],
  ["Jeu. 17:30", "Seb", "Max t’es chaud jeudi ?"],
]);

const FIVE = conv("w-five", "hfiv", [
  sys("2023-03-02 20:00", "Seb a créé le groupe « Five du jeudi ⚽ »"),
  sys("2023-03-02 20:00", "Seb vous a ajouté"),
  ["Jeu. 18:02", "Seb", "Ce soir 20 h, terrain 3. Qui ramène le ballon ?"],
  ["Jeu. 18:05", "Karim", "Moi. Le vrai, pas celui de la dernière fois."],
  ["Jeu. 22:15", "Seb", "5-3 pour nous. Max, on te garde dans le groupe par respect."],
  ["Jeu. 22:16", "Jérôme", "Par respect 🫡"],
]);

const DELATTRE = conv("w-delattre", "hdel", [
  sys("2022-09-10 12:00", "Camille vous a ajouté"),
  ["2024-12-25 12:40", "Danièle", "Joyeux Noël à tous mes enfants ❤️ et à Max", { att: img("mem-noel24-train-sapin") }],
  ["2024-12-25 21:30", "Gaëtan", "Merci pour la journée. La locomotive va bien. 🍵"],
  ["2024-12-25 21:35", "Francis", "Ok."],
  ["2025-09-20 17:50", "Gaëtan", "3e prix en catégorie HO. Merci à tous. Prochaine étape : le viaduc. 🍵", { att: img("mem-salon-train-prix") }],
  ["2025-09-20 17:52", "Danièle", "Bravo mon grand ❤️❤️"],
  ["2025-09-20 17:58", "Camille", "LE CHAMPION 🚂"],
  ["2025-09-20 18:02", "me", "Le 2e prix est un scandale."],
  ["2025-09-20 18:30", "Francis", "Bravo."],
  ["2026-05-21 8:30", "Danièle", "Bon anniversaire ma Camille ❤️ 31 ans !"],
  ["2026-05-21 8:41", "Camille", "Merci maman ❤️"],
  ["2026-05-21 9:15", "Gaëtan", "Bon anniversaire Camille. 🍵"],
  ["Lun. 8:00", "Francis", "Pluie jusqu’à dimanche."],
  ["Lun. 8:12", "Danièle", "Merci Francis 🌷"],
  ["Mer. 22:10", "Gaëtan", "Bonne nuit à tous 🍵"],
]);

const DUROC = conv("w-duroc", "hdur", [
  sys("2023-05-14 11:00", "Maman a créé le groupe « Famille Duroc 🙏 »"),
  sys("2023-05-14 11:00", "Maman vous a ajouté"),
  ["2024-12-24 18:00", "Maman", "Joyeux Noël à tous 🙏🎄 Que le Seigneur veille sur nos familles et sur nos gratins", { forwarded: 5 }],
  ["2024-12-24 18:20", "Tonton Fred", "Joyeux Noël. Le cadre vient ce soir ?"],
  ["2024-12-24 18:31", "me", "Le cadre vient."],
  ["2026-09-07 18:44", "Maman", "⚠️⚠️ TRANSFÉREZ À 10 PERSONNES ⚠️⚠️ À partir de lundi Facebouc devient payant sauf si vous copiez ce message", { forwarded: 5 }],
  ["2026-09-07 18:50", "me", "Maman c’est faux."],
  ["2026-09-07 18:51", "Maman", "On ne sait jamais 🙏"],
  ["2026-09-07 19:02", "Tonton Fred", "Je l’ai envoyé à 10 personnes. Au cas où."],
  sys("Dim. 11:30", "Maman a ajouté Mamie Josette"),
  ["Dim. 11:41", "Mamie Josette", "BONJOUR A TOUS. C EST MAMIE. BISOUS. MAMIE."],
  ["Dim. 11:45", "Tonton Fred", "Bienvenue au 21e siècle Maman 😂"],
  ["Dim. 11:46", "Maman", "C’est moi qui lui ai offert la tablette 🙏🙏"],
  ["Mer. 20:15", "Maman", "Dimanche 11 h chez Mamie pour ses 92 ans 🎂🙏 Chacun apporte quelque chose"],
  ["Mer. 20:21", "Tonton Fred", "Je fais le rôti."],
  ["Mer. 20:30", "me", "J’apporte les chaussons. Rien d’électrique."],
  ["Mer. 20:52", "Mamie Josette", "MERCI MAXIME. PAS DE ROBOT. BISOUS. MAMIE."],
  ["Mer. 21:05", "Maman", undefined, {
    poll: { q: "Le gâteau pour dimanche 🙏", options: [{ label: "Fraisier", votes: 1 }, { label: "Forêt-noire", votes: 1 }, { label: "Le cake de Mamie (il penche)", votes: 2, mine: true }] },
  }],
  ["Hier 12:10", "Maman", "N’oubliez pas dimanche 🙏"],
]);

const PROMO = conv("w-promo", "hpro", [
  sys("2017-06-30 18:00", "Baptiste a créé le groupe « Promo 2017 🍻 Les Légendes »"),
  sys("2017-06-30 18:00", "Baptiste vous a ajouté"),
  ["2025-04-12 23:40", "Hugo", "Envoyez une vidéo de Max qui danse"],
  ["2025-04-12 23:44", "me", "Table n° 9. Les Éternels Étudiants. Ils savent.", { att: img("mem-mariage-baptiste-carton") }],
  ["2025-04-13 11:02", "Baptiste", "Merci les légendes ❤️ Clémence dit que la table 9 a bu le bar."],
  ["2025-10-03 20:10", "Baptiste", "Les jumeaux ont 6 mois 🍼🍼 On se fait une bière ? (en 2029)"],
  ["2025-10-03 20:14", "Hugo", "Mettez-les sur la crypto dès maintenant"],
  ["2025-10-03 20:15", "Clémence", "Hugo non."],
  ["2026-03-14 9:12", "Baptiste", "Joyeux anniv Max 🍻"],
  ["2026-03-14 9:30", "me", "Merci. Toujours partant pour la bière de 2029."],
  ["2026-10-02 19:00", "Clémence", "10 ans de la promo l’an prochain !! On s’organise ? 🎉"],
  ["2026-10-02 19:01", "Clémence", undefined, {
    poll: { q: "Week-end des 10 ans", options: [{ label: "Juin 2027", votes: 9, mine: true }, { label: "Septembre 2027", votes: 3 }, { label: "Jamais, comme d’hab", votes: 5 }] },
  }],
  ["2026-10-02 21:47", "Hugo", undefined, {
    voice: { duration: "1:48", transcript: "Les gars, je vous parle depuis un rooftop, il fait 31 degrés. Pour les 10 ans, je vous propose un truc : on investit tous la cagnotte dans un jeton que je connais. Je dis ça, je dis rien. Enfin si, je le dis.", offline: true },
  }],
  ["2026-10-02 21:50", "Hugo", undefined, { deleted: "them" }],
  ["2026-10-02 21:52", "Baptiste", "Hugo. Non."],
]);

const VOISINS = conv("w-voisins", "hvoi", [
  sys("2024-09-03 19:00", "Mme Khelifi vous a ajouté"),
  ["2024-09-03 19:01", "Mme Khelifi", "Bienvenue au 32. Les poubelles jaunes, c’est le mardi."],
  ["2024-09-03 19:20", "me", "Merci ! Bien noté."],
  ["2025-03-09 10:20", "M. Vercruysse", "Il pleut dans ma salle de bain. Le 32, vous avez une fuite ?"],
  ["2025-03-09 10:31", "me", "Le plombier arrive. Il dit que c’est rien."],
  ["2026-11-12 8:40", "Mme Khelifi", "Qui a mis un gratin dans le local à vélos ?"],
  ["2026-11-12 8:52", "me", "Ma mère. Je m’en occupe."],
  ["2026-11-12 8:53", "Yannick", "Je confirme, c’est la maman du 32."],
]);

const NADEGE = conv("w-nadege", "hnad", [
  ["2026-01-21 14:12", "Nadège", "Ton entretien annuel est demain à 14 h. Prépare 3 réussites."],
  ["2026-01-21 14:20", "me", "Une suffit ?"],
  ["2026-01-21 14:21", "Nadège", "Non."],
]);

// ————————————————————————————————— Messagerie vocale, accueil, vocal de Jojo (env. 3)

const VOICE: MsgDef[] = [
  // Annonce d’accueil de Max (fichier media/out/audio/vm-annonce.m4a), fil technique hors listes.
  {
    kind: "msg", id: "vm-annonce", thread: "greeting", from: "me", at: "2019-09-03 20:14", notify: false,
    voice: { duration: "0:11", transcript: "Salut, c’est Max. Je suis sûrement en réunion de synergie transverse, ou alors je fais semblant. Laissez un message après le bip. Ou pas. Je suis pas votre père." },
  },
  // Vocal de Jojo (fichier b3-jo-voc1.m4a, 0:46), livré après « Bruno m’a fait des lasagnes » (env. 3).
  {
    kind: "msg", id: "b3-jo-voc1", thread: "w-jojo", from: "Jojo", at: "", notify: false,
    voice: { duration: "0:46", transcript: "Frérot. Je chuchote parce qu’elle dort encore. Enfin, il. Enfin, Bruno. Je sais plus. Mais c’est pas grave, frérot. L’amour, ça a pas de pronom. Il m’a fait des lasagnes. À sept heures du matin. Avec de la béchamel maison. Personne m’a jamais fait de béchamel, frérot. Même pas ma mère. Ma mère, elle fait des coquillettes. Il a des mains énormes. Genre, vraiment énormes. Ça m’a rassuré. Il a ouvert un pot de cornichons avec deux doigts. Et il danse trop bien. J’ai mal à des muscles que je savais pas que j’avais. J’ai un muscle dans le dos qui s’appelle, je crois, le regret. Camille m’a laissé un message, j’ai pas tout compris, y avait le mot police dedans. Si t’as besoin de mes talents, frérot, appelle-moi. Je suis à fond. Enfin, après les lasagnes." },
  },
  // Anciens messages de la messagerie (sans fichier : « lecture impossible »).
  {
    kind: "msg", id: "vm-veto", thread: "voicemail", from: "Véto Biscotte", at: "2026-10-12 9:31", notify: false,
    voice: { duration: "0:21", transcript: "Bonjour, clinique vétérinaire des 4 pattes. Nous vous appelons pour le vaccin annuel de Biscotte. Merci de nous rappeler pour fixer un rendez-vous. Bonne journée.", offline: true },
  },
  {
    kind: "msg", id: "vm-kev", thread: "voicemail", from: "Kev Barbier ✂️", at: "2026-10-02 18:03", notify: false,
    voice: { duration: "0:08", transcript: "Max, c’est Kev. Ça pousse, là. Rappelle-moi pour samedi.", offline: true },
  },
];

// ————————————————————————————————— GMAILLE

type MailRow = Omit<MailDef, "kind" | "notify"> & { notify?: MailDef["notify"] };
const mail = (m: MailRow): MailDef => ({ kind: "mail", notify: false, ...m }) as MailDef;
const foot = (text: string): MailBlock => ({ k: "small", text });

const MAILS: MailDef[] = [
  // ——— Principale : Synergex
  mail({
    id: "gm-rh-6ans", from: "Synergex – Ressources Humaines", fromAddr: "rh@synergex.biz", at: "2023-11-20 9:00", read: true, layout: "newsletter",
    subject: "Joyeux anniversaire d’entreprise, Maxime ! 🎉",
    body: ["6 ans de synergie. Merci pour votre engagement transverse."],
    brand: { name: "Synergex", color: "#0a3d91", fg: "#fff", mark: "SYNERGEX" },
    blocks: [
      { k: "hero", title: "6 ans de synergie 🎉", sub: "Maxime Duroc · Chargé de synergie transverse junior", bg: "linear-gradient(135deg,#0a3d91,#1f6feb)", fg: "#fff" },
      { k: "p", text: "Cher Maxime, toute l’équipe RH vous souhaite un joyeux anniversaire d’entreprise. Six ans à nos côtés, six ans au-delà du possible." },
      { k: "p", text: "Pour célébrer ce cap, un gobelet personnalisé vous attend au 4e étage." },
      { k: "btn", label: "Partager sur LinkedOut", color: "#0a3d91" },
      foot("Synergex · Tour Synergie, parvis de la Synergie, Valmont-sur-Deûle · Ensemble, au-delà du possible."),
    ],
  }),
  mail({
    id: "gm-rh-entretien24", from: "Synergex – Ressources Humaines", fromAddr: "rh@synergex.biz", at: "2024-01-18 17:30", read: true,
    subject: "Compte rendu de votre entretien annuel 2024",
    body: [
      "Bonjour Maxime,",
      "Vous trouverez ci-dessous la synthèse de votre entretien annuel avec Jean-Baptiste Hautecœur.",
      "Objectif 2024 : comprendre votre poste (reconduit).",
      "Point d’attention : participation aux Jeudis Synergie (0 sur 48).",
      "Merci de signer le compte rendu dans le portail RH avant vendredi.",
    ],
    signature: "Nadège · Ressources humaines · Synergex",
    files: [{ name: "CR_entretien_2024_Duroc.pdf", size: "208 Ko" }],
  }),
  mail({
    id: "gm-rh-entretien25", from: "Synergex – Ressources Humaines", fromAddr: "rh@synergex.biz", at: "2025-01-16 17:12", read: true,
    subject: "Compte rendu de votre entretien annuel 2025",
    body: ["Bonjour Maxime,", "Objectif 2025 : comprendre votre poste (reconduit).", "Commentaire du manager : « On a tous un rôle. Le tien, on le cherche. »", "Merci de signer le compte rendu dans le portail RH."],
    signature: "Nadège · Ressources humaines · Synergex",
    files: [{ name: "CR_entretien_2025_Duroc.pdf", size: "208 Ko" }],
  }),
  mail({
    id: "gm-rh-entretien26", from: "Synergex – Ressources Humaines", fromAddr: "rh@synergex.biz", at: "2026-01-22 17:45", read: true,
    subject: "Compte rendu de votre entretien annuel 2026",
    body: [
      "Bonjour Maxime,",
      "Point de vigilance : consommation de café (estimée à 47 gobelets par jour).",
      "Objectif 2026 : comprendre votre poste (reconduit).",
      "Merci de signer le compte rendu dans le portail RH.",
    ],
    signature: "Nadège · Ressources humaines · Synergex",
    files: [{ name: "CR_entretien_2026_Duroc.pdf", size: "215 Ko" }],
  }),
  mail({
    id: "gm-estivale", from: "Synergex – Direction", fromAddr: "direction@synergex.biz", at: "2026-07-03 9:00", read: true, layout: "newsletter",
    subject: "Plan Synergie Estivale : vos congés sont reportés dans l’intérêt du collectif",
    body: ["Dans le cadre du plan Synergie Estivale, les congés de juillet sont reportés dans l’intérêt du collectif."],
    brand: { name: "Synergex", color: "#0a3d91", fg: "#fff", mark: "SYNERGEX" },
    blocks: [
      { k: "hero", title: "Plan Synergie Estivale ☀️", sub: "Ensemble, cet été, restons ensemble.", bg: "linear-gradient(135deg,#f59e0b,#ef4444)", fg: "#fff" },
      { k: "p", text: "Chers collaborateurs, afin de garantir la continuité de nos synergies, les congés posés en juillet sont reportés à une date ultérieure, dans l’intérêt du collectif." },
      { k: "list", items: ["Le distributeur du 2e étage proposera des glaces le vendredi.", "Un atelier « Vacances intérieures » se tiendra chaque jeudi à 17 h.", "La climatisation du 4e reste en réflexion."] },
      { k: "quote", text: "On n’est pas là pour être bien, on est là pour être mieux.", from: "Philippe-Henri Vanderbeck, président" },
      foot("Synergex · Communication interne · Ne pas répondre à ce message."),
    ],
  }),
  mail({
    id: "gm-note-service", from: "Synergex – Communication", fromAddr: "communication@synergex.biz", at: "2026-11-05 10:12", read: true,
    subject: "Note de service : sollicitations de la presse",
    body: [
      "À l’attention de l’ensemble des collaborateurs,",
      "Suite à un article malveillant, merci de ne répondre à aucune sollicitation de la presse.",
      "Pour toute question : ne posez pas de question.",
    ],
    signature: "Direction de la communication · Synergex",
  }),
  mail({
    id: "gm-invitation", from: "Synergex Events", fromAddr: "events@synergex.biz", at: "2026-11-12 9:30", read: true, layout: "invite",
    subject: "Invitation : Synergie Disco Night 🕺 (présence obligatoire)",
    body: ["Vendredi 27 novembre, 20 h, Domaine de la Colombière. Tenue disco exigée. Merci de confirmer votre présence (obligatoire)."],
    brand: { name: "Synergex Events", color: "#1a0b2e", fg: "#ffd60a", mark: "SYNERGEX · EVENTS" },
    blocks: [
      { k: "hero", title: "Synergie Disco Night 🕺", sub: "L’afterwork de fin d’année", bg: "radial-gradient(circle at 30% 20%,#ffd60a 0,#ff2d95 35%,#3a0ca3 80%)", fg: "#fff" },
      { k: "event", title: "Synergie Disco Night", date: "Vendredi 27 novembre 2026", time: "20 h", place: "Domaine de la Colombière, route de la Colombière", rsvp: "oui" },
      { k: "p", text: "Tenue disco exigée. Buffet par un traiteur de la région. Merci de confirmer votre présence (obligatoire)." },
      foot("Vous avez répondu « Oui » le 12 novembre à 9 h 41."),
    ],
  }),
  mail({
    id: "gm-it-badge", from: "Support IT Synergex", fromAddr: "support-it@synergex.biz", at: "Lun. 9:02", read: true,
    subject: "RE: Mon badge ne marche plus [ticket 26-1147]",
    thread: [{ from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", at: "Lun. 8:20", body: ["Bonjour, mon badge ne passe plus au tourniquet, ni à l’ascenseur. Le bâtiment a-t-il un avis ?"] }],
    body: ["Bonjour,", "Après vérification, le comportement de votre badge est normal. Nous clôturons le ticket.", "Bonne journée."],
    signature: "Support IT · Synergex · « Avez-vous essayé de le redémarrer ? »",
  }),
  // ——— Principale : logement, voyages, achats
  mail({
    id: "gm-bail", from: "Agence Deûle Immo", fromAddr: "gestion@deule-immo.fr", at: "2024-08-26 14:05", read: true,
    subject: "Votre bail — Résidence du Beffroi, bât. B, apt 32",
    body: [
      "Madame Delattre, Monsieur Duroc,",
      "Veuillez trouver ci-joint votre bail signé ainsi que l’état des lieux d’entrée prévu le samedi 31 août à 9 h.",
      "Loyer : 980 € charges comprises, prélevé le 5 de chaque mois.",
    ],
    signature: "Agence Deûle Immo · Gestion locative",
    files: [{ name: "Bail_Beffroi_B32.pdf", size: "1,4 Mo" }, { name: "Etat_des_lieux_entree.pdf", size: "640 Ko" }],
  }),
  mail({
    id: "gm-avis-echeance", from: "Agence Deûle Immo", fromAddr: "gestion@deule-immo.fr", at: "Mer. 9:30", read: true,
    subject: "Avis d’échéance — décembre 2026",
    body: ["Madame, Monsieur,", "Votre avis d’échéance de décembre est disponible : 980,00 € charges comprises, prélevés le 5 décembre."],
    signature: "Agence Deûle Immo",
    files: [{ name: "Avis_echeance_12-2026.pdf", size: "96 Ko" }],
  }),
  mail({
    id: "gm-gardien", from: "Gardien Beffroi", fromAddr: "gardien@residence-beffroi.fr", at: "2026-11-16 18:20", read: true,
    subject: "Odeur dans le hall (suite et pas fin)",
    to: "residents-batb@residence-beffroi.fr",
    body: [
      "Bonsoir à tous,",
      "L’odeur du hall est toujours en cours d’identification. Piste actuelle : un gratin. Merci aux personnes concernées de se reconnaître.",
      "Rappel : l’ascenseur est révisé jeudi. Prévoyez vos mollets.",
    ],
    signature: "M. Ferreira, gardien",
  }),
  mail({
    id: "gm-gite", from: "Gîte Les Mouettes", fromAddr: "reservation@gite-les-mouettes.fr", at: "2024-05-02 19:40", read: true, layout: "receipt",
    subject: "Votre réservation à Wimereux est confirmée",
    body: ["Réservation confirmée : 3 nuits, du 9 au 12 mai 2024, 285 €."],
    brand: { name: "Gîte Les Mouettes", color: "#0e7490", fg: "#fff", mark: "Gîte Les Mouettes · Wimereux" },
    blocks: [
      { k: "hero", title: "À bientôt sur la Côte d’Opale 🌊", sub: "Réservation n° GLM-0905", bg: "linear-gradient(160deg,#0e7490,#64748b)", fg: "#fff" },
      { k: "kv", rows: [["Arrivée", "Jeudi 9 mai 2024, dès 16 h"], ["Départ", "Dimanche 12 mai 2024, avant 11 h"], ["Voyageurs", "2 adultes"]] },
      { k: "items", items: [{ emoji: "🏠", name: "Gîte « Vue mer » (3 nuits)", price: "255,00 €" }, { emoji: "🧺", name: "Linge de maison", price: "30,00 €" }], total: ["Total payé", "285,00 €"] },
      foot("La vue mer dépend de la météo. Le gîte décline toute responsabilité concernant la météo."),
    ],
  }),
  mail({
    id: "gm-camping", from: "Camping Les Galets d’Or", fromAddr: "contact@galets-dor.fr", at: "2024-07-10 11:15", read: true, layout: "receipt",
    subject: "Confirmation de séjour du 20 au 27 juillet",
    body: ["Votre emplacement est réservé : 7 nuits, 312 €."],
    brand: { name: "Les Galets d’Or", color: "#166534", fg: "#fff", mark: "⛺ Les Galets d’Or · Vallon" },
    blocks: [
      { k: "hero", title: "Votre séjour en Ardèche ☀️", sub: "Emplacement n° 47 · bord de rivière", bg: "linear-gradient(160deg,#166534,#65a30d)", fg: "#fff" },
      { k: "items", items: [{ emoji: "⛺", name: "Emplacement tente (7 nuits)", price: "266,00 €" }, { emoji: "🚗", name: "Véhicule", price: "21,00 €" }, { emoji: "🧾", name: "Taxe de séjour", price: "25,00 €" }], total: ["Total", "312,00 €"] },
      { k: "p", text: "Location de canoës à l’accueil. Pensez à protéger vos clés : la rivière n’en rend aucune." },
    ],
  }),
  mail({
    id: "gm-bruges", from: "Het Kleine Huis", fromAddr: "info@hetkleinehuis.be", at: "2025-05-10 21:30", read: true, layout: "receipt",
    subject: "Bevestiging / Confirmation : 24 mai 2025, 1 nuit",
    body: ["Merci pour votre réservation : 1 nuit, 189 €, petit-déjeuner inclus."],
    brand: { name: "Het Kleine Huis", color: "#7c2d12", fg: "#fff", mark: "Het Kleine Huis · Brugge" },
    blocks: [
      { k: "hero", title: "Welkom in Brugge", sub: "Une chambre pour deux, vue sur le canal", bg: "linear-gradient(160deg,#7c2d12,#a16207)", fg: "#fff" },
      { k: "kv", rows: [["Arrivée", "Samedi 24 mai 2025"], ["Départ", "Dimanche 25 mai 2025"], ["Petit-déjeuner", "Inclus (8 h – 10 h)"]] },
      { k: "items", items: [{ emoji: "🛏️", name: "Chambre double « Kanaal »", price: "189,00 €" }], total: ["Total", "189,00 €"] },
      foot("Parapluies disponibles à la réception."),
    ],
  }),
  mail({
    id: "gm-biarritz", from: "Locations Côte Basque", fromAddr: "reservations@locations-cotebasque.fr", at: "2025-06-20 10:00", read: true, layout: "receipt",
    subject: "Votre location à Biarritz du 12 au 19 juillet",
    body: ["Appartement T2, 7 nuits : 540 €."],
    brand: { name: "Locations Côte Basque", color: "#1d4ed8", fg: "#fff", mark: "Côte Basque · Locations" },
    blocks: [
      { k: "hero", title: "Biarritz vous attend ☀️", sub: "T2 à 300 m de la Grande Plage", bg: "linear-gradient(160deg,#1d4ed8,#38bdf8)", fg: "#fff" },
      { k: "items", items: [{ emoji: "🏖️", name: "Appartement T2 (7 nuits)", price: "490,00 €" }, { emoji: "🧹", name: "Ménage de fin de séjour", price: "50,00 €" }], total: ["Total", "540,00 €"] },
      foot("Ensoleillement moyen en juillet : excellent. (Statistique non contractuelle.)"),
    ],
  }),
  mail({
    id: "gm-ct", from: "Contrôle Technique du Nord", fromAddr: "rdv@ct-nord.fr", at: "2025-10-18 12:05", read: true, layout: "notif",
    subject: "Votre véhicule est valide jusqu’au 17/10/2027",
    body: ["Renault Clio, 187 412 km. Résultat : favorable, avec défaillances mineures."],
    brand: { name: "CT Nord", color: "#0f172a", fg: "#fff", mark: "CT NORD" },
    blocks: [
      { k: "card", initials: "CT", color: "#16a34a", title: "Contrôle favorable ✔", text: "Renault Clio grise · 187 412 km · valide jusqu’au 17/10/2027" },
      { k: "list", items: ["Serrure porte AVD : ne se verrouille pas (défaillance mineure)", "Usure des balais d’essuie-glace (défaillance mineure)"] },
      { k: "kv", rows: [["Montant réglé", "79,00 €"]] },
      foot("Procès-verbal disponible dans votre espace client."),
    ],
  }),
  mail({
    id: "gm-dragon-achat", from: "Le Bon Recoin", fromAddr: "no-reply@lebonrecoin.fr", at: "2024-04-06 15:21", read: true, layout: "receipt", labels: ["promotions"],
    subject: "Votre achat : « Carte rare dragon holographique, état parfait »",
    body: ["Paiement sécurisé de 180,00 € effectué."],
    brand: { name: "Le Bon Recoin", color: "#ea580c", fg: "#fff", mark: "le bon recoin" },
    blocks: [
      { k: "items", items: [{ emoji: "🐉", name: "Carte rare dragon holographique, état parfait", detail: "Remise en main propre", price: "180,00 €" }], total: ["Total payé", "180,00 €"] },
      { k: "p", text: "Pensez à laisser un avis au vendeur." },
      foot("Le Bon Recoin · Achetez, vendez, regrettez."),
    ],
  }),
  mail({
    id: "gm-dragon-vente", from: "Le Bon Recoin", fromAddr: "no-reply@lebonrecoin.fr", at: "2025-06-07 16:00", read: true, layout: "notif", labels: ["promotions"],
    subject: "Bonne nouvelle : votre annonce est vendue !",
    body: ["« Carte rare dragon holographique » vendue 60,00 €."],
    brand: { name: "Le Bon Recoin", color: "#ea580c", fg: "#fff", mark: "le bon recoin" },
    blocks: [
      { k: "card", initials: "🐉", color: "#ea580c", title: "VENDU — 60,00 €", text: "« Merci, je cherchais une bonne affaire. »" },
      { k: "p", text: "Le virement arrivera sous 2 à 3 jours ouvrés." },
    ],
  }),
  mail({
    id: "gm-wizh-cmd", from: "Wizh", fromAddr: "no-reply@wizh.shop", at: "2026-10-10 20:12", read: true, layout: "receipt",
    subject: "Merci pour votre commande !",
    body: ["Lampe en forme de chat (LED, 7 couleurs) : 12,99 €. Livraison estimée : 7 à 12 jours."],
    brand: { name: "Wizh", color: "#2fb7ec", fg: "#fff", mark: "wizh" },
    blocks: [
      { k: "hero", title: "Commande confirmée 🎉", sub: "Commande WZ-88-47", bg: "linear-gradient(135deg,#2fb7ec,#7c3aed)", fg: "#fff" },
      { k: "items", items: [{ emoji: "🐱", name: "Lampe en forme de chat (LED, 7 couleurs)", detail: "Couleur : roux", price: "12,99 €" }, { emoji: "🚚", name: "Livraison standard", price: "0,00 €" }], total: ["Total", "12,99 €"] },
      { k: "kv", rows: [["Livraison estimée", "7 à 12 jours"], ["Adresse", "27 rue des Tanneurs, apt 32, Valmont-sur-Deûle"]] },
      foot("Wizh · Les prix les plus bas, les délais les plus longs."),
    ],
  }),
  // ——— Principale : famille
  mail({
    id: "gm-brigitte-chaine", from: "Brigitte Duroc", fromAddr: "brigitte.duroc65@gmaille.fr", at: "2026-09-07 18:44", read: true,
    subject: "TR: TR: TR: TR: Faites tourner !!!",
    body: [
      "> > > > ⚠️⚠️ TRANSFÉREZ À 10 PERSONNES ⚠️⚠️",
      "> > > > À partir de lundi Facebouc devient payant sauf si vous copiez ce message sur votre mur.",
      "> > > > Ce n’est pas une blague, mon cousin travaille chez Facebouc.",
      "Je te l’envoie aussi par mail au cas où 🙏",
    ],
    signature: "Envoyé depuis ma tablette 🙏",
  }),
  mail({
    id: "gm-brigitte-tablette", from: "Brigitte Duroc", fromAddr: "brigitte.duroc65@gmaille.fr", at: "Dim. 15:12", read: true,
    subject: "La tablette de Mamie",
    body: ["Mon loulou je te l’envoie aussi par mail 🙏 Je sais pas si le message est parti.", "Elle écrit tout en majuscules. Elle dit que c’est plus poli."],
    att: img("mem-tablette-mamie"),
    signature: "Envoyé depuis ma tablette 🙏",
  }),
  mail({
    id: "gm-hugo", from: "Hugo Delcourt", fromAddr: "hugo@delcourt-capital.ae", at: "2025-11-12 22:03", read: true,
    subject: "Opportunité exclusive 🚀 (ne pas transférer)",
    to: "promo2017-legendes@gmaille.fr",
    body: [
      "Les légendes,",
      "Je vous présente un projet qui va changer vos vies : un jeton adossé à des palmiers. Je ne peux pas en dire plus.",
      "Ticket d’entrée : ce que vous voulez. Sortie : jamais, c’est le principe.",
      "Ne transférez pas ce mail, c’est réservé à la promo.",
    ],
    signature: "Hugo Delcourt · Delcourt Capital · Dubaï · Envoyé depuis un rooftop",
  }),
  mail({
    id: "gm-alumni", from: "Sup de Co Métropole Alumni", fromAddr: "alumni@supdeco-metropole.fr", at: "2026-10-02 18:00", read: true, layout: "newsletter", labels: ["promotions"],
    subject: "Promo 2017 : réservez la date de vos 10 ans 🎓",
    body: ["Il y a bientôt 10 ans, vous quittiez nos bancs. Retrouvons-nous !"],
    brand: { name: "Sup de Co Métropole", color: "#7f1d1d", fg: "#fde68a", mark: "SUP DE CO MÉTROPOLE · ALUMNI" },
    blocks: [
      { k: "hero", title: "Promo 2017 : 10 ans déjà 🎓", sub: "Soirée des anciens · juin 2027 · Lille", bg: "linear-gradient(135deg,#7f1d1d,#b45309)", fg: "#fff" },
      { k: "p", text: "Dress code : comme en 2017. Nous ne jugerons personne. Nous avons des photos." },
      { k: "btn", label: "Je réserve ma place", color: "#7f1d1d" },
      foot("Sup de Co Métropole · Réseau des anciens · Se désabonner"),
    ],
  }),
  mail({
    id: "gm-veto", from: "Clinique des 4 pattes", fromAddr: "accueil@clinique-4pattes.fr", at: "2026-10-01 10:00", read: true, layout: "notif",
    subject: "Rappel : vaccin annuel de Biscotte 🐈",
    body: ["Le vaccin annuel de Biscotte arrive à échéance. Prenez rendez-vous à la clinique."],
    brand: { name: "Clinique des 4 pattes", color: "#0f766e", fg: "#fff", mark: "🐾 Clinique des 4 pattes" },
    blocks: [
      { k: "card", initials: "🐈", color: "#ea580c", title: "Biscotte · chatte européenne rousse", text: "Vaccin annuel (typhus, coryza) à prévoir avant le 31 octobre." },
      { k: "btn", label: "Prendre rendez-vous", color: "#0f766e" },
      foot("18 rue Pasteur, Valmont-sur-Deûle · 03 53 01 44 44"),
    ],
  }),
  mail({
    id: "gm-doctoliste", from: "Doctoliste", fromAddr: "rappels@doctoliste.fr", at: "Mar. 18:00", read: true, layout: "notif",
    subject: "Rappel : rendez-vous jeudi 26 novembre avec le Dr El Yazidi",
    body: ["Jeudi 26 novembre à 14 h 30, Dr El Yazidi, chirurgien-dentiste, rue Pasteur."],
    brand: { name: "Doctoliste", color: "#0b5cad", fg: "#fff", mark: "Doctoliste" },
    blocks: [
      { k: "event", title: "Dr El Yazidi · chirurgien-dentiste", date: "Jeudi 26 novembre 2026", time: "14 h 30", place: "Rue Pasteur, Valmont-sur-Deûle" },
      { k: "p", text: "Pensez à votre carte Vitale et à votre attestation de mutuelle." },
      { k: "btn", label: "Gérer le rendez-vous", color: "#0b5cad" },
    ],
  }),
  mail({
    id: "gm-orangina", from: "Orangina Mobile", fromAddr: "facture@orangina-mobile.fr", at: "2026-11-02 8:00", read: true, layout: "receipt",
    subject: "Votre facture de novembre est disponible",
    body: ["Montant : 19,99 €, prélevé le 20 novembre."],
    brand: { name: "Orangina Mobile", color: "#f97316", fg: "#fff", mark: "orangina mobile" },
    blocks: [
      { k: "items", items: [{ name: "Forfait 100 Go", detail: "Du 1er au 30 novembre", price: "19,99 €" }, { name: "Option « Appels illimités vers Maman »", detail: "Offerte, vu l’usage", price: "0,00 €" }], total: ["Total TTC", "19,99 €"] },
      { k: "btn", label: "Voir ma facture", color: "#f97316" },
      foot("Orangina Mobile · Ligne 06 39 98 14 03"),
    ],
  }),
  mail({
    id: "gm-creditnord", from: "Crédit Nordique", fromAddr: "ne-pas-repondre@credit-nordique.fr", at: "2026-11-03 7:30", read: true, layout: "notif",
    subject: "Votre relevé d’octobre est disponible",
    body: ["Votre relevé de compte d’octobre 2026 est disponible dans votre espace client."],
    brand: { name: "Crédit Nordique", color: "#14532d", fg: "#fff", mark: "CRÉDIT NORDIQUE" },
    blocks: [
      { k: "p", text: "Votre relevé de compte d’octobre 2026 est disponible dans votre espace client." },
      { k: "btn", label: "Consulter mes relevés", color: "#14532d" },
      foot("Crédit Nordique ne vous demandera jamais vos codes par mail."),
    ],
  }),
  // ——— Promotions
  mail({
    id: "gm-spotifaille", from: "Spotifaille", fromAddr: "no-reply@spotifaille.com", at: "2025-12-03 18:00", read: true, layout: "newsletter",
    subject: "Votre année 2025 en musique 🎧",
    body: ["Votre titre n° 1 : « Bruit blanc pour open space », écouté 312 heures."],
    brand: { name: "Spotifaille", color: "#121212", fg: "#1ed760", mark: "Spotifaille" },
    blocks: [
      { k: "hero", title: "Votre année 2025", sub: "Vous êtes dans le top 1 % des auditeurs de bruit blanc.", bg: "linear-gradient(135deg,#1ed760,#191414)", fg: "#fff" },
      { k: "kv", rows: [["Titre n° 1", "Bruit blanc pour open space"], ["Heures d’écoute", "312"], ["Genre n° 1", "Ambiance bureau"], ["Pic d’écoute", "Le jeudi à 17 h"]] },
      { k: "btn", label: "Découvrir mon année", color: "#1ed760" },
    ],
  }),
  mail({
    id: "gm-hyper", from: "Hyper Nordis", fromAddr: "offres@hypernordis.fr", at: "Mer. 10:00", layout: "newsletter",
    subject: "Black Friday : jusqu’à −50 % 🛒",
    body: ["Jusqu’à −50 % sur le petit électroménager, et des capsules de café à prix doux."],
    brand: { name: "Hyper Nordis", color: "#b91c1c", fg: "#fff", mark: "HYPER NORDIS" },
    blocks: [
      { k: "hero", title: "BLACK FRIDAY", sub: "Jusqu’à −50 % jusqu’à dimanche", bg: "#111", fg: "#facc15" },
      { k: "items", items: [{ emoji: "☕", name: "Capsules « Intenso » × 100", price: "19,90 €" }, { emoji: "🍳", name: "Appareil à raclette 8 personnes", price: "34,90 €" }, { emoji: "🧦", name: "Chaussons « Doudou » (36 au 42)", price: "9,90 €" }] },
      { k: "btn", label: "J’en profite", color: "#b91c1c" },
      foot("Offres valables dans la limite des stocks. Se désabonner"),
    ],
  }),
  mail({
    id: "gm-ubair", from: "Ubair Eats", fromAddr: "recus@ubair-eats.fr", at: "Lun. 20:24", read: true, layout: "receipt",
    subject: "Votre commande chez Friterie Chez Momo",
    body: ["Total : 14,40 €. Merci d’avoir commandé avec Ubair Eats."],
    brand: { name: "Ubair Eats", color: "#000", fg: "#06c167", mark: "Ubair Eats" },
    blocks: [
      { k: "hero", title: "Merci, Max 🍟", sub: "Livré par Nadia à 20 h 22", bg: "#06c167", fg: "#000" },
      { k: "items", items: [{ emoji: "🌭", name: "Fricadelle", price: "2,90 €" }, { emoji: "🍟", name: "Grandes frites", price: "4,20 €" }, { emoji: "🧀", name: "Croquette au fromage", price: "2,40 €" }, { emoji: "🥫", name: "Sauces samouraï et américaine", price: "1,20 €" }, { emoji: "🛵", name: "Livraison et frais de service", price: "2,70 €" }, { emoji: "🙏", name: "Pourboire pour Nadia", price: "1,00 €" }], total: ["Total", "14,40 €"] },
      foot("Ubair Eats · Notez votre livreur"),
    ],
  }),
  mail({
    id: "gm-nuage", from: "Nuage+", fromAddr: "no-reply@nuage-plus.com", at: "2026-11-01 9:05", read: true, layout: "newsletter",
    subject: "Votre stockage Nuage+ est presque plein",
    body: ["49,7 Go utilisés sur 50 Go. Vos photos ne sont plus sauvegardées."],
    brand: { name: "Nuage+", color: "#f2f2f7", fg: "#0a84ff", mark: "☁︎ Nuage+" },
    blocks: [
      { k: "hero", title: "49,7 Go sur 50 Go", sub: "Vos photos et vidéos ne sont plus sauvegardées.", bg: "linear-gradient(135deg,#e0f2fe,#bfdbfe)", fg: "#0b2a4a" },
      { k: "kv", rows: [["Photos", "41,2 Go (dont 36 Go de chat)"], ["Messages", "6,1 Go"], ["Autres", "2,4 Go"]] },
      { k: "btn", label: "Passer à Nuage+ 200 Go (2,99 €/mois)", color: "#0a84ff" },
    ],
  }),
  mail({
    id: "gm-wizh-reco", from: "Wizh", fromAddr: "no-reply@wizh.shop", at: "Mar. 7:30", layout: "newsletter",
    subject: "Max, ces articles vont vous plaire 🛍️",
    body: ["Une deuxième lampe en forme de chat ? Un gobelet qui parle ? Tout est à −80 %."],
    brand: { name: "Wizh", color: "#2fb7ec", fg: "#fff", mark: "wizh" },
    blocks: [
      { k: "hero", title: "Sélectionné pour vous", sub: "D’après votre commande du 10 octobre", bg: "linear-gradient(135deg,#2fb7ec,#7c3aed)", fg: "#fff" },
      { k: "items", items: [{ emoji: "🐱", name: "Lampe en forme de chat (deuxième chat)", price: "11,49 €" }, { emoji: "🪩", name: "Boule à facettes pour rétroviseur", price: "2,99 €" }, { emoji: "☕", name: "Gobelet « Junior depuis toujours »", price: "4,20 €" }] },
      foot("Livraison estimée : un jour."),
    ],
  }),
  // ——— Réseaux sociaux
  mail({
    id: "gm-linkedout-invite", from: "LinkedOut", fromAddr: "invitations@linkedout.pro", at: "2026-09-07 18:05", read: true, layout: "notif",
    subject: "Steven vous invite à rejoindre son réseau",
    body: ["Steven, Stagiaire Growth chez Synergex, vous invite à rejoindre son réseau."],
    brand: { name: "LinkedOut", color: "#0a66c2", fg: "#fff", mark: "Linked Out" },
    blocks: [
      { k: "card", initials: "S", color: "#30d158", title: "Steven · Stagiaire Growth chez Synergex 🚀", text: "« Je souhaite vous ajouter à mon réseau pour créer de la valeur ensemble. »" },
      { k: "btn", label: "Accepter", color: "#0a66c2" },
      foot("Vous avez 1 invitation en attente depuis 82 jours."),
    ],
  }),
  mail({
    id: "gm-fb-souvenir", from: "Facebouc", fromAddr: "souvenirs@facebouc.fr", at: "2026-11-20 8:00", read: true, layout: "notif",
    subject: "Vos souvenirs : il y a 9 ans, vous rejoigniez Synergex",
    body: ["Il y a 9 ans, vous rejoigniez Synergex. Partagez ce souvenir avec vos amis."],
    brand: { name: "Facebouc", color: "#1877f2", fg: "#fff", mark: "facebouc" },
    blocks: [
      { k: "card", initials: "9", color: "#1877f2", title: "Il y a 9 ans aujourd’hui", text: "Max Duroc a commencé à travailler chez Synergex." },
      { k: "btn", label: "Partager ce souvenir", color: "#1877f2" },
    ],
  }),
  // ——— Envoyés
  mail({
    id: "gm-sent-mamie", box: "sent", from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", to: "josette.duroc1934@valmont-net.fr", at: "Dim. 10:40", read: true,
    subject: "RE: (sans objet)",
    body: ["MAMIE, POUR ENLEVER LES MAJUSCULES, APPUIE SUR LA FLÈCHE EN BAS À GAUCHE. BISOUS. MAX", "PS : OUI JE VIENS DIMANCHE."],
  }),
  mail({
    id: "gm-sent-it", box: "sent", from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", to: "support-it@synergex.biz", at: "Lun. 8:20", read: true,
    subject: "Mon badge ne marche plus",
    body: ["Bonjour,", "Mon badge ne passe plus au tourniquet, ni à l’ascenseur. Le bâtiment a-t-il un avis ?", "Max Duroc, 4e étage"],
  }),
  mail({
    id: "gm-sent-wizh", box: "sent", from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", to: "sav@wizh.shop", at: "2026-11-10 19:02", read: true,
    subject: "Où est ma lampe ? (relance n° 3)",
    body: ["Bonjour,", "Ma lampe en forme de chat est en route depuis un mois. Est-elle vivante ?", "Cordialement, Max Duroc"],
  }),
  mail({
    id: "gm-sent-agence", box: "sent", from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", to: "gestion@deule-immo.fr", at: "2025-03-09 10:45", read: true,
    subject: "Dégât des eaux, bât. B, apt 32",
    body: ["Bonjour,", "Fuite sous l’évier ce matin. Le voisin du dessous a de la pluie dans sa salle de bain. Le plombier passe aujourd’hui.", "Max Duroc"],
    files: [{ name: "IMG_fuite_evier.jpg", size: "2,1 Mo" }],
  }),
  mail({
    id: "gm-sent-candidature", box: "sent", from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", to: "contact@le-ptit-beffroi.fr", at: "2026-09-03 23:41", read: true,
    subject: "Candidature spontanée",
    body: ["Madame, Monsieur,", "J’ai 9 ans d’expérience en synergie transverse et je sais porter beaucoup de gobelets. Je pense que nous sommes faits pour travailler ensemble.", "Max Duroc"],
  }),
  // ——— Brouillons
  mail({
    id: "gm-draft-demission", box: "drafts", from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", to: "", at: "Mer. 23:52", read: true,
    subject: "Ma démission (version 14)",
    body: ["Monsieur,", "Je vous écris pour vous annoncer que je"],
  }),
  mail({
    id: "gm-draft-discours", box: "drafts", from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", to: "", at: "Jeu. 21:15", read: true,
    subject: "Discours pour les 92 ans de Mamie",
    body: ["Mamie,", "92 ans, c’est", "(trouver une blague sur le cake qui ne la vexe pas)"],
  }),
  mail({
    id: "gm-draft-resiliation", box: "drafts", from: "Max Duroc", fromAddr: "max.duroc@gmaille.fr", to: "resiliation@orangina-mobile.fr", at: "2026-10-02 8:15", read: true,
    subject: "Résiliation",
    body: ["Madame, Monsieur,", "Je souhaite"],
  }),
  // ——— Corbeille
  mail({
    id: "gm-trash-gain", box: "trash", from: "Service Clients", fromAddr: "gagnant@promo-jphone.win", at: "2026-11-19 3:12", read: true,
    subject: "Félicitations ! Vous avez gagné un jPhone 17 Pro 🎁",
    body: ["Vous êtes notre 1 000 000e visiteur. Réglez seulement 1,99 € de frais de port."],
  }),
  mail({
    id: "gm-trash-notaire", box: "trash", from: "Me Herbert Vonstein", fromAddr: "vonstein.notaire@swiss-heritage.biz", at: "2026-10-21 4:05", read: true,
    subject: "Héritage en attente : 4,7 millions d’euros",
    body: ["Cher bénéficiaire, un parent éloigné vous lègue 4,7 millions d’euros. Merci de m’envoyer vos coordonnées bancaires."],
  }),
  mail({
    id: "gm-trash-inside", box: "trash", from: "Synergex Inside", fromAddr: "inside@synergex.biz", at: "2026-09-15 9:00", read: true,
    subject: "Synergex Inside · septembre : la rentrée au-delà du possible",
    body: ["Ce mois-ci : bienvenue aux stagiaires, retour sur le séminaire « Être mieux », et le menu du self."],
  }),
  // ——— Spam
  mail({
    id: "gm-spam-orangina", box: "spam", from: "Orangina Mobile", fromAddr: "securite@orang1na-mobile.com", at: "Jeu. 11:20",
    subject: "Échec de paiement : mettez à jour votre carte",
    body: ["Votre dernier paiement a échoué. Votre ligne sera suspendue sous 24 h. Mettez à jour votre moyen de paiement."],
  }),
  mail({
    id: "gm-spam-colis", box: "spam", from: "Suivi Colis", fromAddr: "notification@colis-suivi-fr.info", at: "Mar. 9:35",
    subject: "Votre colis est en attente de livraison",
    body: ["Des frais de réexpédition de 1,99 € sont nécessaires pour livrer votre colis."],
  }),
];

// ————————————————————————————————— Pendant la partie (bible §8.6), tous en `at: ""`

const LIVE: MsgDef[] = [
  { kind: "msg", id: "lv-martine-1", thread: "t-martine", from: "Martine", at: "", text: "Max c’est Martine. Jordan est avec toi ? Il est pas rentré et il a pris la perruque du grenier. Bises" },
  { kind: "msg", id: "lv-jb-1", thread: "t-jb", from: "JB", at: "", text: "Max, sans rancune pour hier. Enfin si, un peu. Tu peux rendre la plante lundi ?" },
  { kind: "msg", id: "lv-daniele-1", thread: "w-daniele", from: "Danièle", at: "", notify: false, text: "Max, Camille m’a dit… C’est une erreur, n’est-ce pas ? Je prie pour toi." },
  { kind: "msg", id: "lv-rachid-1", thread: "w-rachid", from: "Rachid", at: "", text: "J’ai vu ton nom passer. Si t’as besoin d’un avocat, j’ai un cousin. Il fait des divorces." },
  { kind: "msg", id: "lv-duroc-1", thread: "w-duroc", from: "Tonton Fred", at: "", notify: false, text: "C’est notre cadre dans La Voix de Valmont ??" },
  { kind: "msg", id: "lv-duroc-2", thread: "w-duroc", from: "Maman", at: "", notify: false, text: "IL EST INNOCENT 🙏🙏🙏 Il a un avocat. Un Maître." },
  { kind: "msg", id: "lv-duroc-3", thread: "w-duroc", from: "Mamie Josette", at: "", notify: false, text: "QUI EST A LA TELE ? BISOUS. MAMIE." },
  { kind: "msg", id: "lv-promo-1", thread: "w-promo", from: "Baptiste", at: "", notify: false, text: "C’est notre Max dans La Voix de Valmont ??" },
  { kind: "msg", id: "lv-promo-2", thread: "w-promo", from: "Hugo", at: "", notify: false, text: "Il a toujours été intense en soirée" },
  { kind: "msg", id: "lv-martine-2", thread: "t-martine", from: "Martine", at: "", text: "Il m’a appelée, il est chez une certaine Bruna. Tu la connais ? Bises" },
  { kind: "msg", id: "lv-seb-1", thread: "w-seb", from: "Seb", at: "", text: "Max t’es chaud jeudi ? (Ah. Bon courage.)" },
  // Fin (épilogue) : silencieux.
  { kind: "msg", id: "lv-jb-fin", thread: "t-jb", from: "JB", at: "", notify: false, text: "Max, Synergex souhaiterait te réintégrer. On en parle lundi ? C’est un sujet." },
  { kind: "msg", id: "lv-promo-fin", thread: "w-promo", from: "Baptiste", at: "", notify: false, text: "LIBÉRÉ 🍾 On fête ça à la bière de 2029. Avancée à 2027." },
  { kind: "msg", id: "lv-kelly-fin", thread: "w-kelly", from: "Kelly", at: "", notify: false, text: "MAX EST LIBRE 😂😂😂 Je le savais (non) 😂" },
  { kind: "msg", id: "lv-steven-fin", thread: "w-steven", from: "Steven", at: "", notify: false, text: "Je prépare un post « 5 leçons de l’innocence ». Je peux te taguer ? 🚀" },
  { kind: "msg", id: "lv-martine-fin", thread: "t-martine", from: "Martine", at: "", notify: false, text: "Maxime ! Jordan dit que tu es libre. Raclette dimanche prochain. Bises" },
  { kind: "msg", id: "lv-daniele-fin", thread: "w-daniele", from: "Danièle", at: "", notify: false, text: "Je savais que c’était une erreur ❤️ Prends soin de toi, Max. 🌷" },
];

const LIVE_MAILS: MailDef[] = [
  mail({
    id: "lv-mail-dsi", from: "Synergex – DSI", fromAddr: "dsi@synergex.biz", at: "",
    subject: "Désactivation de votre compte",
    body: ["Bonjour,", "Votre compte a été désactivé. Votre plante verte aussi.", "Cordialement,"],
    signature: "Direction des systèmes d’information · Synergex",
  }),
  mail({
    id: "lv-mail-wizh", from: "Wizh", fromAddr: "no-reply@wizh.shop", at: "", layout: "notif",
    subject: "Votre colis a changé de pays 🌍",
    body: ["Votre lampe a changé de pays. Elle va bien."],
    brand: { name: "Wizh", color: "#2fb7ec", fg: "#fff", mark: "wizh" },
    blocks: [
      { k: "card", initials: "🐱", color: "#2fb7ec", title: "Lampe en forme de chat", text: "Votre lampe a changé de pays. Elle va bien." },
      { k: "btn", label: "Suivre mon colis", color: "#2fb7ec" },
    ],
  }),
];

const HISTORY: MsgDef[] = [
  ...MAMAN, ...JOSETTE, ...YANNICK, ...MARTINE, ...JB, ...INES, ...EX, ...KEV, ...BANK, ...OP, ...DOCTO, ...WIZH, ...UBAIR,
  ...GARAGE, ...VETO, ...PHARMA, ...NUAGE, ...HYPER, ...ARNAQUE,
  ...CAMILLE, ...JOJO, ...DISCO, ...SYNERGIES, ...KELLY, ...STEVEN, ...DANIELE, ...RACHID, ...SEB, ...FIVE, ...DELATTRE, ...DUROC,
  ...PROMO, ...VOISINS, ...NADEGE,
];

export const ITEMS: ItemDef[] = [...HISTORY, ...VOICE, ...MAILS, ...LIVE, ...LIVE_MAILS];

export const BASE: string[] = [
  ...HISTORY.map((m) => m.id),
  ...VOICE.filter((m) => m.at !== "").map((m) => m.id),
  ...MAILS.map((m) => m.id),
];

const silent = (ids: string[]) => ({ deliver: ids, silent: true });

// Une bannière non liée à l’enquête toutes les deux minutes au plus ; les groupes en
// sourdine et la famille restent silencieux (pastille seulement). Délais en secondes de
// fiction, comme dans events.ts.
export const STEPS: Record<string, Step[]> = {
  "env:1": [
    { delay: 60, effects: [{ deliver: ["lv-martine-1"] }] },
    { delay: 200, effects: [{ deliver: ["lv-jb-1"] }] },
    { delay: 300, effects: [silent(["lv-mail-dsi"])] },
  ],
  "env:2": [
    { delay: 120, effects: [silent(["lv-daniele-1"])] },
    { delay: 200, effects: [silent(["lv-duroc-1"])] },
    { delay: 215, effects: [silent(["lv-duroc-2"])] },
    { delay: 240, effects: [silent(["lv-duroc-3"])] },
    { delay: 280, effects: [{ deliver: ["lv-rachid-1"] }] },
  ],
  "env:3": [
    { delay: 90, effects: [silent(["lv-promo-1"])] },
    { delay: 105, effects: [silent(["lv-promo-2"])] },
    { delay: 150, effects: [silent(["b3-jo-voc1"])] },
    { delay: 200, effects: [{ deliver: ["lv-martine-2"] }] },
  ],
  "env:4": [
    { delay: 30, effects: [silent(["lv-mail-wizh"])] },
    { delay: 160, effects: [{ deliver: ["lv-seb-1"] }] },
  ],
  accused: [
    { delay: 31, effects: [silent(["lv-jb-fin", "lv-promo-fin", "lv-kelly-fin", "lv-steven-fin", "lv-martine-fin", "lv-daniele-fin"])] },
  ],
};
