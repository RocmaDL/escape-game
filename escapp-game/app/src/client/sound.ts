"use client";

// Sons et musiques du jeu (fichiers générés par media/src/audio/build.py → public/audio/).
// Web Audio pour la latence : les sons courts sont préchargés et décodés au premier geste.
// Trois bus : effets, musique (ambiance de cellule, audience, générique), maître (réglage « son coupé »).
// La musique se baisse toute seule pendant qu’un <audio>/<video> de la page joue (messages vocaux, vidéos),
// et tout se suspend quand l’onglet est caché.
// Aucun texte de l’intrigue ici : uniquement des noms de sons.

export type SfxName =
  | "ping" | "sms" | "whatsup" | "mail" | "sent" | "recv" | "key" | "lock" | "unlock" | "error"
  | "ring" | "ring-loop" | "dial" | "pickup" | "hangup" | "missed" | "team" | "hint" | "reveal"
  | "verdict" | "fail" | "seal";
export type MusicName = "cell" | "court" | "credits" | "dance";

/** Gain par son (le mixage relatif ; les fichiers sont déjà normalisés). */
const SFX_GAIN: Record<SfxName, number> = {
  ping: 0.8, sms: 0.85, whatsup: 0.85, mail: 0.8, sent: 0.7, recv: 0.6, key: 0.45, lock: 0.7, unlock: 0.8,
  error: 0.8, ring: 0.9, "ring-loop": 0.9, dial: 0.6, pickup: 0.8, hangup: 0.8, missed: 0.8, team: 0.7,
  hint: 0.85, reveal: 0.9, verdict: 1, fail: 0.9, seal: 0.9,
};
/** Durée exacte des boucles (s) : on boucle sur cette fenêtre, pas sur le remplissage de l’encodeur. */
const LOOP_LEN: Partial<Record<SfxName | `music:${MusicName}`, number>> = {
  "ring-loop": 4.8, dial: 5, "music:cell": 80, "music:court": 60,
};
const MUSIC_GAIN: Record<MusicName, number> = { cell: 0.55, court: 0.6, credits: 0.85, dance: 0.85 };
/** Préchargés dès le premier geste (petits fichiers). Le reste se charge à la demande. */
const PRELOAD: SfxName[] = ["ping", "sms", "whatsup", "mail", "sent", "recv", "key", "unlock", "error", "ring", "team", "hint", "lock"];

type Ctx = AudioContext;
let ctx: Ctx | null = null;
let master: GainNode | null = null;
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;
let duckBus: GainNode | null = null;
let enabled = true;
let volume = 1;
let ext: ".m4a" | ".mp3" = ".m4a";
const buffers = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<AudioBuffer | null>>();
let wired = false;

function readPref() {
  try {
    enabled = localStorage.getItem("afw:sound") !== "0";
    const v = Number(localStorage.getItem("afw:volume"));
    if (localStorage.getItem("afw:volume") !== null && Number.isFinite(v)) volume = Math.min(1, Math.max(0, v));
  } catch {
    /* rien */
  }
}

function pickExt() {
  try {
    const a = document.createElement("audio");
    ext = a.canPlayType('audio/mp4; codecs="mp4a.40.2"') ? ".m4a" : ".mp3";
  } catch {
    ext = ".mp3";
  }
}

function url(key: string) {
  return key.startsWith("music:") ? `/audio/music/${key.slice(6)}${ext}` : `/audio/${key}${ext}`;
}

function load(key: string): Promise<AudioBuffer | null> {
  const c = ctx;
  if (!c) return Promise.resolve(null);
  const hit = buffers.get(key);
  if (hit) return Promise.resolve(hit);
  let p = loading.get(key);
  if (!p) {
    p = fetch(url(key))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((ab) => new Promise<AudioBuffer>((res, rej) => c.decodeAudioData(ab, res, rej)))
      .then((b) => {
        buffers.set(key, b);
        return b;
      })
      .catch(() => {
        loading.delete(key);
        return null;
      });
    loading.set(key, p);
  }
  return p;
}

