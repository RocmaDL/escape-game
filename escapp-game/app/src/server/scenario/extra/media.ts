import "server-only";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Contenu ajouté par le groupe « media ». Voir le brief des agents.
export const ITEMS: ItemDef[] = [];
/** Éléments livrés au déverrouillage du téléphone (silencieusement). */
export const BASE: string[] = [];
/** Étapes ajoutées à des déclencheurs existants (« unlock », « env:3 », « flag:videoHacked »…). */
export const STEPS: Record<string, Step[]> = {};
