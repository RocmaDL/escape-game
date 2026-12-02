"use client";

// Sons, musiques et vibrations du téléphone (audit 01, SYS-90 à SYS-93).
//
// Fichiers : public/audio/<nom>.m4a|.mp3 et public/audio/music/<nom>, listés par
// public/audio/manifest.json (généré par media/src/audio/build.py). Un nom absent du manifeste,
// ou un fichier introuvable, est joué par un repli synthétisé en Web Audio (voir SYNTH plus
// bas) : le jeu n’est jamais muet, et l’agent médias peut ajouter un fichier sans toucher au code.
//
// Trois bus : effets, musique (ambiance de cellule, audience, générique), maître (réglage
// « son coupé » et volume). La musique se baisse toute seule pendant qu’un <audio>/<video> de la
// page joue (messages vocaux, vidéos), et tout se suspend quand l’onglet est caché.
// Aucun texte de l’intrigue ici : uniquement des noms de sons.

export type SfxName =
  // fichiers d’origine
  | "ping" | "sms" | "whatsup" | "mail" | "sent" | "recv" | "key" | "lock" | "unlock" | "error"
  | "ring" | "ring-loop" | "dial" | "pickup" | "hangup" | "missed" | "team" | "hint" | "reveal"
  | "verdict" | "fail" | "seal"
  // phase 2 (lot 6) : un son par appli, gestes système
  | "sent-wa" | "recv-wa" | "sent-mail" | "notif-insta" | "notif-fb" | "notif-news" | "notif-rappel"
  | "notif-sys" | "screenshot" | "charge" | "faceid-fail" | "timer" | "timeskip"
  // Médias 3 : tonalité « occupé » (boucle d’1 s) et messagerie vocale
  | "busy" | "repondeur";
export type MusicName = "cell" | "court" | "credits" | "dance";

/** Gain par son (le mixage relatif ; les fichiers sont déjà normalisés). */
const SFX_GAIN: Record<SfxName, number> = {
  ping: 0.8, sms: 0.85, whatsup: 0.85, mail: 0.8, sent: 0.7, recv: 0.6, key: 0.45, lock: 0.7, unlock: 0.8,
  error: 0.8, ring: 0.9, "ring-loop": 0.9, dial: 0.6, pickup: 0.8, hangup: 0.8, missed: 0.8, team: 0.7,
  hint: 0.85, reveal: 0.9, verdict: 1, fail: 0.9, seal: 0.9,
  "sent-wa": 0.7, "recv-wa": 0.6, "sent-mail": 0.7, "notif-insta": 0.8, "notif-fb": 0.8, "notif-news": 0.8,
  "notif-rappel": 0.8, "notif-sys": 0.75, screenshot: 0.8, charge: 0.75, "faceid-fail": 0.7, timer: 0.85, timeskip: 0.8,
  busy: 0.6, repondeur: 0.85,
};
/** Durée exacte des boucles (s) : on boucle sur cette fenêtre, pas sur le remplissage de l’encodeur. */
const LOOP_LEN: Partial<Record<SfxName | `music:${MusicName}`, number>> = {
  "ring-loop": 4.8, dial: 5, timer: 2, busy: 1, "music:cell": 80, "music:court": 60,
};
const MUSIC_GAIN: Record<MusicName, number> = { cell: 0.55, court: 0.6, credits: 0.85, dance: 0.85 };
/** Préchargés dès le premier geste (petits fichiers). Le reste se charge à la demande. */
const PRELOAD: SfxName[] = ["ping", "sms", "whatsup", "mail", "sent", "recv", "key", "unlock", "error", "ring", "team", "hint", "lock", "sent-wa", "recv-wa"];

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
/** Clés sans fichier (absentes du manifeste ou introuvables) : jouées en synthèse, sans nouvel essai réseau. */
const missing = new Set<string>();
let wired = false;