function applyMaster(ramp = 0.08) {
  if (!ctx || !master) return;
  const g = enabled ? volume : 0;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(g, ctx.currentTime, ramp / 3);
}

// —— baisse automatique de la musique pendant un message vocal ou une vidéo
let ducks = 0;
function setDuck() {
  if (!ctx || !duckBus) return;
  duckBus.gain.setTargetAtTime(ducks > 0 ? 0.18 : 1, ctx.currentTime, 0.12);
}
function wireDocument() {
  if (wired || typeof document === "undefined") return;
  wired = true;
  const playing = new Set<EventTarget>();
  const on = (e: Event) => {
    if (e.target instanceof HTMLMediaElement && !e.target.muted) {
      playing.add(e.target);
      ducks = playing.size;
      setDuck();
    }
  };
  const off = (e: Event) => {
    if (e.target && playing.delete(e.target)) {
      ducks = playing.size;
      setDuck();
    }
  };
  document.addEventListener("play", on, true);
  document.addEventListener("pause", off, true);
  document.addEventListener("ended", off, true);
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend().catch(() => {});
    else if (enabled) void ctx.resume().catch(() => {});
  });
}

/** À appeler dans un geste du joueur (clic, toucher) : crée/relance le moteur audio et précharge. */
export function unlockAudio() {
  try {
    if (!ctx) {
      readPref();
      pickExt();
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC({ latencyHint: "interactive" });
      master = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus = ctx.createGain();
      duckBus = ctx.createGain();
      sfxBus.connect(master);
      musicBus.connect(duckBus).connect(master);
      master.connect(ctx.destination);
      master.gain.value = enabled ? volume : 0;
      wireDocument();
      for (const n of PRELOAD) void load(n);
    }
    if (ctx.state === "suspended" && !document.hidden) void ctx.resume();
  } catch {
    ctx = null;
  }
}

// Premier geste n’importe où dans la page : on débloque le son (règle des navigateurs).
if (typeof window !== "undefined") {
  const first = () => unlockAudio();
  window.addEventListener("pointerdown", first, { once: true, capture: true });
  window.addEventListener("keydown", first, { once: true, capture: true });
}

/** Réglage « son coupé » (persistant). */
export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem("afw:sound", on ? "1" : "0");
  } catch {
    /* rien */
  }
  applyMaster();
  if (on && ctx?.state === "suspended" && !document.hidden) void ctx.resume();
}

export function soundOn() {
  try {
    return localStorage.getItem("afw:sound") !== "0";
  } catch {
    return true;
  }
}

/** Volume général 0–1 (persistant), indépendant du « son coupé ». */
export function setVolume(v: number) {
  volume = Math.min(1, Math.max(0, v));
  try {
    localStorage.setItem("afw:volume", String(volume));
  } catch {
    /* rien */
  }
  applyMaster();
}
export function getVolume() {
  return volume;
}

// —— lecture

interface PlayOpts {
  gain?: number;
  rate?: number;
  loop?: boolean;
  /** Ne joue pas si le fichier n’est pas prêt dans ce délai (ms) : un son en retard est pire qu’un silence. */
  maxDelay?: number;
}

export interface Playing {
  stop: (fadeS?: number) => void;
}
const NOOP: Playing = { stop: () => {} };

