// Contrôle des médias (audit 05, §7.3).
// Usage : node media/src/images/check.mjs [--no-sheet] [--out DIR]
//  1. Croise les ids référencés par le scénario (media:, poster:) avec les fichiers de media/out/ :
//     ids sans fichier (bloquant), fichiers jamais référencés (orphelins ou variantes pas encore branchées).
//  2. Produit la planche de contrôle : chaque image à la largeur d’un téléphone (393 px), avec l’indice attendu
//     et, si la page l’a déclaré (window.__clues → clues.json), les zones d’indice agrandies.
//     Sortie : media/snaps/planche-NN.png (ignorées par git). Relecture humaine obligatoire avant livraison.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "../../..");
const outDir = path.resolve(here, "../../out");
const args = process.argv.slice(2);
const sheetDir = path.resolve(args.includes("--out") ? args[args.indexOf("--out") + 1] : path.resolve(here, "../../snaps"));

// Indice attendu par image (audit 05, §2.1). Le texte affiché sur la planche : ce qu’il faut pouvoir lire ou voir.
const EXPECTED = {
  flyer: "« 21 h · Atelier lâcher-prise avec Julie M. » ; Domaine de la Colombière ; traiteur La Famiglia Corleoni",
  "main-adresse": "« 15 allée des Magnolias !! » manuscrit, exact et lisible ; étiquette de scellé Pièce n° 4",
  "kelly-bureau-1": "Max qui craque à l’open space (heure 19:05 portée par l’appli)",
  "kelly-bureau-2": "Max qui hurle à l’open space ; « Vanderbeck, tu vas me le payer ! » est la légende HTML de la story (caption), pas dans l’image",
  buffet: "Enseigne La Famiglia ; bol de bonbons",
  "buffet-2": "Variante La Famiglia (photo de la maison, sans personne) ; enseigne",
  "buffet-3": "Variante de Jojo (gros plan flou) ; bol de bonbons",
  "buffet-4": "Lasagnes vues de dessus (reel de La Famiglia)",
  parking: "Plaque complète GZ-777-LB lisible ; Dédé à côté du SUV ; pas de pastille d’heure cuite (00:28 dans l’appli)",
  depart: "Clio grise, Max de dos ; feux arrière du SUV au fond ; pas de pastille cuite (00:30 dans l’appli)",
  couloir: "Foulard léopard coincé sous la porte du bureau ; femme du PDG de dos ; « TU ME TROMPES ! »",
  "selfie-tablier": "Tabliers La Famiglia ; Gaëtan présent",
  "bruno-flou": "Aucun (gag)",
  "jm-bruno": "Barbe de Bruno",
  "biscotte-1": "Aucun",
  "biscotte-2": "Carton de la lampe-chat (colis Wizh)",
  mamie: "Bougies-chiffres « 91 »",
  mariage: "Foulard léopard de Julie ; Gaëtan reconnaissable (roux, lunettes rondes)",
  golf: "PDG et commandant Morel ensemble ; kakémono « Golf caritatif Synergex »",
  rodeo: "SUV jaunes à bandes violettes, autocollant du chef ; traces de pneus",
  "rodeo-2": "Flotte de La Famiglia : SUV jaunes à bandes violettes devant le restaurant",
  softball: "Marie-Christine Hennequin, 1989, blouse rouge, sans écharpe, batte levée",
  "burger-titan": "Nom « Burger Titan » lisible ; radar de feu rouge visible ; JAMAIS l’adresse",
  "burger-titan-2": "Statue du Burger Titan (post de la marque) ; jamais l’adresse",
  "suv-police": "Seul « GZ-7 » lisible ; jaune à bandes violettes ; dans les hortensias",
  portail: "Portail doré défoncé ; confettis ; Clio grise de Max",
  "radar-flou": "« 28/11/2026 · 0 h 52 min 17 s – 212 bd Foch – 87 km/h », « FEU ROUGE DEPUIS 4,1 s » ; quelque chose noué sur la tête ; passager",
  "radar-net": "Gaëtan reconnaissable, yeux exorbités, cravate rouge nouée sur le front",
  "cam-1": "« @labestia » sur la lunette ; horodatage ; personne au volant",
  "cam-2": "Horodatage ; pas de conducteur",
  "cam-3": "Plaque GZ-777-LB, « @labestia »",
  "cam-5": "La batte, quelqu’un à terre",
  "bestia-1": "Pas de plaque ; jaune et violet",
  "bestia-2": "Pas de plaque ; jaune et violet",
  "bestia-3": "Pas de plaque ; bandeau « LA BESTIA »",
  "enzo-anniv": "Nœud rouge, Bestia ; pas de plaque",
  "enzo-famiglia": "Lien Enzo–Corleoni",
  "enzo-nft": "Prix dérisoire lisible (0,003 €)",
  "enzo-chicha": "Enseigne « Chicha Royale » lisible",
  "enzo-jetski": "Jet-ski sur un parking",
  "enzo-story": "Enzo endormi dans la Bestia, bonbons ; ni plaque, ni pseudo, ni adresse",
};

