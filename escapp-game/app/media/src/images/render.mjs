// Rendu des images du jeu : chaque page media/src/images/<id>.html → media/out/<id>.webp
//
// Usage : node media/src/images/render.mjs [id …] [--out DIR] [--jobs N] [--ref]
//   sans id : toutes les pages ; --out : dossier de sortie (rendus d’essai hors du dépôt, aussi OUT_DIR=…) ;
//   --jobs : pages rendues en parallèle (défaut 2) ; --ref : pages de media/src/images/ref/.
//
// Contrat d’une page (fixé dans la page, avant window.__ready = true) :
//   window.__size = { w, h, ss?, twoPass?, maxKB?, q? }
//   - Une passe (défaut) : la page dessine elle-même l’image finale (K.photo, kit/gl3d.js…) ; on la capture.
//   - Deux passes (twoPass: true) : la scène HTML/CSS/SVG est capturée en PNG sans perte à ss × (2 par défaut),
//     puis rendue à la page par window.__develop(dataUrl), qui « développe » la photo en lumière linéaire
//     (kit/photo.js, kit/devices.js) et met window.__developed = true.
//   - Polices : une page qui appelle FONTS.need() (kit/fonts/fonts.js) remplit window.__fontErrors ;
//     une police manquante fait échouer le rendu au lieu de passer en police de repli.
//   - Poids : 250 Ko maximum par défaut (__size.maxKB). La qualité WebP descend de q (90) jusqu’à 60.
//
// Les pages sont servies par un petit serveur HTTP local (modules ES, polices et textures sans souci de file://).
import { createServer } from "node:http";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const refMode = args.includes("--ref");
const outDir = path.resolve(opt("--out", process.env.OUT_DIR ?? (refMode ? path.join(here, "ref") : path.resolve(here, "../../out"))));
const jobs = Math.max(1, Number(opt("--jobs", 2)));
const valued = new Set(["--out", "--jobs"]);
const only = new Set(args.filter((a, i) => !a.startsWith("--") && !valued.has(args[i - 1])));
mkdirSync(outDir, { recursive: true });

const chrome = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean).find((p) => existsSync(p));
if (!chrome) throw new Error("Chrome introuvable : définir CHROME_PATH");

const pagesDir = refMode ? path.join(here, "ref") : here;
const pages = readdirSync(pagesDir).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).filter((id) => (only.size ? only.has(id) : !id.startsWith("_"))).sort();
const missing = [...only].filter((id) => !pages.includes(id));
if (missing.length) console.error(`✗ pages introuvables : ${missing.join(", ")}`);

// ——— Serveur statique (racine : media/src/images)
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".ttf": "font/ttf", ".otf": "font/otf", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8" };
const server = createServer((req, res) => {
  if (req.url === "/favicon.ico") { res.writeHead(204).end(); return; }
  const rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = path.join(here, rel);
  if (!file.startsWith(here) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/${refMode ? "ref/" : ""}`;

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  protocolTimeout: 600000,
  args: ["--no-sandbox", "--font-render-hinting=none", "--force-color-profile=srgb", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--disable-gpu-rasterization", "--hide-scrollbars"],
});

async function renderOne(id) {
  const t0 = Date.now();
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message ?? e)));
  page.on("console", (m) => (m.type() === "error" ? errors.push(m.text()) : m.type() === "log" && console.log(`  [${id}]`, m.text())));
  page.on("requestfailed", (r) => errors.push(`échec ${r.url()}`));
  try {
    await page.setViewport({ width: 1600, height: 1600, deviceScaleFactor: 1 });
    await page.goto(base + `${id}.html`, { waitUntil: "load" });
    // Une erreur JavaScript dans la page fait échouer tout de suite (sans attendre le délai).
    const crashed = new Promise((_, rej) => {
      page.on("pageerror", (e) => rej(new Error(String(e.message ?? e))));
      // Une erreur de syntaxe dans un module n’arrive parfois que par la console : on échoue aussi dans ce cas.
      page.on("console", (m) => m.type() === "error" && /SyntaxError|Unexpected|Uncaught|is not defined|Failed to resolve/.test(m.text()) && rej(new Error(m.text())));
    });
    crashed.catch(() => {});
    await Promise.race([page.waitForFunction("window.__ready === true || (window.__fontErrors && window.__fontErrors.length > 0)", { timeout: 300000 }), crashed]);
    const fontErrors = await page.evaluate(() => window.__fontErrors ?? []);
    if (fontErrors.length) throw new Error(`police absente : ${fontErrors.join(", ")}`);
    const { w, h, ss = 2, twoPass = false, maxKB = 250, q: q0 = 90 } = await page.evaluate(() => window.__size);
    if (twoPass) {
      await page.setViewport({ width: w, height: h, deviceScaleFactor: ss });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const shot = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: w, height: h } });
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
      await page.evaluate((b64) => window.__develop("data:image/png;base64," + b64), Buffer.from(shot).toString("base64"));
      await page.waitForFunction("window.__developed === true", { timeout: 300000 });
    } else {
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    }
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const max = maxKB * 1024;
    let q = q0, buf;
    for (;;) {
      buf = await page.screenshot({ type: "webp", quality: q, clip: { x: 0, y: 0, width: w, height: h } });
      if (buf.length <= max || q <= 60) break;
      q -= 4;
    }
    if (buf.length > max) errors.push(`poids ${(buf.length / 1024).toFixed(0)} Ko > ${maxKB} Ko`);
    writeFileSync(path.join(outDir, `${id}.webp`), buf);
    // Indice déclaré par la page (texte attendu + zones à vérifier), relu par check.mjs.
    const clue = await page.evaluate(() => window.__clues ?? null);
    if (clue && !refMode) clues[id] = { ...clue, w, h };
    // Un ancien rendu PNG/JPG du même id serait servi à la place du WebP ? Non (WebP d’abord), mais on nettoie.
    if (!refMode) for (const ext of [".png", ".jpg"]) { const f = path.join(outDir, id + ext); if (existsSync(f)) unlinkSync(f); }
    console.log(`✓ ${id} ${w}×${h} q${q} ${(buf.length / 1024).toFixed(0)} Ko ${((Date.now() - t0) / 1000).toFixed(1)} s${errors.length ? "  ⚠ " + errors.join(" | ") : ""}`);
    return true;
  } catch (e) {
    console.error(`✗ ${id} : ${e.message}${errors.length ? "  | " + errors.join(" | ") : ""}`);
    return false;
  } finally {
    await page.close();
  }
}

const cluesFile = path.join(here, "clues.json");
const clues = {};
let ok = 0, fail = missing.length;
const queue = [...pages];
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
  for (let id; (id = queue.shift()); ) (await renderOne(id)) ? ok++ : fail++;
}));
await browser.close();
server.close();
// Relu juste avant l’écriture : plusieurs rendus peuvent tourner en parallèle sur des pages différentes.
if (!refMode && Object.keys(clues).length) {
  const all = existsSync(cluesFile) ? JSON.parse(readFileSync(cluesFile, "utf8")) : {};
  Object.assign(all, clues);
  writeFileSync(cluesFile, JSON.stringify(Object.fromEntries(Object.entries(all).sort()), null, 1) + "\n");
}
console.log(`${ok} image(s) rendue(s) dans ${path.relative(process.cwd(), outDir) || "."}${fail ? `, ${fail} échec(s)` : ""}.`);
process.exitCode = fail ? 1 : 0;