function start(key: string, bus: GainNode | null, gain: number, opts: PlayOpts = {}): Playing {
  if (!ctx || !enabled || !bus) return NOOP;
  const t0 = performance.now();
  let src: AudioBufferSourceNode | null = null;
  let g: GainNode | null = null;
  let cancelled = false;
  const go = (b: AudioBuffer) => {
    if (cancelled || !ctx) return;
    src = ctx.createBufferSource();
    src.buffer = b;
    if (opts.rate) src.playbackRate.value = opts.rate;
    if (opts.loop) {
      src.loop = true;
      const len = LOOP_LEN[key as keyof typeof LOOP_LEN];
      if (len && len < b.duration) {
        src.loopStart = 0;
        src.loopEnd = len;
      }
    }
    g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(bus);
    src.start();
    src.onended = () => {
      try {
        g?.disconnect();
      } catch {
        /* rien */
      }
    };
  };
  const b = buffers.get(key);
  if (b) go(b);
  else
    void load(key).then((buf) => {
      if (buf && performance.now() - t0 < (opts.maxDelay ?? 600)) go(buf);
      else if (!buf) fallback(key);
    });
  return {
    stop(fadeS = 0.06) {
      cancelled = true;
      if (!ctx || !src || !g) return;
      const now = ctx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(0, now + fadeS);
      try {
        src.stop(now + fadeS + 0.02);
      } catch {
        /* déjà arrêté */
      }
    },
  };
}

/** Joue un son d’interface par son nom. */
export function playSfx(name: SfxName, opts: PlayOpts = {}): Playing {
  return start(name, sfxBus, SFX_GAIN[name] * (opts.gain ?? 1), opts);
}

// Secours synthétique si un fichier manque (réseau coupé) : deux bips discrets.
function fallback(key: string) {
  if (!ctx || !sfxBus || key.startsWith("music:")) return;
  const err = key === "error" || key === "fail";
  const notes = err ? [220, 196] : [1318, 1760];
  notes.forEach((f, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = err ? "square" : "sine";
    o.frequency.value = f;
    const t = ctx!.currentTime + i * 0.12;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(err ? 0.04 : 0.1, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(sfxBus!);
    o.start(t);
    o.stop(t + 0.25);
  });
}

// —— API historique (ne pas renommer : appelée par les écrans existants)

/** Bannière générique. */
export function playPing() {
  playSfx("ping");
}

let ringing: Playing = NOOP;
/** Un cycle de sonnerie (2,2 s). Appelée toutes les 2,4 s par l’écran d’appel entrant. */
export function playRing() {
  ringing.stop(0.02);
  ringing = playSfx("ring", { maxDelay: 300 });
}
/** Coupe net la sonnerie (décroché, refusé). */
export function stopRing() {
  ringing.stop(0.08);
  ringing = NOOP;
  ringLoop.stop(0.08);
  ringLoop = NOOP;
}

export function playUnlock() {
  playSfx("unlock");
}
/** Cachet / dossier scellé. */
export function playSeal() {
  playSfx("seal");
}
export function playError() {
  playSfx("error");
}

export function vibrate(p: number | number[]) {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* rien */
  }
}

// —— nouveaux sons

/** Notification selon l’appli d’origine (« messages », « whatsup », « gmaille », « telephone »…, « team » = équipe). */
export function playNotif(app?: string) {
  const name: SfxName =
    app === "messages" ? "sms"
    : app === "whatsup" ? "whatsup"
    : app === "gmaille" ? "mail"
    : app === "telephone" ? "missed"
    : app === "team" || app === "equipe" ? "team"
    : "ping";
  playSfx(name);
}
export const playSms = () => void playSfx("sms");
export const playWhatsUp = () => void playSfx("whatsup");
export const playMail = () => void playSfx("mail");
/** Message envoyé (« whoosh »). */
export const playSent = () => void playSfx("sent");
/** Message reçu dans une conversation ouverte (discret). */
export const playReceived = () => void playSfx("recv");
let lastKey = 0;
/** Frappe clavier (limité à un son / 35 ms, légère variation de hauteur). */
export function playKey() {
  const now = performance.now();
  if (now - lastKey < 35) return;
  lastKey = now;
  playSfx("key", { rate: 0.92 + Math.random() * 0.16, maxDelay: 80 });
}
/** Verrouillage de l’écran. */
export const playLock = () => void playSfx("lock");
export const playPickup = () => void playSfx("pickup");
export const playHangup = () => void playSfx("hangup");
export const playMissed = () => void playSfx("missed");
/** Couche hors fiction : un coéquipier a fait quelque chose. */
export const playTeam = () => void playSfx("team");
/** Indice de l’avocat (plume + clochette). */
export const playHint = () => void playSfx("hint");
/** Étape importante obtenue. */
export const playReveal = () => void playSfx("reveal");
/** Verdict : libération (fanfare). */
export const playVerdict = () => void playSfx("verdict");
/** Fausse fin (trombone triste). */
export const playFail = () => void playSfx("fail");