// ——— 1. Références du scénario
function walk(d) { return readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".ts") ? [p] : []; }); }
const refs = new Map();
for (const f of walk(path.join(app, "src/server/scenario"))) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/\b(?:media|poster)\s*:\s*"([a-z0-9][a-z0-9-]*)"/g)) {
    if (!refs.has(m[1])) refs.set(m[1], new Set());
    refs.get(m[1]).add(path.relative(app, f));
  }
}
const files = readdirSync(outDir).filter((f) => /\.(webp|png|jpg)$/.test(f)).map((f) => f.replace(/\.(webp|png|jpg)$/, ""));
const fileSet = new Set(files);
const missing = [...refs.keys()].filter((id) => !fileSet.has(id)).sort();
const orphans = files.filter((id) => !refs.has(id)).sort();
console.log(`${refs.size} id(s) référencé(s) par le scénario, ${files.length} fichier(s) dans media/out.`);
if (missing.length) console.log(`✗ Référencés sans fichier (bloquant) : ${missing.join(", ")}`);
else console.log("✓ Chaque id référencé a son fichier.");
if (orphans.length) console.log(`• Fichiers non référencés (orphelins ou variantes à brancher) : ${orphans.join(", ")}`);

// ——— 2. Planche
if (!args.includes("--no-sheet")) {
  const clues = existsSync(path.join(here, "clues.json")) ? JSON.parse(readFileSync(path.join(here, "clues.json"), "utf8")) : {};
  const ids = files.slice().sort();
  const per = 8;
  mkdirSync(sheetDir, { recursive: true });
  const { default: puppeteer } = await import("puppeteer-core");
  const chrome = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean).find((p) => existsSync(p));
  if (!chrome) throw new Error("Chrome introuvable : définir CHROME_PATH");
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--allow-file-access-from-files", "--force-color-profile=srgb"] });
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  const fontCss = path.join(here, "kit/fonts/fonts.css");
  const written = [];
  for (let p = 0; p * per < ids.length; p++) {
    const chunk = ids.slice(p * per, p * per + per);
    const cells = chunk.map((id) => {
      const ext = existsSync(path.join(outDir, id + ".webp")) ? ".webp" : existsSync(path.join(outDir, id + ".png")) ? ".png" : ".jpg";
      const src = "file://" + path.join(outDir, id + ext);
      const c = clues[id];
      const zones = (c?.zones ?? []).map((z) => {
        const k = Math.min(3, 380 / z.w);
        return `<figure><div class="z" style="width:${z.w * k}px;height:${z.h * k}px;background:url('${src}') -${z.x * k}px -${z.y * k}px / ${c.w * k}px ${c.h * k}px"></div><figcaption>${esc(z.label)} (×${k.toFixed(1)})</figcaption></figure>`;
      }).join("");
      const where = refs.has(id) ? [...refs.get(id)].join(", ") : "non référencée par le scénario";
      return `<section><h2>${esc(id)}</h2><img src="${src}"><p class="cl"><b>Indice :</b> ${esc(c?.text ?? EXPECTED[id] ?? "—")}</p><p class="wh">${esc(where)}</p>${zones}</section>`;
    }).join("");
    const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="file://${fontCss}"><style>
body{margin:0;padding:20px;background:#1c1c1e;color:#eee;font:14px/1.35 Inter,sans-serif;width:1680px;display:grid;grid-template-columns:repeat(4,400px);gap:20px;align-items:start}
section{background:#2c2c2e;border-radius:10px;padding:10px}h2{margin:0 0 6px;font-size:16px}img{width:380px;display:block;border-radius:4px}
.cl{margin:8px 0 2px}.wh{margin:0 0 6px;color:#999;font-size:12px}figure{margin:6px 0}.z{border:1px solid #555;image-rendering:auto}figcaption{font-size:12px;color:#bbb}</style>${cells}`;
    const tmp = path.join(sheetDir, `.planche-${p + 1}.html`);
    writeFileSync(tmp, html);
    const page = await browser.newPage();
    await page.setViewport({ width: 1720, height: 800 });
    await page.goto("file://" + tmp, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const file = path.join(sheetDir, `planche-${String(p + 1).padStart(2, "0")}.png`);
    await page.screenshot({ path: file, fullPage: true });
    await page.close();
    written.push(file);
  }
  await browser.close();
  console.log(`Planche : ${written.length} page(s) dans ${path.relative(process.cwd(), sheetDir)} (${written.map((f) => path.basename(f)).join(", ")}).`);
}
process.exitCode = missing.length ? 1 : 0;
