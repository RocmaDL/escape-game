// Horloge de la fiction, partagée par le serveur et le navigateur.
//
// La partie se joue le samedi 28 novembre 2026. Au lancement, l’horloge affiche 7:02,
// puis elle avance d’une minute de fiction par minute réelle. Le serveur peut la faire
// sauter (audience : 9:00, accélérée ; fin : 10:00) en ajoutant un « saut » à la liste
// `clock` de l’état. Règle : aucun `new Date()` n’est affiché dans la fiction, tout passe
// par `fictionMinutes()` (heure du jeu) et `fmtClock()` (affichage « H:MM »).

/** Heure affichée au lancement de la partie (minutes depuis minuit) : 7:02. */
export const CLOCK_START_MIN = 7 * 60 + 2;

/** Un saut d’horloge : à partir de `at` (instant serveur, ms), l’heure vaut `min` et avance de `rate` minutes de fiction par minute réelle. */
export interface ClockJump {
  at: number;
  min: number;
  rate: number;
}

/** Minutes de fiction écoulées depuis minuit le samedi 28 novembre, à l’instant serveur `t`. */
export function fictionMinutes(startedAt: number | null, clock: readonly ClockJump[] | null | undefined, t: number): number {
  let jump: ClockJump | null = null;
  for (const j of clock ?? []) if (j.at <= t && (!jump || j.at >= jump.at)) jump = j;
  if (jump) return jump.min + Math.floor(((t - jump.at) / 60000) * jump.rate);
  const elapsed = startedAt ? Math.max(0, Math.floor((t - startedAt) / 60000)) : 0;
  return CLOCK_START_MIN + elapsed;
}

/** « 7:02 », « 21:10 » (heures sans zéro devant, comme la barre d’état d’iOS en français). */
export function fmtClock(min: number): string {
  const m = ((Math.floor(min) % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

/**
 * Batterie du téléphone de Max : 1 % au lancement [Document], puis un vieux chargeur
 * oublié sur la prise de la cellule (+1 point toutes les 75 s). Au premier saut d’horloge
 * (audience, deux heures plus tard), elle est pleine.
 */
export function batteryLevel(startedAt: number | null, clock: readonly ClockJump[] | null | undefined, t: number): number {
  if (!startedAt) return 1;
  if ((clock ?? []).some((j) => j.at <= t)) return 100;
  return Math.min(100, 1 + Math.floor((t - startedAt) / 75000));
}

/** Durée de l’audience en accéléré : 9:00 → 9:52 en 26 s (2 minutes de fiction par seconde). */
export const TRIAL_CLOCK = { min: 9 * 60, rate: 120 } as const;
/** Heure affichée à la fin de l’audience, puis l’horloge reprend son pas normal. */
export const END_CLOCK_MIN = 10 * 60;
