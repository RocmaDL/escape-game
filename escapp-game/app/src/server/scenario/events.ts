import "server-only";
import type { AppId } from "@/shared/types";
import { EXTRA_BASE, EXTRA_STEPS } from "./extra";

// Moteur d’événements : les déclencheurs sont des faits du jeu (téléphone déverrouillé,
// enveloppe ouverte, drapeau levé), chaque étape a un délai en secondes (multiplié par
// AFW_TIME_SCALE) et une liste d’effets. Ce sont des données, pas du code.

export type Effect =
  /** `silent` : aucune notification ; `quiet` : centre de notifications seulement, sans bannière ni son. */
  | { deliver: string[]; silent?: boolean; quiet?: boolean }
  | { openEnvelope: number }
  | { flag: string }
  /** Notification sans élément livré ; `silent` : centre de notifications seulement, sans bannière. */
  | { notify: { app: AppId | "systeme"; title: string; body: string; link: string; silent?: boolean } }
  | { incomingCall: string }
  | { end: true };

export interface Step {
  delay: number;
  effects: Effect[];
}

export const BASE_CONTENT = [
  "mam-0", "mam-1", "mam-2", "mam-3",
  "cam-0", "cam-1", "cam-2", "cam-3", "cam-4", "cam-5",
  "jo-0", "jo-1", "jo-2", "jo-3", "jo-4", "jo-5",
  "disco-0", "disco-1", "disco-2", "disco-3",
  "syn-0", "syn-1",
  "mail-licenciement", "mail-newsletter", "mail-wish",
  "story-fou", "story-buffet", "story-parking", "story-depart",
  "fb-maman", "fb-synergex", "fb-golf", "fb-pigeon",
  "art-rodeo",
  "ph-selfie", "ph-bruno", "ph-biscotte-1", "ph-biscotte-2", "ph-flyer", "ph-mamie", "vid-dance",
  "note-resolutions", "note-courses", "health", "wifi", "gps",
  ...EXTRA_BASE,
];

