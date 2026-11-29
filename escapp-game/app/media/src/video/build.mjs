#!/usr/bin/env node
// Rend les vidéos de « L’Afterwork » : bande-son (audio.py) → composition HyperFrames → MP4 final.
// Usage : node build.mjs [vid-micro vid-dance vid-cam vid-rec22] [--no-audio] [--prep] [--start S --end E --out fichier.mp4]
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, "../../out/video");
const BUILD = path.join(HERE, ".build");

// id → réglages (durées alignées sur le champ `duration` des items de content.ts)
const VIDEOS = {
  "vid-micro": { duration: 42, fps: 30, w: 720, h: 900, title: "Discours du Président (téléphone de Steven)" },
  "vid-dance": { duration: 18, fps: 30, w: 720, h: 900, title: "Danse disco, 23 h 40" },
  "vid-cam": { duration: 72, fps: 24, w: 720, h: 900, title: "Caméra de sonnette, allée des Magnolias" },
  "vid-rec22": { duration: 51, fps: 24, w: 720, h: 900, title: "Enregistrement 22 h, derrière la fontaine à chocolat" },
};

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const ids = args.filter((a, i) => VIDEOS[a] && !["--start", "--end", "--out"].includes(args[i - 1]));
const list = ids.length ? ids : Object.keys(VIDEOS);
const env = { ...process.env, DO_NOT_TRACK: "1", HYPERFRAMES_NO_TELEMETRY: "1" };

function indexHtml(id, v) {
  return `<!doctype html>
<!-- Généré par build.mjs — composition HyperFrames : ${v.title} -->
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${id}</title>
<style>
  html, body { margin: 0; background: #000; }
  #root { position: relative; width: ${v.w}px; height: ${v.h}px; overflow: hidden; background: #000; }
  #cv { position: absolute; left: 0; top: 0; width: ${v.w}px; height: ${v.h}px; }
</style>
<script src="assets/gsap.min.js"></script>
<script src="assets/toon.js"></script>
<script src="assets/cues.js"></script>
</head>
<body>
<div id="root" data-composition-id="${id}" data-start="0" data-duration="${v.duration}" data-fps="${v.fps}" data-width="${v.w}" data-height="${v.h}">
  <canvas id="cv" width="${v.w}" height="${v.h}"></canvas>
  <audio id="mix" class="clip" data-start="0" data-duration="${v.duration}" data-track-index="1" data-volume="1" src="assets/mix.wav"></audio>
</div>
<script src="assets/scene.js"></script>
</body>
</html>
`;
}

function run(cmd, a, opts = {}) {
  execFileSync(cmd, a, { stdio: "inherit", env, ...opts });
}

mkdirSync(OUT, { recursive: true });
mkdirSync(BUILD, { recursive: true });
for (const id of list) {
  const v = VIDEOS[id];
  const dir = path.join(HERE, id);
  const assets = path.join(dir, "assets");
  mkdirSync(assets, { recursive: true });
  console.log(`\n▶ ${id}`);
  if (!args.includes("--no-audio") || !existsSync(path.join(assets, "mix.wav"))) run("python3", [path.join(HERE, "audio.py"), id]);
  copyFileSync(path.join(HERE, "node_modules/gsap/dist/gsap.min.js"), path.join(assets, "gsap.min.js"));
  copyFileSync(path.join(HERE, "shared/toon.js"), path.join(assets, "toon.js"));
  copyFileSync(path.join(dir, "scene.js"), path.join(assets, "scene.js"));
  writeFileSync(path.join(dir, "index.html"), indexHtml(id, v));
  if (args.includes("--prep")) continue; // préparer seulement (pour `hyperframes snapshot` / `preview`)

  const raw = path.join(BUILD, `${id}.raw.mp4`);
  const range = flag("--start") ? ["--start", flag("--start"), "--end", flag("--end") || String(v.duration)] : [];
  run("npx", ["hyperframes", "render", dir, "-o", raw, "--fps", String(v.fps), "--crf", "14", "--quiet", ...range], { cwd: HERE });

  // Encodage final : H.264 + AAC, faststart, < 8 Mo.
  const dest = flag("--out") ? path.resolve(flag("--out")) : path.join(OUT, `${id}.mp4`);
  const ss = flag("--start") ? ["-ss", flag("--start")] : [];
  let crf = 23;
  for (;;) {
    run("ffmpeg", ["-v", "error", "-y", "-i", raw, ...ss, "-i", path.join(assets, "mix.wav"),
      "-map", "0:v:0", "-map", "1:a:0", "-shortest",
      "-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-pix_fmt", "yuv420p", "-crf", String(crf),
      "-maxrate", "1100k", "-bufsize", "2200k", "-g", String(v.fps * 2),
      "-c:a", "aac", "-b:a", "96k", "-ar", "44100",
      "-movflags", "+faststart", dest]);
    const mb = statSync(dest).size / 1e6;
    console.log(`  ${path.relative(process.cwd(), dest)} : ${mb.toFixed(2)} Mo (crf ${crf})`);
    if (mb < 7.6 || crf >= 34) break;
    crf += 3;
  }
}
