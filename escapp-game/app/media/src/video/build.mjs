#!/usr/bin/env node
// Fabrique les vidéos de « L’Afterwork », de bout en bout, sous Linux (ou macOS) :
//   1. bande-son   : python3 audio.py <id>      (numpy seul ; voix = prises en cache, aucune nouvelle)
//   2. images      : render-frames.mjs          (Chrome + WebGL, une image = une fonction du temps)
//   3. encodage    : ffmpeg, avec le profil de l’appareil qui a filmé (sonnette, téléphone, messagerie)
//   4. affiches    : images extraites de la vidéo finale (même rendu, même compression)
//   5. sous-titres : <id>.vtt (WebVTT) à partir des répliques horodatées
//
//   node build.mjs                      # les quatre vidéos
//   node build.mjs vid-cam --no-frames  # réencoder sans refaire les images
//   node build.mjs vid-micro --no-audio
//
// Sorties : media/out/video/<id>.mp4, media/out/video/<id>.vtt, media/out/video/stills/*.webp,
// et pour la sonnette media/out/cam-*.webp (images de secours et affiche).
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BUILD, renderFrames } from "./render-frames.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MEDIA = path.resolve(HERE, "../..");
const OUT = path.join(MEDIA, "out/video");
const STILLS = path.join(OUT, "stills");

// Profils d’appareil. `stills` : instant (s) → id de l’image extraite.
const VIDEOS = {
  "vid-cam": { profile: "dingdong", stillsDir: path.join(MEDIA, "out") },
  "vid-micro": { profile: "whatsup" },
  "vid-dance": { profile: "phone" },
  "vid-rec22": { profile: "album" },
};

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const list = args.filter((a) => VIDEOS[a]);
const ids = list.length ? list : Object.keys(VIDEOS);

function ff(a, { quiet = false } = {}) {
  execFileSync("ffmpeg", ["-hide_banner", "-y", "-v", quiet ? "quiet" : "error", ...a], { stdio: quiet ? "ignore" : "inherit" });
}
function probe(f) {
  const j = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate,nb_frames", "-of", "json", f]).toString());
  return j;
}
const mb = (f) => (statSync(f).size / 1e6).toFixed(2);

function loadScene(id) {
  // <id>/meta.json : cadence, durée, images à extraire (et, pour la sonnette, le montage par segments)
  const meta = JSON.parse(readFileSync(path.join(HERE, id, "meta.json"), "utf8"));
  if (meta.segments) meta.timeline = meta;
  return meta;
}

function cuesOf(id) {
  const f = path.join(HERE, id, "assets", "cues.js");
  if (!existsSync(f)) return [];
  const src = readFileSync(f, "utf8");
  const m = /window\.CUES = (\[.*?\]);/s.exec(src);
  return m ? JSON.parse(m[1]) : [];
}