// —— manifeste : la liste des fichiers réellement produits
type Manifest = Record<string, { src: string; dur?: number; loop?: boolean }>;
let manifest: Manifest | null = null;
let manifestP: Promise<Manifest | null> | null = null;
function loadManifest(): Promise<Manifest | null> {
  if (!manifestP) {
    manifestP = fetch("/audio/manifest.json", { cache: "no-cache" })
      .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : null))
      .then((m) => (manifest = m))
      .catch(() => null);
  }
  return manifestP;
}

let prefRead = false;
function readPref() {
  prefRead = true;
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
  const src = manifest?.[key]?.src;
  if (src) return `${src}${ext}`;
  return key.startsWith("music:") ? `/audio/music/${key.slice(6)}${ext}` : `/audio/${key}${ext}`;
}

function load(key: string): Promise<AudioBuffer | null> {
  const c = ctx;
  if (!c || missing.has(key)) return Promise.resolve(null);
  const hit = buffers.get(key);
  if (hit) return Promise.resolve(hit);
  let p = loading.get(key);
  if (!p) {
    p = loadManifest()
      .then((m) => {
        // Manifeste lu et nom absent : pas de requête (pas d’erreur 404 dans la console).
        if (m && !m[key]) throw new Error("absent");
        return fetch(url(key));
      })
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((ab) => new Promise<AudioBuffer>((res, rej) => c.decodeAudioData(ab, res, rej)))
      .then((b) => {
        buffers.set(key, b);
        return b;
      })
      .catch(() => {
        loading.delete(key);
        missing.add(key);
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
      // Safari 16.4+ : une session « lecture » n’est pas coupée par le bouton silencieux (SYS-92).
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      try {
        if (nav.audioSession) nav.audioSession.type = "playback";
      } catch {
        /* rien */
      }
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
      void loadManifest().then(() => {
        for (const n of PRELOAD) void load(n);
      });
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
  if (!prefRead) readPref();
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
  let synth: Playing | null = null;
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
  else if (missing.has(key)) synth = playSynth(key, bus, gain, opts);
  else
    void load(key).then((buf) => {
      if (cancelled) return;
      if (buf && performance.now() - t0 < (opts.maxDelay ?? 600)) go(buf);
      else if (!buf) synth = playSynth(key, bus, gain, opts);
    });
  return {
    stop(fadeS = 0.06) {
      cancelled = true;
      synth?.stop(fadeS);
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

// ————————————————————————————————— Synthèse de secours (Web Audio)
//
// Un petit timbre par son, assez proche de l’esprit d’iOS pour qu’un fichier manquant ne
// s’entende pas : tri-ton pour les SMS, « pop » pour WhatsUp, souffle pour l’envoi, clic sec
// pour le clavier, obturateur pour la capture d’écran… Les boucles (sonnerie, tonalité,
// minuteur) se répètent jusqu’à `stop()`.

type Voice = { type?: OscillatorType; gain?: number; attack?: number; glide?: number; detune?: number };

function tone(bus: AudioNode, at: number, f: number, dur: number, v: Voice = {}) {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = v.type ?? "sine";
  o.frequency.setValueAtTime(f, at);
  if (v.glide) o.frequency.exponentialRampToValueAtTime(v.glide, at + dur);
  if (v.detune) o.detune.value = v.detune;
  const peak = v.gain ?? 0.12;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + (v.attack ?? 0.006));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(bus);
  o.start(at);
  o.stop(at + dur + 0.02);
}

/** Cloche douce : fondamentale et partiel inharmonique (timbre de notification). */
function bell(bus: AudioNode, at: number, f: number, dur: number, gain = 0.1) {
  tone(bus, at, f, dur, { gain });
  tone(bus, at, f * 2.76, dur * 0.45, { gain: gain * 0.28 });
  tone(bus, at, f * 5.4, dur * 0.2, { gain: gain * 0.08 });
}

let noiseBuf: AudioBuffer | null = null;
function noise(bus: AudioNode, at: number, dur: number, o: { type?: BiquadFilterType; f?: number; to?: number; q?: number; gain?: number; attack?: number } = {}) {
  const c = ctx!;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  const fl = c.createBiquadFilter();
  fl.type = o.type ?? "bandpass";
  fl.frequency.setValueAtTime(o.f ?? 2000, at);
  if (o.to) fl.frequency.exponentialRampToValueAtTime(o.to, at + dur);
  fl.Q.value = o.q ?? 0.8;
  const g = c.createGain();
  const peak = o.gain ?? 0.2;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + (o.attack ?? 0.004));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(fl).connect(g).connect(bus);
  s.start(at, Math.random() * 0.5);
  s.stop(at + dur + 0.02);
}

/** Motif d’un son (joué une fois, à l’instant `t`). Renvoie sa durée (s), pour les boucles. */
const SYNTH: Record<string, (b: AudioNode, t: number) => number> = {
  ping: (b, t) => (bell(b, t, 1318, 0.35), bell(b, t + 0.11, 1760, 0.45), 0.6),
  // Tri-ton façon iMessage : trois notes montantes, très courtes.
  sms: (b, t) => ([988, 1319, 1661].forEach((f, i) => bell(b, t + i * 0.1, f, 0.32, 0.09)), 0.6),
  whatsup: (b, t) => (tone(b, t, 740, 0.09, { type: "triangle", gain: 0.13, glide: 980 }), tone(b, t + 0.12, 1175, 0.16, { type: "triangle", gain: 0.11 }), 0.35),
  mail: (b, t) => (noise(b, t, 0.28, { f: 900, to: 3200, gain: 0.08 }), bell(b, t + 0.2, 1568, 0.5, 0.07), 0.75),
  sent: (b, t) => (noise(b, t, 0.26, { f: 500, to: 4200, q: 1.4, gain: 0.12, attack: 0.05 }), 0.3),
  recv: (b, t) => (tone(b, t, 1046, 0.12, { gain: 0.09, glide: 784 }), 0.15),
  "sent-wa": (b, t) => (tone(b, t, 620, 0.07, { gain: 0.14, glide: 1050 }), 0.1),
  "recv-wa": (b, t) => (tone(b, t, 1250, 0.05, { gain: 0.1 }), tone(b, t + 0.07, 930, 0.07, { gain: 0.09 }), 0.16),
  "sent-mail": (b, t) => (noise(b, t, 0.45, { f: 300, to: 3800, q: 1.1, gain: 0.12, attack: 0.08 }), 0.5),
  key: (b, t) => (noise(b, t, 0.018, { type: "highpass", f: 2400, gain: 0.25, attack: 0.001 }), tone(b, t, 2900, 0.02, { gain: 0.03 }), 0.03),
  lock: (b, t) => (noise(b, t, 0.03, { type: "lowpass", f: 1600, gain: 0.4, attack: 0.001 }), noise(b, t + 0.045, 0.04, { type: "lowpass", f: 900, gain: 0.3, attack: 0.001 }), 0.1),
  unlock: (b, t) => (noise(b, t, 0.025, { type: "highpass", f: 1800, gain: 0.2, attack: 0.001 }), tone(b, t + 0.03, 1568, 0.18, { gain: 0.05 }), 0.25),
  error: (b, t) => (tone(b, t, 220, 0.14, { type: "square", gain: 0.035 }), tone(b, t + 0.15, 196, 0.18, { type: "square", gain: 0.035 }), 0.36),
  // Sonnerie : arpège de marimba, deux fois.
  ring: (b, t) => {
    const seq = [784, 1175, 988, 1568, 1175, 988, 784, 988];
    seq.forEach((f, i) => tone(b, t + i * 0.14, f, 0.28, { type: "triangle", gain: 0.12 }));
    seq.forEach((f, i) => tone(b, t + 1.2 + i * 0.14, f, 0.28, { type: "triangle", gain: 0.12 }));
    return 2.4;
  },
  "ring-loop": (b, t) => SYNTH.ring(b, t),
  // Tonalité de retour d’appel française : 440 Hz, 1,5 s, puis 3,5 s de silence.
  dial: (b, t) => (tone(b, t, 440, 1.5, { gain: 0.07, attack: 0.02 }), 5),
  pickup: (b, t) => (tone(b, t, 880, 0.08, { gain: 0.08 }), tone(b, t + 0.09, 1175, 0.12, { gain: 0.08 }), 0.25),
  hangup: (b, t) => ([620, 620, 620].forEach((f, i) => tone(b, t + i * 0.22, f, 0.15, { gain: 0.07 })), 0.7),
  missed: (b, t) => (bell(b, t, 784, 0.3, 0.09), bell(b, t + 0.14, 659, 0.45, 0.09), 0.6),
  team: (b, t) => (tone(b, t, 1046, 0.1, { type: "triangle", gain: 0.08 }), tone(b, t + 0.08, 1318, 0.16, { type: "triangle", gain: 0.07 }), 0.3),
  hint: (b, t) => (noise(b, t, 0.12, { f: 3000, to: 6000, gain: 0.04 }), bell(b, t + 0.08, 1568, 0.6, 0.08), 0.7),
  reveal: (b, t) => ([523, 659, 784, 1046].forEach((f, i) => tone(b, t + i * 0.06, f, 0.9, { gain: 0.05, attack: 0.08 })), 1.1),
  verdict: (b, t) => {
    [523, 659, 784].forEach((f, i) => tone(b, t + i * 0.16, f, 0.22, { type: "triangle", gain: 0.11 }));
    [523, 659, 784, 1046].forEach((f) => tone(b, t + 0.52, f, 1.2, { type: "triangle", gain: 0.07, attack: 0.02 }));
    return 1.8;
  },
  fail: (b, t) => ([311, 294, 277].forEach((f, i) => tone(b, t + i * 0.32, f, 0.3, { type: "sawtooth", gain: 0.03, glide: f * 0.97 })), tone(b, t + 0.96, 262, 0.8, { type: "sawtooth", gain: 0.03, glide: 240 }), 1.8),
  seal: (b, t) => (noise(b, t, 0.08, { type: "highpass", f: 1500, gain: 0.3, attack: 0.001 }), tone(b, t, 90, 0.2, { gain: 0.15, glide: 50 }), 0.3),
  "notif-insta": (b, t) => ([1046, 1318, 1568].forEach((f, i) => tone(b, t + i * 0.06, f, 0.16, { type: "triangle", gain: 0.08 })), 0.35),
  "notif-fb": (b, t) => (tone(b, t, 784, 0.08, { gain: 0.12, glide: 830 }), tone(b, t + 0.1, 1046, 0.14, { gain: 0.1 }), 0.3),
  "notif-news": (b, t) => (bell(b, t, 1175, 0.7, 0.09), 0.8),
  "notif-rappel": (b, t) => (bell(b, t, 1568, 0.3, 0.08), bell(b, t + 0.18, 1568, 0.45, 0.08), 0.7),
  "notif-sys": (b, t) => (bell(b, t, 1318, 0.55, 0.08), 0.6),
  // Obturateur : deux claquements filtrés.
  screenshot: (b, t) => (noise(b, t, 0.03, { f: 3200, q: 0.7, gain: 0.35, attack: 0.001 }), noise(b, t + 0.075, 0.05, { f: 2400, q: 0.7, gain: 0.28, attack: 0.001 }), 0.15),
  charge: (b, t) => (tone(b, t, 1046, 0.12, { gain: 0.08 }), tone(b, t + 0.11, 1568, 0.3, { gain: 0.08 }), 0.45),
  // Face ID raté : deux secousses sourdes (le vrai iPhone ne fait que vibrer).
  "faceid-fail": (b, t) => (tone(b, t, 150, 0.07, { gain: 0.18 }), tone(b, t + 0.12, 150, 0.07, { gain: 0.18 }), 0.22),
  // Minuteur terminé : quatre bips rapides, puis un silence.
  timer: (b, t) => ([0, 0.12, 0.24, 0.36].forEach((d) => tone(b, t + d, 1760, 0.08, { type: "square", gain: 0.03 })), 1),
  // Tonalité « occupé » française : 440 Hz, 0,5 s sur 1 s.
  busy: (b, t) => (tone(b, t, 440, 0.5, { gain: 0.08 }), 1),
  // Messagerie : à défaut de la voix enregistrée, le seul bip de début d’enregistrement.
  repondeur: (b, t) => (tone(b, t + 0.4, 1000, 0.45, { gain: 0.07 }), 1),
  timeskip: (b, t) => (noise(b, t, 1.4, { f: 400, to: 5000, q: 0.9, gain: 0.07, attack: 0.6 }), [1568, 2093, 2637].forEach((f, i) => tone(b, t + 0.9 + i * 0.09, f, 0.6, { gain: 0.025 })), 1.6),
};

function playSynth(key: string, bus: AudioNode, gain: number, opts: PlayOpts): Playing {
  const fn = SYNTH[key];
  if (!ctx || !fn || key.startsWith("music:")) return NOOP;
  const c = ctx;
  const g = c.createGain();
  g.gain.value = gain;
  g.connect(bus);
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const once = () => {
    if (stopped) return;
    const len = fn(g, c.currentTime + 0.01);
    if (opts.loop) timer = setTimeout(once, Math.max(0.3, len) * 1000);
  };
  once();
  return {
    stop(fadeS = 0.06) {
      stopped = true;
      if (timer) clearTimeout(timer);
      g.gain.setTargetAtTime(0, c.currentTime, Math.max(0.01, fadeS / 3));
      setTimeout(() => {
        try {
          g.disconnect();
        } catch {
          /* rien */
        }
      }, (fadeS + 0.3) * 1000);
    },
  };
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

// ————————————————————————————————— Vibrations (SYS-92)
//
// `navigator.vibrate` n’existe pas dans Safari iOS. Sur iPhone (Safari 18+), basculer une case
// `<input type="checkbox" switch>` produit un retour haptique : on s’en sert au mieux, sans
// garantie (il faut souvent un geste du joueur). Sur ordinateur, le cadre du téléphone frémit :
// la vibration se voit (DESIGN-SYSTEM §10 : un indicateur visuel accompagne toujours le son ou
// la vibration).

let hapticSwitch: HTMLLabelElement | null = null;
let lastIosHaptic = 0;
function iosHaptic() {
  // Deux bascules rapprochées (geste délégué + vibrate() du même toucher) n’en font qu’une.
  const t = Date.now();
  if (t - lastIosHaptic < 60) return;
  lastIosHaptic = t;
  try {
    if (!hapticSwitch) {
      const label = document.createElement("label");
      label.setAttribute("aria-hidden", "true");
      label.style.cssText = "position:fixed;left:-200px;top:0;width:1px;height:1px;opacity:0;pointer-events:none";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("switch", "");
      input.tabIndex = -1;
      label.appendChild(input);
      document.body.appendChild(label);
      hapticSwitch = label;
    }
    hapticSwitch.click();
  } catch {
    /* rien */
  }
}

function showBuzz(total: number) {
  if (typeof window === "undefined") return;
  if (!window.matchMedia?.("(min-width: 560px) and (pointer: fine)").matches) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const dev = document.querySelector<HTMLElement>(".device");
  if (!dev?.animate) return;
  const n = Math.max(2, Math.min(14, Math.round(total / 35)));
  const frames: Keyframe[] = [];
  for (let i = 0; i <= n; i++) frames.push({ transform: i === 0 || i === n ? "translate(0,0)" : `translate(${i % 2 ? 1.2 : -1.2}px, ${i % 3 === 0 ? 0.6 : -0.4}px)` });
  dev.animate(frames, { duration: Math.min(600, Math.max(120, total)), easing: "linear" });
}

export function vibrate(p: number | number[]) {
  const total = Array.isArray(p) ? p.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0) : p;
  try {
    if (navigator.vibrate) navigator.vibrate(p);
    else if (/iPhone|iPad/.test(navigator.userAgent)) iosHaptic();
  } catch {
    /* rien */
  }
  showBuzz(total);
}

/** Retours haptiques nommés (motifs proches de ceux d’iOS). */
export const HAPTIC = {
  light: 10,
  tap: 15,
  notif: 25,
  success: [20, 60, 30],
  error: [40, 60, 40],
  warning: [30, 50, 30],
  missed: [30, 60, 30],
  ring: [300, 200, 300],
  verdict: [80, 60, 80, 60, 200],
  long: [400],
} as const satisfies Record<string, number | readonly number[]>;
export function haptic(kind: keyof typeof HAPTIC) {
  const p = HAPTIC[kind];
  vibrate(typeof p === "number" ? p : [...p]);
}

// Retour haptique des gestes clés sur iPhone (audit 08, §3). La bascule de la case `switch`
// ne vibre que dans le traitement d’un geste du joueur : on l’accroche donc ici, au toucher
// lui-même, sans toucher aux applis. Gestes retenus : touches du code et du clavier
// téléphonique, décrocher, envoyer (Messages, WhatsUp, fil de l’équipe).
// Limites assumées : rien pour un appel entrant, une notification ou une bannière (aucun
// geste, donc aucune vibration possible sur iOS) ; le glisser « pour répondre » n’en a pas
// non plus (le geste finit par un relâcher, que Safari ne compte pas toujours comme geste).
// Sur Android, `navigator.vibrate` reste la voie normale (vibrate() plus haut).
const HAPTIC_TAPS = [
  ".keypad .key", // code de déverrouillage, appel d’urgence
  ".ph-key", // clavier du Téléphone, appeler, touches pendant l’appel
  ".cs-big", // décrocher (écran d’appel)
  ".cs-bannerbtn.g", // décrocher (bannière d’appel)
  ".im-send", ".wa-send", ".sendbtn", // envoyer
  ".qt button", // réponses suggérées
].join(",");
if (typeof window !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent) && !("vibrate" in navigator)) {
  document.addEventListener(
    "click",
    (e) => {
      const el = (e.target as Element | null)?.closest?.(HAPTIC_TAPS);
      if (el && !(el as HTMLButtonElement).disabled) iosHaptic();
    },
    true,
  );
}

// ————————————————————————————————— Sons par appli (SYS-52, SYS-91)

/** Notification selon l’appli d’origine (« messages », « whatsup », « gmaille », « telephone »…, « team » = équipe). */
export function notifSound(app?: string): SfxName {
  switch (app) {
    case "messages": return "sms";
    case "whatsup": return "whatsup";
    case "gmaille": return "mail";
    case "telephone": return "missed";
    case "instagrim": return "notif-insta";
    case "facebouc": return "notif-fb";
    case "lavoix": case "navigateur": return "notif-news";
    case "rappels": case "calendrier": case "notes": case "horloge": case "doctoliste": return "notif-rappel";
    case "systeme": case "reglages": case "jstore": return "notif-sys";
    case "team": case "equipe": return "team";
    default: return "ping";
  }
}
export function playNotif(app?: string) {
  playSfx(notifSound(app));
}
/** Message envoyé, avec le son de l’appli (iMessage : souffle ; WhatsUp : « pop » ; mail : envol). */
export function playSentIn(app?: string) {
  playSfx(app === "whatsup" ? "sent-wa" : app === "gmaille" ? "sent-mail" : "sent");
}
/** Message reçu dans la conversation ouverte (discret), avec le son de l’appli. */
export function playReceivedIn(app?: string) {
  playSfx(app === "whatsup" ? "recv-wa" : "recv");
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
/** Capture d’écran (obturateur). */
export const playScreenshot = () => void playSfx("screenshot");
/** Téléphone branché sur le secteur (allumage). */
export const playCharge = () => void playSfx("charge");
/** Face ID n’a pas reconnu le visage (avec `haptic("error")`). */
export const playFaceIdFail = () => void playSfx("faceid-fail");
/** Saut dans le temps (audience). */
export const playTimeSkip = () => void playSfx("timeskip");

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
let alarm: Playing = NOOP;
/** Minuteur terminé : bips en boucle jusqu’à stopTimerAlarm(). */
export function startTimerAlarm() {
  alarm.stop(0.02);
  alarm = playSfx("timer", { loop: true });
}
export function stopTimerAlarm() {
  alarm.stop(0.05);
  alarm = NOOP;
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
