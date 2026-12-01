// Rendu des images du jeu : chaque page media/src/images/<id>.html → media/out/<id>.webp
// Usage : node media/src/images/render.mjs [id …]   (sans argument : toutes les pages)
// Chaque page appelle K.photo(), qui fixe window.__size et window.__ready.
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "../../out");
mkdirSync(outDir, { recursive: true });
const MAX = 250 * 1024;
const chrome = [process.env.CHROME_PATH, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean).find((p) => existsSync(p));
if (!chrome) throw new Error("Chrome introuvable");

const args = process.argv.slice(2);
const refMode = args.includes("--ref");
const only = new Set(args.filter((a) => !a.startsWith("--")));
const dir = refMode ? path.join(here, "ref") : here;
const pages = readdirSync(dir).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).filter((id) => !only.size || only.has(id));

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--allow-file-access-from-files", "--font-render-hinting=none"] });
let ok = 0, fail = 0;
for (const id of pages) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.setViewport({ width: 1600, height: 1600, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(dir, `${id}.html`)).href, { waitUntil: "load" });
  try {
    await page.waitForFunction("window.__ready === true", { timeout: 60000 });
  } catch {
    console.error(`✗ ${id} : pas prêt`, errors.join(" | "));
    fail++; await page.close(); continue;
  }
  const { w, h } = await page.evaluate(() => window.__size);
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const file = path.join(refMode ? path.join(here, "ref") : outDir, `${id}.webp`);
  let q = 86, size = 0;
  for (;;) {
    const buf = await page.screenshot({ type: "webp", quality: q, clip: { x: 0, y: 0, width: w, height: h } });
    size = buf.length;
    if (size <= MAX || q <= 50) { writeFileSync(file, buf); break; }
    q -= 6;
  }
  // un ancien rendu PNG/JPG masquerait le WebP ? Non : le WebP passe en premier. On nettoie quand même.
  for (const ext of [".png", ".jpg"]) { const f = path.join(outDir, id + ext); if (!refMode && existsSync(f)) unlinkSync(f); }
  console.log(`✓ ${id} ${w}×${h} q${q} ${(size / 1024).toFixed(0)} Ko${errors.length ? "  ⚠ " + errors.join(" | ") : ""}`);
  ok++;
  await page.close();
}
await browser.close();
console.log(`${ok} image(s) rendue(s)${fail ? `, ${fail} échec(s)` : ""}.`);
