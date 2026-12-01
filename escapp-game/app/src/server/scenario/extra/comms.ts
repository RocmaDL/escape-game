import "server-only";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Groupe « Communication » (phase 2) : historique des fils Messages et WhatsUp, journal
// d’appels, messagerie, mails (docs/audit/02-communication.md §6, bible §5 à §8).
// Mêmes exports que les autres groupes : ITEMS (définitions), BASE (livrés en silence au
// déverrouillage), STEPS (étapes ajoutées aux déclencheurs d’events.ts).
// Dates : format de shared/fiction-date.ts (« 2024-09-01 15:42 » pour un souvenir ancien).
// Contacts : l’annuaire unique est ../contacts.ts.

export const ITEMS: ItemDef[] = [];

export const BASE: string[] = [];

export const STEPS: Record<string, Step[]> = {};
