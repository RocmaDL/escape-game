import "server-only";
import * as comms from "./comms";
import * as media from "./media";
import * as messaging from "./messaging";
import * as night from "./night";
import * as perso from "./perso";
import * as social from "./social";
import * as social2 from "./social2";
import * as system from "./system";

// Groupes de contenu : chacun exporte ITEMS, BASE (livrés en silence au déverrouillage) et
// STEPS (étapes ajoutées aux déclencheurs d’events.ts). Les groupes de la phase 2 (comms,
// perso, social2, night) sont vides au départ ; un agent par groupe, un fichier par agent.
const GROUPS = [messaging, social, system, media, comms, perso, social2, night];
export const EXTRA_ITEMS = GROUPS.flatMap((g) => g.ITEMS);
export const EXTRA_BASE = GROUPS.flatMap((g) => g.BASE);
export const EXTRA_STEPS = GROUPS.map((g) => g.STEPS);

export { INITIAL_BADGES, NIGHT_NOTIFS } from "./night";
export { WA_STATUS } from "./messaging";
