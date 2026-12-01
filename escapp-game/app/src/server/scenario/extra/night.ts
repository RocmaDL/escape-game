import "server-only";
import type { AppId, NightNotif } from "@/shared/types";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Groupe « Nuit et système » (phase 2, lot 8 de l’audit 01) : historique des notifications
// de la veille et de la nuit (section « Plus tôt » du centre de notifications, SYS-50),
// pastilles « vécues » de l’accueil (SYS-32), notifications d’ambiance pendant la partie
// (audit 01 §3.2, bible §8.6). Mêmes exports que les autres groupes (ITEMS, BASE, STEPS),
// plus NIGHT_NOTIFS et INITIAL_BADGES, servis par projection.ts.
//
// Public, sans aucun secret. Règles de la bible (§8.2, §10.1) :
//   - rien entre 23 h et 2 h 30, sauf les trois notifications système que la bible autorise
//     (batterie à 10 % à 23:20, à 5 % à 0:24, mode économie à 1:20) ;
//   - rien qui date une action de Max entre 0:31 et 7:00 (une notification reçue n’est pas
//     une action : le téléphone reste allumé à 1 % jusqu’au matin, bible §8.3) ;
//   - ni « Magnolias », ni « Foch », ni « Bestia », ni Gaëtan, ni Julie.
// Les fils de messagerie de la bible §8.6 (Martine, JB, Danièle, Rachid, promo 2017, Seb) vivent
// dans le groupe « Communication » (comms.ts), qui déclare les fils ; ici, seulement le système,
// les applis de décor et deux mails sans fil.

/** Mails livrés pendant la partie (bible §8.6). [Proposition] pour le texte exact. */
export const ITEMS: ItemDef[] = [
  {
    kind: "mail", id: "mail-dsi-compte", from: "Synergex – DSI", fromAddr: "dsi@synergex.biz", at: "",
    subject: "Désactivation de votre compte",
    body: [
      "Bonjour Maxime,",
      "Conformément à la procédure de départ, votre compte a été désactivé ce matin à 7:00. Votre plante verte aussi.",
      "Votre badge, votre ordinateur portable et votre mug « N° 1 de la synergie » sont à restituer à l’accueil, aux heures d’ouverture.",
      "Ce message est envoyé automatiquement. Merci de ne pas y répondre (personne ne le lira).",
    ],
    signature: "La DSI · Tour Synergie, 2e étage",
    notify: { app: "gmaille", title: "Synergex – DSI", body: "Désactivation de votre compte" },
  },
  {
    kind: "mail", id: "mail-wizh-pays", from: "Wizh", fromAddr: "no-reply@wizh.shop", at: "",
    subject: "Votre colis a changé de pays",
    body: [
      "Bonne nouvelle ! Votre lampe en forme de chat a changé de pays.",
      "Elle va bien.",
      "Prochaine étape : un autre pays. Merci de votre patience (jour 48).",
    ],
  },
];

export const BASE: string[] = [];

/** Notification « système » (sans élément livré). `silent` : centre de notifications seulement. */
const note = (app: AppId | "systeme", title: string, body: string, link: string, silent = true) => ({ notify: { app, title, body, link, silent } });

// Vie du téléphone pendant la partie : au plus une bannière qui n’a rien à voir avec l’enquête,
// le reste en silence (centre de notifications). Délais en secondes, multipliés par AFW_TIME_SCALE.
export const STEPS: Record<string, Step[]> = {
  unlock: [
    { delay: 50, effects: [note("meteo", "Météo · Valmont-sur-Deûle", "Pluie jusqu’à 11 h. Minimales 6°, maximales 11°.", "#/meteo")] },
  ],
  "env:1": [
    // Bible §8.6 : la version de la police, sans la cause de la mort (elle attend l’enveloppe 2).
    { delay: 180, effects: [note("lavoix", "La Voix de Valmont", "🔴 Mort du PDG de Synergex : un salarié licencié la veille placé en garde à vue. « L’affaire est pliée », assure le commandant Morel.", "#/lavoix", false)] },
    { delay: 300, effects: [{ deliver: ["mail-dsi-compte"] }] },
    { delay: 420, effects: [note("linkedout", "LinkedOut", "Votre profil a été consulté 41 fois cette nuit. Découvrez par qui.", "#/linkedout")] },
  ],
  "env:2": [
    { delay: 290, effects: [note("hiboulingo", "Hiboulingo", "🦉 Ta série est à 0 jour. Une petite leçon d’espagnol pour repartir ?", "#/hiboulingo", false)] },
  ],
  "env:3": [
    { delay: 200, effects: [note("trains", "Trains du Nord", "Valmont-sur-Deûle ⇄ Lille : trafic perturbé ce week-end (travaux). Des cars de remplacement sont prévus.", "#/trains")] },
    { delay: 260, effects: [note("spotifaille", "Spotifaille", "Ton récap de la semaine est prêt : « Synergie (remix) », 23 écoutes.", "#/spotifaille")] },
  ],
  "env:4": [
    { delay: 110, effects: [{ deliver: ["mail-wizh-pays"], silent: true }] },
    { delay: 170, effects: [note("jstore", "jStore", "9 mises à jour disponibles.", "#/jstore")] },
  ],
  "env:5": [
    { delay: 120, effects: [note("doctoliste", "Doctoliste", "Rappel : pensez à prendre votre prochain rendez-vous avec le Dr El Yazidi.", "#/doctoliste")] },
  ],
};

