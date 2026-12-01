import "server-only";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Groupe « Applis perso » (phase 2) : Galerie et souvenirs, Notes, Calendrier, Santé,
// Météo, Réglages, Wallette, Horloge, Rappels… (docs/audit/03-perso.md §3 et §4, bible §7).
// Mêmes exports que les autres groupes : ITEMS, BASE (livrés en silence au déverrouillage),
// STEPS (étapes ajoutées aux déclencheurs d’events.ts).
// Interdits : rien d’horodaté entre 0:30 et 7:00 pour Max (bible §10.1, audit 03 §0).

export const ITEMS: ItemDef[] = [];

export const BASE: string[] = [];

export const STEPS: Record<string, Step[]> = {};
