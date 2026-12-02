#!/usr/bin/env node
// Rendu image par image d’une scène vidéo, sous Linux comme sous macOS, sans dépendance exotique :
// Chrome (puppeteer-core, déjà dans les devDependencies de l’appli) exécute <id>/scene.js,
// chaque image est une fonction pure du temps (window.SCENE.frame(t)), capturée en JPEG.
// Les images sont ensuite assemblées par ffmpeg (voir build.mjs).
//
//   node render-frames.mjs vid-cam                       # toutes les images → .build/vid-cam/frames/
//   node render-frames.mjs vid-cam --times 12,30.5,41    # quelques images d’essai → .build/vid-cam/preview/
//   node render-frames.mjs vid-cam --from 10 --to 20 --workers 3
//
// Contrat d’une scène (<id>/scene.js) :
//   window.SCENE = { w, h, fps, duration, async setup(), frame(t) → canevas à capturer }
// Le GPU est utilisé s’il existe (ANGLE sur OpenGL ES) ; sinon SwiftShader prend le relais, en plus lent.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BUILD = path.join(HERE, ".build");

export function chromePath() {
  const cands = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  const hit = cands.find((p) => existsSync(p));
  if (!hit) throw new Error("Chrome introuvable : définir CHROME_PATH");
  return hit;
}

function shell(id) {
  const shared = readdirSync(path.join(HERE, "shared")).filter((f) => f.endsWith(".js")).sort();
  const order = ["glsl.js", "gl.js"];
  shared.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
  const src = (f) => pathToFileURL(f).href;
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>${id}</title>
<style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block}</style>
${shared.map((f) => `<script src="${src(path.join(HERE, "shared", f))}"></script>`).join("\n")}
${existsSync(path.join(HERE, id, "assets", "cues.js")) ? `<script src="${src(path.join(HERE, id, "assets", "cues.js"))}"></script>` : ""}
<script src="${src(path.join(HERE, id, "scene.js"))}"></script>
</head><body>
<script>
window.__boot = (async () => {
  await document.fonts.ready;
  await SCENE.setup();
  window.__ready = true;
})().catch((e) => { window.__err = String((e && e.stack) || e); });
</script>
</body></html>`;
}

export async function openScene(id, { headless = true } = {}) {
  const dir = path.join(BUILD, id);
  mkdirSync(dir, { recursive: true });
  const html = path.join(dir, "shell.html");
  writeFileSync(html, shell(id));
  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless,
    args: [
      "--no-sandbox",
      "--use-angle=gl-egl",
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      "--enable-webgl",
      "--allow-file-access-from-files",
      "--force-color-profile=srgb",
      "--font-render-hinting=none",
      "--disable-gpu-driver-bug-workarounds",
    ],
  });
  const open = async () => {
    const page = await browser.newPage();
    page.on("console", (m) => { if (m.type() === "error" || m.type() === "warn") console.log(`  [page] ${m.text()}`); });
    page.on("pageerror", (e) => console.log(`  [page] ${e.message}`));
    await page.goto(pathToFileURL(html).href);
    await page.waitForFunction("window.__ready || window.__err", { timeout: 180000 });
    const err = await page.evaluate("window.__err");
    if (err) throw new Error(`Scène ${id} : ${err}`);
    return page;
  };
  const first = await open();
  const meta = await first.evaluate(() => ({ w: SCENE.w, h: SCENE.h, fps: SCENE.fps, duration: SCENE.duration }));
  await first.setViewport({ width: meta.w, height: meta.h });
  return { browser, open, first, meta };
}

async function grab(page, t, quality) {
  const url = await page.evaluate(async (tt, q) => {
    const c = await SCENE.frame(tt);
    return c.toDataURL("image/jpeg", q);
  }, t, quality);
  return Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
}

/** Rend toutes les images de [from, to) dans outDir/00000.jpg… ; renvoie le nombre d’images. */
export async function renderFrames(id, { from = 0, to, workers = 3, quality = 0.95, outDir, times } = {}) {
  const t0 = Date.now();
  const { browser, open, first, meta } = await openScene(id);
  try {
    if (times) {
      const out = outDir || path.join(BUILD, id, "preview");
      mkdirSync(out, { recursive: true });
      for (const t of times) {
        const f = path.join(out, `t${t.toFixed(2)}.jpg`);
        writeFileSync(f, await grab(first, t, 0.95));
        console.log(`  ${path.relative(process.cwd(), f)}`);
      }
      return times.length;
    }
    const end = to ?? meta.duration;
    const n0 = Math.round(from * meta.fps), n1 = Math.round(end * meta.fps);
    const out = outDir || path.join(BUILD, id, "frames");
    if (from === 0 && to === undefined) rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    const pages = [first];
    for (let k = 1; k < workers; k++) pages.push(await open());
    let done = 0;
    const total = n1 - n0;
    await Promise.all(pages.map(async (page, k) => {
      for (let i = n0 + k; i < n1; i += pages.length) {
        const buf = await grab(page, i / meta.fps, quality);
        writeFileSync(path.join(out, `${String(i).padStart(5, "0")}.jpg`), buf);
        done++;
        if (done % 60 === 0 || done === total) {
          const s = (Date.now() - t0) / 1000;
          process.stdout.write(`\r  ${id} : ${done}/${total} images (${(done / s).toFixed(1)} i/s)   `);
        }
      }
    }));
    process.stdout.write("\n");
    return total;
  } finally {
    await browser.close();
  }
}

// —————————————————————————————————————— ligne de commande
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
  const id = args[0];
  if (!id || !existsSync(path.join(HERE, id, "scene.js"))) {
    console.error("Usage : node render-frames.mjs <id> [--times a,b,c] [--from s] [--to s] [--workers n] [--out dossier]");
    process.exit(1);
  }
  const times = flag("--times")?.split(",").map(Number);
  const n = await renderFrames(id, {
    times,
    from: flag("--from") ? Number(flag("--from")) : 0,
    to: flag("--to") ? Number(flag("--to")) : undefined,
    workers: flag("--workers") ? Number(flag("--workers")) : 3,
    outDir: flag("--out") ? path.resolve(flag("--out")) : undefined,
  });
  console.log(`${id} : ${n} image(s)`);
}