export const TRIGGERS: Record<string, Step[]> = {
  unlock: [
    { delay: 0, effects: [{ deliver: ["av-0", ...BASE_CONTENT], silent: true }] },
    { delay: 2, effects: [{ deliver: ["av-1"] }] },
    { delay: 4, effects: [{ openEnvelope: 1 }] },
  ],
  "env:1": [
    { delay: 3, effects: [{ deliver: ["mail-av-env1"] }] },
    { delay: 22, effects: [{ deliver: ["req-env2"] }] },
    { delay: 45, effects: [{ deliver: ["cam-env1"] }] },
    { delay: 95, effects: [{ deliver: ["jo-env1"] }] },
    { delay: 150, effects: [{ deliver: ["syn-env1-a", "syn-env1-b", "syn-env1-c"] }] },
    {
      delay: 260,
      // SYS-54 : un rappel vient de l’appli Rappels (titre = le rappel, comme iOS).
      effects: [{ notify: { app: "rappels", title: "Anniversaire de Mamie Josette 🎂", body: "Demain, 11:00 à Roubaix. NE PAS OUBLIER CETTE ANNÉE.", link: "#/rappels" } }],
    },
  ],
  "env:2": [
    { delay: 0, effects: [{ deliver: ["av-env2-a"] }] },
    { delay: 3, effects: [{ deliver: ["mail-av-env2"] }] },
    { delay: 25, effects: [{ deliver: ["av-env2-b"] }] },
    { delay: 45, effects: [{ deliver: ["cam-env2"] }] },
    { delay: 60, effects: [{ deliver: ["req-env3"] }] },
    { delay: 100, effects: [{ deliver: ["mam-env2-a"] }] },
    { delay: 130, effects: [{ deliver: ["mam-env2-b"] }] },
    { delay: 160, effects: [{ incomingCall: "maman" }] },
    { delay: 200, effects: [{ deliver: ["kel-env2"] }] },
    { delay: 230, effects: [{ deliver: ["art-horoscope"] }] },
  ],
  "env:3": [
    { delay: 0, effects: [{ deliver: ["av-env3-a"] }] },
    { delay: 3, effects: [{ deliver: ["mail-av-env3"] }] },
    { delay: 30, effects: [{ deliver: ["fb-gerard"] }] },
    { delay: 60, effects: [{ deliver: ["art-batte"] }] },
    { delay: 75, effects: [{ deliver: ["cam-env3"] }] },
    { delay: 110, effects: [{ deliver: ["av-env3-b"] }] },
    { delay: 140, effects: [{ deliver: ["jo-env3"] }] },
    { delay: 165, effects: [{ deliver: ["jo-env3-b"] }] },
  ],
  "flag:videoHacked": [
    { delay: 2, effects: [{ deliver: ["jo-video"] }] },
    { delay: 28, effects: [{ deliver: ["req-env4"] }] },
  ],
  "env:4": [
    { delay: 0, effects: [{ deliver: ["av-env4-a"] }] },
    { delay: 10, effects: [{ deliver: ["ph-jm-1", "ph-jm-2", "vid-rec22"], silent: true }, { deliver: ["jo-album"] }, { flag: "albumSynced" }] },
    { delay: 35, effects: [{ deliver: ["mam-env4-a"] }] },
    { delay: 45, effects: [{ deliver: ["mam-env4-b"] }] },
    { delay: 65, effects: [{ deliver: ["req-env5"] }] },
    { delay: 85, effects: [{ deliver: ["cam-env4"] }] },
    { delay: 125, effects: [{ deliver: ["spam-env4"] }] },
  ],
  "env:5": [
    { delay: 0, effects: [{ deliver: ["av-env5-a"] }] },
    { delay: 20, effects: [{ deliver: ["disco-dede", "disco-dede-2", "disco-dede-3"] }] },
    { delay: 40, effects: [{ incomingCall: "jojo" }] },
    { delay: 65, effects: [{ deliver: ["cam-env5"] }] },
    { delay: 100, effects: [{ deliver: ["av-env5-b"] }] },
    { delay: 160, effects: [{ deliver: ["av-env5-c"] }] },
  ],
  "env:6": [
    { delay: 1, effects: [{ deliver: ["jo-env6"] }] },
    { delay: 7, effects: [{ deliver: ["ph-mariage"], silent: true }, { deliver: ["jo-env6-b"] }] },
    { delay: 20, effects: [{ deliver: ["av-env6-a", "mail-av-env6"] }] },
    { delay: 45, effects: [{ deliver: ["cam-env6"] }] },
    { delay: 70, effects: [{ deliver: ["gae-env6"] }] },
    { delay: 90, effects: [{ deliver: ["av-env6-b"] }, { flag: "depositionReady" }] },
  ],
  // L’horloge saute à 9:00 à 1 s puis file à 2 min de fiction par seconde (shared/clock.ts) :
  // chaque délai tombe sur l’heure écrite dans le SMS (9:00, 9:12, 9:25, 9:31, 9:40, 9:52).
  accused: [
    { delay: 1, effects: [{ deliver: ["trial-1"] }] },
    { delay: 7, effects: [{ deliver: ["trial-2"] }] },
    { delay: 13.5, effects: [{ deliver: ["trial-3"] }] },
    { delay: 16.5, effects: [{ deliver: ["trial-4"] }] },
    { delay: 21, effects: [{ deliver: ["trial-5"] }] },
    { delay: 27, effects: [{ deliver: ["trial-6"] }] },
    { delay: 31, effects: [{ deliver: ["art-final", "cam-fin", "jo-fin", "mam-fin"], silent: true }, { end: true }] },
  ],
};

// Étapes ajoutées par les fichiers extra/ (fusionnées dans les déclencheurs).
// Les ajouts de décor (phase 2 : vie du téléphone, réseaux, mails, livreurs…) arrivent en silence :
// centre de notifications et pastilles, sans bannière ni son. Seul le scénario d’origine sonne,
// sinon la partie sature de notifications et les vrais indices s’y perdent.
const quiet = (e: Effect): Effect =>
  "deliver" in e ? (e.silent ? e : { ...e, quiet: true }) : "notify" in e ? { notify: { ...e.notify, silent: true } } : e;
for (const steps of EXTRA_STEPS)
  for (const [k, v] of Object.entries(steps)) TRIGGERS[k] = [...(TRIGGERS[k] ?? []), ...v.map((st) => ({ ...st, effects: st.effects.map(quiet) }))];

/** Les délais du procès ne sont pas accélérés : la scène doit se lire. */
export const UNSCALED_TRIGGERS = new Set(["accused", "unlock"]);
