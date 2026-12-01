// Normalisation tolérante des codes : casse, accents, espaces, tirets et ponctuation.
// « gz 777-lb », « GZ777LB » et « Gz-777-Lb » donnent la même clé.

export function normalizeCode(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/Œ/g, "OE")
    .replace(/Æ/g, "AE")
    .replace(/[^A-Z0-9]/g, "");
}

/** Variante pour les adresses : abréviations courantes et ville facultative. */
export function normalizeAddress(raw: string): string {
  let s = " " + raw
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ") + " ";
  s = s
    .replace(/ BD /g, " BOULEVARD ")
    .replace(/ BLD /g, " BOULEVARD ")
    .replace(/ BOUL /g, " BOULEVARD ")
    .replace(/ AV /g, " AVENUE ")
    .replace(/ MARECHAL /g, " ")
    .replace(/ MAL /g, " ")
    .replace(/ VALMONT( SUR DEULE)? /g, " ")
    .replace(/ \d{5} /g, " ");
  return s.replace(/[^A-Z0-9]/g, "");
}

export function normalizeTime(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.length === 3) return "0" + digits;
  return digits;
}

export function clampText(raw: string, max: number): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, max);
}

/** Ajoute les espaces insécables de la typographie française (avant ; : ! ? » et après «). */
export function frTypo(text: string): string {
  return text
    .replace(/ ([;:!?»])/g, " $1")
    .replace(/« /g, "« ");
}