function vtt(id, cues) {
  const ts = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${x.toFixed(3).padStart(6, "0")}`;
  };
  const lines = ["WEBVTT", ""];
  cues.filter((c) => c.text).sort((a, b) => a.t0 - b.t0).forEach((c, i) => {
    const t1 = Math.max(c.t1, c.t0 + 1.2);
    lines.push(String(i + 1), `${ts(c.t0)} --> ${ts(t1)}`, c.text.replace(/^♪ | ♪$/g, "♪ ").trim(), "");
  });
  writeFileSync(path.join(OUT, `${id}.vtt`), lines.join("\n"));
}

// ——————————————————————————————————————————————— profils d’encodage
function encodeDingdong(id, frames, mix, dest, meta) {
  const tl = meta.timeline;
  const fps = tl.fps;
  const dir = path.join(BUILD, id);
  const dev = path.join(dir, "device.h264");
  const bad = path.join(dir, "corrupt.h264");
  // 1. ce que la sonnette a enregistré : H.264 de caméra bon marché, une image clé toutes les 2 s
  //    et à chaque début de séquence (détection de mouvement)
  const keys = new Set();
  for (let t = 0; t < tl.duration; t += 2) keys.add(t.toFixed(3));
  for (const g of tl.segments) keys.add(g.t0.toFixed(3));
  ff(["-framerate", String(fps), "-i", path.join(frames, "%05d.jpg"),
    "-c:v", "libx264", "-preset", "medium", "-profile:v", "main", "-pix_fmt", "yuv420p",
    "-bf", "0", "-g", String(fps * 2), "-keyint_min", String(fps), "-sc_threshold", "0",
    "-force_key_frames", [...keys].join(","),
    "-b:v", "620k", "-maxrate", "720k", "-bufsize", "720k",
    "-an", "-f", "h264", dev]);
  // 2. le fichier récupéré par Jojo est abîmé : vraies corruptions du flux aux raccords
  //    (image clé détruite → les images suivantes se peignent sur la séquence précédente)
  const conds = [];
  for (const g of tl.segments) {
    const f0 = Math.round(g.t0 * fps), f1 = Math.round(g.t1 * fps) - 1;
    if (g.kind === "cut") conds.push([`eq(n\\,${f0})`, 25], [`between(n\\,${f0 + 1}\\,${f1})`, 140]);
    if (g.kind === "lost") conds.push([`between(n\\,${f0}\\,${f0 + 3})`, 1600], [`between(n\\,${f0 + 4}\\,${f1})`, 160]);
    if (g.kind === "end") conds.push([`between(n\\,${f0}\\,${f1})`, 120]);
  }
  let expr = "0";
  for (const [c, v] of conds.reverse()) expr = `if(${c}\\,${v}\\,${expr})`;
  ff(["-i", dev, "-c:v", "copy", "-bsf:v", `noise=amount=${expr}`, "-f", "h264", bad]);
  // 3. transfert : décodé tel quel (le décodeur masque les erreurs comme il peut), réencodé pour le téléphone
  ff(["-err_detect", "ignore_err", "-ec", "guess_mvs+deblock", "-r", String(fps), "-i", bad, "-i", mix,
    "-map", "0:v:0", "-map", "1:a:0",
    "-vf", `fps=${fps},tpad=stop_mode=clone:stop_duration=2`,
    "-c:v", "libx264", "-preset", "slow", "-profile:v", "main", "-pix_fmt", "yuv420p",
    "-crf", "26", "-maxrate", "430k", "-bufsize", "860k", "-g", String(fps * 2), "-bf", "2",
    "-c:a", "aac", "-b:a", "40k", "-ac", "1", "-ar", "22050",
    "-t", String(tl.duration), "-movflags", "+faststart", dest], { quiet: true });
}

function encodePhone(id, frames, mix, dest, meta, { w, h, crf, maxrate, abr, forward }) {
  const fps = meta.fps;
  const dir = path.join(BUILD, id);
  const cam = path.join(dir, "camera.mp4");
  // 1. l’enregistrement du téléphone (débit élevé, son 48 kHz)
  ff(["-framerate", String(fps), "-i", path.join(frames, "%05d.jpg"), "-i", mix,
    "-map", "0:v:0", "-map", "1:a:0",
    "-c:v", "libx264", "-preset", "medium", "-profile:v", "high", "-pix_fmt", "yuv420p", "-crf", "16",
    "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", cam]);
  // 2. ce que le joueur reçoit : recompression de la messagerie ou de l’album partagé
  ff(["-i", cam, "-vf", `scale=${w}:${h}:flags=bicubic`,
    "-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-pix_fmt", "yuv420p",
    "-crf", String(crf), "-maxrate", maxrate, "-bufsize", String(parseInt(maxrate) * 2) + "k", "-g", String(fps * 2),
    "-c:a", "aac", "-b:a", abr, "-ar", forward ? "44100" : "48000", "-ac", forward ? "1" : "2",
    "-movflags", "+faststart", dest]);
}

function extractStills(src, stills, dir) {
  mkdirSync(dir, { recursive: true });
  for (const [sid, s] of Object.entries(stills)) {
    const out = path.join(dir, `${sid}.webp`);
    ff(["-ss", String(s.t), "-i", src, "-frames:v", "1", "-c:v", "libwebp", "-quality", "82", "-compression_level", "6", out]);
    console.log(`  ${path.relative(MEDIA, out)} (${(statSync(out).size / 1024).toFixed(0)} Ko) ← ${s.t} s`);
  }
}

// ——————————————————————————————————————————————— boucle principale
mkdirSync(OUT, { recursive: true });
mkdirSync(STILLS, { recursive: true });
for (const id of ids) {
  const v = VIDEOS[id];
  const meta = loadScene(id);
  console.log(`\n▶ ${id} (${v.profile})`);
  const mix = path.join(HERE, id, "assets", "mix.wav");
  if (!has("--no-audio") || !existsSync(mix)) {
    execFileSync("python3", ["-B", path.join(HERE, "audio.py"), id], { stdio: "inherit" });
  }
  const frames = path.join(BUILD, id, "frames");
  if (!has("--no-frames") || !existsSync(path.join(frames, "00000.jpg"))) {
    await renderFrames(id, { workers: Number(process.env.WORKERS || 3) });
  }
  const dest = path.join(OUT, `${id}.mp4`);
  if (v.profile === "dingdong") encodeDingdong(id, frames, mix, dest, meta);
  if (v.profile === "whatsup") encodePhone(id, frames, mix, dest, meta, { w: 540, h: 960, crf: 27, maxrate: "1200k", abr: "64k", forward: true });
  if (v.profile === "phone") encodePhone(id, frames, mix, dest, meta, { w: 720, h: 1280, crf: 24, maxrate: "2200k", abr: "128k" });
  if (v.profile === "album") encodePhone(id, frames, mix, dest, meta, { w: 720, h: 1280, crf: 25, maxrate: "1600k", abr: "96k" });
  const p = probe(dest);
  const st = p.streams.find((x) => x.codec_name === "h264");
  console.log(`  ${path.relative(MEDIA, dest)} : ${Number(p.format.duration).toFixed(2)} s, ${st.width}×${st.height}, ${st.r_frame_rate} i/s, ${mb(dest)} Mo`);
  extractStills(dest, meta.stills, v.stillsDir || STILLS);
  vtt(id, cuesOf(id));
}
void copyFileSync; void rmSync;
