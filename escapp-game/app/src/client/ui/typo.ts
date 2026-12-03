// Typographie française des textes de la fiction, appliquée au rendu (audit 01, SYS-11).
//
//   typo("Il est 7 h 02 : réveille-toi !")  →  « 7 h 02 » insécable, espace fine avant « : » et « ! »
//
// - espace fine insécable (U+202F) avant ; ! ? et :, et à l’intérieur des guillemets « » ;
// - espace insécable (U+00A0) dans « 7 h 02 », « 14 mars », « 1 % », « 12 € », « n° 4 » ;
// - espace fine insécable entre les milliers (« 23 000 »).
// Rien ne change dans les heures (« 7:02 »), les adresses web ou les smileys « :) ».
// La fonction est idempotente : on peut l’appliquer deux fois sans dégât.

const NNBSP = " ";
const NBSP = " ";
const MOIS = "janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|janv\\.|févr\\.|avr\\.|juil\\.|sept\\.|oct\\.|nov\\.|déc\\.";

const RULES: [RegExp, string][] = [
  // Ponctuation haute : l’espace ordinaire (ou insécable) devient une espace fine insécable.
  [/[  ]+([;!?])/g, `${NNBSP}$1`],
  // Deux-points précédé d’une espace (jamais « 7:02 » ni « https: »).
  [/[  ]+:(?=\s|$)/g, `${NNBSP}:`],
  // Guillemets français.
  [/«[   ]*/g, `«${NNBSP}`],
  [/[   ]*»/g, `${NNBSP}»`],
  // Heures écrites en toutes lettres : « 7 h 02 », « 23 h ».
  [/(\d) h (\d{2})\b/g, `$1${NBSP}h${NBSP}$2`],
  [/(\d) h\b/g, `$1${NBSP}h`],
  // Dates : « 14 mars », « 1er janvier ».
  [new RegExp(`(\\d{1,2}(?:er)?) (${MOIS})`, "g"), `$1${NBSP}$2`],
  // Unités et symboles.
  [/(\d) (%|€|km|kg|min|ans?|mois|jours?)(?=[\s.,;:!?)»]|$)/g, `$1${NBSP}$2`],
  [/\b(n°|N°|no) (\d)/g, `$1${NBSP}$2`],
  // Milliers : « 23 000 », « 4 812 » (pas les numéros de téléphone, groupés par deux).
  [/(\d) (\d{3})(?!\d)/g, `$1${NNBSP}$2`],
  // Trait d’union insécable devant une fin de mot courte : « week‑end » ne laisse pas « end. » seul.
  [/(\p{L})-(\p{L}{1,3})(?!\p{L})/gu, "$1\u2011$2"],
];

/** Applique la typographie française à un texte de la fiction. */
export function typo(s: string): string;
export function typo(s: string | undefined | null): string | undefined;
export function typo(s: string | undefined | null): string | undefined {
  if (!s) return s ?? undefined;
  let out = s;
  for (const [re, rep] of RULES) out = out.replace(re, rep);
  return out;
}
