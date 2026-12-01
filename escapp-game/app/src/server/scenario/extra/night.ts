import "server-only";
import type { AppId, NightNotif } from "@/shared/types";
import type { ItemDef } from "../content";
import type { Step } from "../events";

// Groupe « Nuit et système » (phase 2, lot 8 de l’audit 01) : historique des notifications
// de la veille et de la nuit (section « Plus tôt » du centre de notifications, SYS-50),
// pastilles « vécues » de l’accueil (SYS-32), notifications d’ambiance pendant la partie.
// Mêmes exports que les autres groupes (ITEMS, BASE, STEPS), plus NIGHT_NOTIFS et
// INITIAL_BADGES, servis par projection.ts (state.nightNotifs, state.initialBadges).
// Public, sans aucun secret : aucune heure entre 23 h et 2 h 30 qui touche à Max.

export const ITEMS: ItemDef[] = [];

export const BASE: string[] = [];

export const STEPS: Record<string, Step[]> = {};

/** Notifications d’avant la partie (dates : shared/fiction-date.ts, ex. « Hier 17:45 »). */
export const NIGHT_NOTIFS: NightNotif[] = [];

/** Pastilles au déverrouillage, ajoutées aux compteurs de l’accueil (ex. { gmaille: 2847 }). */
export const INITIAL_BADGES: Partial<Record<AppId, number>> = {};
