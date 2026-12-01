// Rendu par lots des souvenirs, avatars et médias système (kit/mem.js).
// Usage : node media/src/images/render-mem.mjs [motif …] [--jobs 3]
//   motif : chemin relatif à media/src/images sans « .html », avec * possible
//           (ex. « mem-* », « avatars/* », « system/lock-biscotte », « bruno-flou »).
// La page appelle M.finish(canvas, { out?, png?, maxKB?, q? }) :
//   - out  : chemin de sortie relatif à app/ (défaut : media/out/<id>.webp) ;
//   - png  : sortie PNG sans perte (alpha conservé) ;
//   - maxKB: budget (défaut 250 ; la qualité WebP descend jusqu’à 0,5).
// Une page peut aussi déclarer window.__extra = [{ out, dataURL }] (sorties supplémentaires).
// Les pages sans __export (HTML pur, ex. captures d’écran) sont capturées à l’écran.
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, "../../..");
const chrome = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium"].filter(Boolean).find((p) => existsSync(p));
if (!chrome) throw new Error("Chrome introuvable (CHROME_PATH)");

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const jobs = Number(opt("--jobs", 3));
const pats = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--jobs");
const walk = (d, pre = "") => readdirSync(d).flatMap((f) => { const p = path.join(d, f); if (statSync(p).isDirectory()) return ["kit", "ref"].includes(f) ? [] : walk(p, pre + f + "/"); return f.endsWith(".html") ? [pre + f.slice(0, -5)] : []; });
const all = walk(here);
const re = (p) => new RegExp("^" + p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
const pages = pats.length ? all.filter((id) => pats.some((p) => re(p).test(id))) : [];
if (!pages.length) { console.error("Aucune page (motifs :", pats.join(" "), ")"); process.exit(1); }

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, protocolTimeout: 600000, args: ["--no-sandbox", "--allow-file-access-from-files", "--font-render-hinting=none", "--force-color-profile=srgb", "--disable-gpu-rasterization"] });
let ok = 0, fail = 0;
const t0 = Date.now();
async function one(id) {
  const t = Date.now(), page = await browser.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  try {
    await page.setViewport({ width: 1600, height: 1600, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(path.join(here, id + ".html")).href, { waitUntil: "load" });
    await page.waitForFunction("window.__ready === true || window.__failed === true", { timeout: 300000 });
    const size = await page.evaluate(() => window.__size);
    const out = path.join(app, size.out || `media/out/${path.basename(id)}.webp`);
    mkdirSync(path.dirname(out), { recursive: true });
    const max = (size.maxKB ?? 250) * 1024, png = !!size.png || out.endsWith(".png");
    let buf, q = size.q ?? 0.86;
    const hasExport = await page.evaluate(() => typeof window.__export === "function");
    for (;;) {
      if (hasExport) {
        const url = await page.evaluate((q) => window.__export(q), q);
        buf = Buffer.from(url.split(",")[1], "base64");
      } else {
        await page.setViewport({ width: size.w, height: size.h, deviceScaleFactor: size.dpr || 1 });
        buf = Buffer.from(await page.screenshot({ type: png ? "png" : "webp", ...(png ? { omitBackground: true } : { quality: Math.round(q * 100) }), clip: { x: 0, y: 0, width: size.w, height: size.h } }));
      }
      if (png || buf.length <= max || q <= 0.5) break;
      q = Math.round((q - 0.04) * 100) / 100;
    }
    writeFileSync(out, buf);
    const extra = await page.evaluate(() => window.__extra || []);
    for (const e of extra) { const p = path.join(app, e.out); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, Buffer.from(e.dataURL.split(",")[1], "base64")); console.log(`  + ${e.out}`); }
    console.log(`✓ ${id} → ${path.relative(app, out)} ${size.w}×${size.h} q${png ? "-" : q} ${(buf.length / 1024).toFixed(0)} Ko ${((Date.now() - t) / 1000).toFixed(1)} s${errors.length ? "  ⚠ " + errors.join(" | ") : ""}`);
    if (buf.length > max && !png) console.log(`  ⚠ ${id} dépasse ${max / 1024} Ko`);
    ok++;
  } catch (e) {
    console.error(`✗ ${id} : ${String(e).split("\n")[0]}${errors.length ? "  " + errors.join(" | ") : ""}`);
    fail++;
  } finally { await page.close(); }
}
const queue = [...pages];
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => { while (queue.length) await one(queue.shift()); }));
await browser.close();
console.log(`${ok} image(s) rendue(s)${fail ? `, ${fail} échec(s)` : ""} en ${((Date.now() - t0) / 1000).toFixed(0)} s.`);
if (fail) process.exit(1);