let ringLoop: Playing = NOOP;
/** Sonnerie continue (boucle 4,8 s) jusqu’à stopRing(). Alternative à playRing() en intervalle. */
export function startRinging() {
  ringLoop.stop(0.02);
  ringLoop = playSfx("ring-loop", { loop: true });
}
let dialing: Playing = NOOP;
/** Tonalité d’appel sortant (« tuut… tuut ») jusqu’à stopDialTone(). */
export function startDialTone() {
  dialing.stop(0.02);
  dialing = playSfx("dial", { loop: true });
}
export function stopDialTone() {
  dialing.stop(0.05);
  dialing = NOOP;
}

// —— musique

let amb: { name: MusicName; p: Playing } | null = null;
/** Ambiance en boucle (cellule, audience) avec fondu enchaîné. Rejouer le même nom ne fait rien. */
export function startAmbience(name: "cell" | "court", fadeS = 1.5) {
  unlockAudio();
  if (amb?.name === name) return;
  amb?.p.stop(fadeS);
  const p = fadeIn(`music:${name}`, MUSIC_GAIN[name], true, fadeS);
  amb = { name, p };
}
export function stopAmbience(fadeS = 1.5) {
  amb?.p.stop(fadeS);
  amb = null;
}

let music: Playing = NOOP;
let musicId: MusicName | null = null;
const musicListeners = new Set<() => void>();
function emitMusic() {
  for (const l of musicListeners) l();
}
/** Morceau en cours (générique, extrait disco), ou rien. */
export function currentMusic(): MusicName | null {
  return musicId;
}
export function subscribeMusic(l: () => void) {
  musicListeners.add(l);
  return () => musicListeners.delete(l);
}
/** Morceau (générique « credits », extrait « dance »). Coupe l’ambiance. Renvoie de quoi l’arrêter. */
export function playMusic(name: MusicName, opts: { loop?: boolean; fade?: number } = {}): Playing {
  unlockAudio();
  if (name === "cell" || name === "court") {
    startAmbience(name, opts.fade);
    musicId = name;
    return { stop: (f) => stopAmbience(f) };
  }
  stopAmbience(opts.fade ?? 1);
  music.stop(0.5);
  music = fadeIn(`music:${name}`, MUSIC_GAIN[name], !!opts.loop, opts.fade ?? 0.05);
  musicId = name;
  emitMusic();
  return music;
}
export function stopMusic(fadeS = 1) {
  music.stop(fadeS);
  music = NOOP;
  musicId = null;
  emitMusic();
}

function fadeIn(key: string, gain: number, loop: boolean, fadeS: number): Playing {
  if (!ctx || !musicBus) return NOOP;
  const wrap = ctx.createGain();
  wrap.gain.value = 0;
  wrap.connect(musicBus);
  wrap.gain.setTargetAtTime(1, ctx.currentTime, Math.max(0.01, fadeS / 3));
  const p = start(key, wrap, gain, { loop, maxDelay: 60_000 });
  return {
    stop(f = 1) {
      p.stop(f);
      if (ctx) wrap.gain.setTargetAtTime(0, ctx.currentTime, Math.max(0.01, f / 3));
      setTimeout(() => {
        try {
          wrap.disconnect();
        } catch {
          /* rien */
        }
      }, (f + 0.5) * 1000);
    },
  };
}

/** Précharge une liste (ex. avant l’audience : ["verdict", "fail"]). */
export function preloadSounds(names: (SfxName | `music:${MusicName}`)[]) {
  if (!ctx) return;
  for (const n of names) void load(n);
}
