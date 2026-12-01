// Compare les captures du document (dossier passé en argument) à la référence
// story/.baseline, segment par segment (ImageMagick).
// Usage : node scripts/story-compare.mjs <dossier-captures> [--promote]
//   Les captures doivent s’appeler seg-00.jpg, seg-01.jpg…
//   Affiche en JSON les segments modifiés. --promote copie les captures dans la référence.
import { execFileSync } from "node:child_process";
import { copyFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const ref = join(racine, "story", ".baseline");
const nouveau = process.argv[2];
const promouvoir = process.argv.includes("--promote");
if (!nouveau) {
  console.error("Usage : node scripts/story-compare.mjs <dossier-captures> [--promote]");
  process.exit(2);
}
const SEUIL = 150; // pixels différents tolérés (curseur, barre de défilement, compression)

const noms = (d) => readdirSync(d).filter((f) => /^seg-\d+\.jpg$/.test(f)).sort();
const attendus = noms(ref);
const recus = noms(nouveau);

const diff = (a, b) => {
  try {
    execFileSync("magick", ["compare", "-metric", "AE", "-fuzz", "8%", a, b, "null:"], { stdio: ["ignore", "ignore", "pipe"] });
    return 0;
  } catch (e) {
    const n = parseInt(String(e.stderr || "").trim().split(/\s+/)[0], 10);
    return Number.isNaN(n) ? Infinity : n;
  }
};

const modifies = [];
for (const f of attendus) {
  if (!recus.includes(f)) { modifies.push({ fichier: f, raison: "capture absente" }); continue; }
  const n = diff(join(ref, f), join(nouveau, f));
  if (n > SEUIL) modifies.push({ fichier: f, pixelsDifferents: n });
}
// Segment en plus : ignoré s’il est identique à la capture précédente (fin du document atteinte)
const nouveaux = recus.filter((f) => !attendus.includes(f));
for (const f of nouveaux) {
  const i = recus.indexOf(f);
  const precedent = recus[i - 1];
  if (precedent && diff(join(nouveau, precedent), join(nouveau, f)) <= SEUIL) continue;
  modifies.push({ fichier: f, raison: "segment nouveau (le document s’est allongé)" });
}

console.log(JSON.stringify({ inchange: modifies.length === 0, segmentsModifies: modifies }, null, 1));
if (promouvoir) {
  for (const f of recus) copyFileSync(join(nouveau, f), join(ref, f));
  console.error(`Référence mise à jour (${recus.length} captures).`);
}
