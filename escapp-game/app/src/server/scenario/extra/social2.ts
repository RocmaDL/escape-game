import "server-only";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Groupe « Réseaux sociaux et web », suite (phase 2) : fil Instagrim et Facebouc, stories,
// articles et historique du Navigateur, lieux de Mapz (docs/audit/04-social-web.md, bible §6.3).
// Mêmes exports que les autres groupes : ITEMS, BASE (livrés en silence au déverrouillage),
// STEPS (étapes ajoutées aux déclencheurs d’events.ts).
// Verrous d’énigmes : voir 04-social-web.md §3 (rien sur @labestia, Enzo, 212 bd Foch avant l’heure).

export const ITEMS: ItemDef[] = [];

export const BASE: string[] = [];

export const STEPS: Record<string, Step[]> = {};
