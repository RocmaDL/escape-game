// Rendu en deux passes (scène puis « développement » photo en lumière linéaire, voir kit/photo.js), Linux et macOS.
// Passe 1 « scène » : la page (HTML/CSS/SVG/canvas) est capturée en PNG sans perte, suréchantillonnée.
// Passe 2 « développement » : la page reçoit cette capture (window.__develop) et la traite en lumière linéaire.
// Une page sans __develop est capturée telle quelle (comme l’actuel render.mjs).
// Usage : node render2.mjs page.html sortie.(webp|jpg|png) [--q 88] [--max 250]
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const [, , pagePath, outPath, ...rest] = process.argv;
const opt = (n, d) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : d; };
const chrome = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean).find((p) => existsSync(p));
if (!chrome) throw new Error("Chrome introuvable (CHROME_PATH)");
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--allow-file-access-from-files", "--font-render-hinting=none", "--force-color-profile=srgb", "--disable-gpu-rasterization"] });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => (m.type() === "error" ? errors.push(m.text()) : m.type() === "log" && console.log("  [page]", m.text())));
await page.setViewport({ width: 1600, height: 1600, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.resolve(pagePath)).href, { waitUntil: "load" });
await page.waitForFunction("window.__ready === true", { timeout: 120000 });
const { w, h, ss = 2, twoPass = false } = await page.evaluate(() => window.__size);
if (twoPass) {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: ss });
  await new Promise((r) => setTimeout(r, 300));
  const shot = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: w, height: h } });
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.evaluate(async (b64) => window.__develop("data:image/png;base64," + b64), Buffer.from(shot).toString("base64"));
  await page.waitForFunction("window.__developed === true", { timeout: 120000 });
} else {
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
}
const ext = path.extname(outPath).slice(1);
const max = Number(opt("--max", 250)) * 1024;
let q = Number(opt("--q", 88)), buf;
for (;;) {
  buf = await page.screenshot({ type: ext === "jpg" ? "jpeg" : ext, ...(ext === "png" ? {} : { quality: q }), clip: { x: 0, y: 0, width: w, height: h } });
  if (ext === "png" || buf.length <= max || q <= 50) break;
  q -= 4;
}
writeFileSync(outPath, buf);
console.log(`✓ ${path.basename(outPath)} ${w}×${h} q${q} ${(buf.length / 1024).toFixed(0)} Ko${errors.length ? "  ⚠ " + errors.join(" | ") : ""}`);
await browser.close();