/**
 * Notifications d’avant la partie, toujours dans le centre de notifications (section « Plus
 * tôt ») : Max ne les a pas effacées. Dates au format de shared/fiction-date.ts. Les
 * notifications de l’écran verrouillé (world.ts, LOCK_NOTIFS) s’y ajoutent côté client.
 * [Proposition] pour chaque texte ; heures recoupées avec la bible §1.2 et §8.
 */
export const NIGHT_NOTIFS: NightNotif[] = [
  // Jeudi 26 (bible §1.2 : dentiste à 14:30, Doctoliste fait écho à la note « Dentiste »).
  { id: "nn-dentiste", app: "doctoliste", title: "Doctoliste", body: "Rappel : rendez-vous aujourd’hui à 14:30 avec le Dr El Yazidi, chirurgien-dentiste.", at: "Jeu. 9:00", link: "#/doctoliste" },
  // Vendredi 27, la journée (bible §8.1).
  { id: "nn-self", app: "creditnord", title: "Crédit Nordique", body: "Paiement par carte de 6,40 € chez LE SELF DE LA TOUR.", at: "Hier 12:31", link: "#/creditnord" },
  { id: "nn-tchims", app: "tchims", title: "Tchims", body: "Votre session a expiré. Votre compte a été désactivé par l’administrateur.", at: "Hier 18:49", link: "#/tchims" },
  { id: "nn-hibou", app: "hiboulingo", title: "Hiboulingo", body: "🦉 C’est l’heure de ta leçon d’espagnol. ¿Dónde está la sinergia?", at: "Hier 20:02", link: "#/hiboulingo" },
  { id: "nn-spoti", app: "spotifaille", title: "Spotifaille", body: "Jojo le Boss a ajouté 14 titres à « Afterwork 🔥 ».", at: "Hier 20:40", link: "#/spotifaille" },
  { id: "nn-maj", app: "reglages", title: "Mise à jour logicielle", body: "jOS 18.2 peut être installé cette nuit. Branchez votre jPhone et connectez-le au Wi-Fi.", at: "Hier 21:58", link: "#/reglages" },
  { id: "nn-ubair", app: "ubaireats", title: "Ubair Eats", body: "Une petite faim après la soirée ? −20 % sur les frites jusqu’à minuit 🍟", at: "Hier 22:05", link: "#/ubaireats" },
  // La nuit : seulement les trois notifications système que la bible autorise (§8.2).
  { id: "nn-batt-10", app: "systeme", title: "Batterie faible", body: "10 % de batterie restante.", at: "Hier 23:20" },
  { id: "nn-batt-5", app: "systeme", title: "Batterie faible", body: "5 % de batterie restante.", at: "0:24" },
  { id: "nn-eco", app: "systeme", title: "Mode économie d’énergie", body: "Activé. 1 % de batterie restante : certaines fonctions sont limitées.", at: "1:20" },
  // Le matin (bible §8.2, 6:12 → 6:58).
  { id: "nn-vm-jojo", app: "telephone", title: "Messagerie vocale", body: "Nouveau message de Jojo le Boss.", at: "6:12", link: "#/telephone" },
  { id: "nn-meteo", app: "meteo", title: "Météo · Valmont-sur-Deûle", body: "Pluie attendue jusqu’à 11 h. Prenez un parapluie.", at: "6:30", link: "#/meteo" },
  { id: "nn-fb", app: "facebouc", title: "Facebouc", body: "Brigitte Duroc vous a identifié dans une publication.", at: "6:31", link: "#/facebouc" },
  { id: "nn-vm-maman", app: "telephone", title: "Messagerie vocale", body: "2 nouveaux messages de Maman 🙏.", at: "6:57", link: "#/telephone" },
];

/**
 * Pastilles au déverrouillage (SYS-32), ajoutées aux compteurs de l’accueil : ce qui s’est
 * accumulé avant la partie et que le calcul du client ne voit pas (il ne compte que ce qui
 * arrive après le déverrouillage). Téléphone : 14 appels de Maman, Jojo à 6:41, Camille à 2:14.
 * Messages : les 3 SMS de Maman (6:51 → 6:58). WhatsUp : Camille à 2:14, Jojo à 6:40.
 */
export const INITIAL_BADGES: Partial<Record<AppId, number>> = {
  telephone: 16,
  messages: 3,
  whatsup: 2,
  gmaille: 2847,
  instagrim: 9,
  facebouc: 4,
  jstore: 9,
  linkedout: 3,
  hiboulingo: 1,
  candycrouche: 1,
};
