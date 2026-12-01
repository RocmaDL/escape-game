#!/usr/bin/env python3
"""Bandes-son des vidéos de « L’Afterwork » (voix, foule, rires, musique disco ORIGINALE, bruitages).

Usage : python3 audio.py <itemId>
Écrit <itemId>/assets/mix.wav (mono 44,1 kHz) et <itemId>/assets/cues.js
(répliques horodatées : sous-titres WebVTT, synchronisation des images).
Tout est déterministe (graines fixes).

Voix : on garde les prises déjà enregistrées (.cache/, versionné). Aucune nouvelle voix de synthèse :
si une réplique n’est pas dans le cache, le script s’arrête au lieu d’appeler un moteur de voix.
Seule dépendance : numpy (pas de scipy, pas de `say`).
"""
import hashlib
import json
import os
import sys
import wave

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, ".cache")

VOICES = {
    "pdg": ("Jacques", 168),
    "max": ("Thomas", 188),
    "steven": ("Eddy (Français (France))", 205),
    "kelly": ("Flo (Français (France))", 200),
    "enzo": ("Eddy (Français (France))", 215),
    "jojo": ("Rocko (Français (France))", 195),
    "gaetan": ("Rocko (Français (France))", 180),
    "mc": ("Grandma (Français (France))", 175),
    "secu": ("Grandpa (Français (France))", 170),
    "crowd1": ("Sandy (Français (France))", 190),
    "crowd2": ("Shelley (Français (France))", 190),
    "crowd3": ("Grandpa (Français (France))", 190),
}


# ————————————————————————————————————————————————————— outils DSP
def load_wav(path):
    with wave.open(path, "rb") as w:
        n = w.getnframes()
        data = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
        ch = w.getnchannels()
    if ch > 1:
        data = data.reshape(-1, ch).mean(axis=1)
    return data


def say(text, who, rate=None, pitch=1.0):
    """Prise de voix enregistrée (cache .cache/<clé>.wav) → numpy (44,1 kHz).

    Le cache vient des enregistrements d’origine ; on n’en crée pas de nouveaux (décision de l’audit :
    on garde les voix existantes). Une réplique absente arrête le script."""
    voice, r = VOICES[who]
    r = rate or r
    key = hashlib.sha1(f"{voice}|{r}|{text}".encode()).hexdigest()[:16]
    wav = os.path.join(CACHE, f"{key}.wav")
    if not os.path.exists(wav):
        raise RuntimeError(f"Réplique absente du cache ({who}, {r}) : « {text} ». Aucune nouvelle voix de synthèse.")
    x = load_wav(wav)
    # retire les silences de début/fin
    idx = np.where(np.abs(x) > 0.01)[0]
    if len(idx):
        x = x[max(0, idx[0] - 200): idx[-1] + 400]
    if pitch != 1.0:
        x = resample(x, pitch)
    return x


def resample(x, factor):
    """Accélère (factor > 1) ou ralentit : change hauteur et durée."""
    n = int(len(x) / factor)
    return np.interp(np.arange(n) * factor, np.arange(len(x)), x).astype(np.float32)


def band(x, lo=None, hi=None, soft=0.15):
    """Filtre passe-bande par FFT (transitions douces)."""
    n = len(x)
    if n == 0:
        return x
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.ones_like(f)
    if lo:
        g *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi:
        g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, n).astype(np.float32)


def convolve(x, ir):
    n = len(x) + len(ir) - 1
    m = 1 << (n - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[:n]
    return y.astype(np.float32)


def reverb(x, secs=1.2, wet=0.35, seed=1, bright=4000):
    rng = np.random.default_rng(seed)
    n = int(secs * SR)
    ir = rng.standard_normal(n).astype(np.float32) * np.exp(-np.linspace(0, 7, n)).astype(np.float32)
    ir = band(ir, 200, bright)
    ir /= np.sqrt((ir ** 2).sum()) + 1e-9
    y = convolve(x, ir)
    out = np.zeros_like(y)
    out[: len(x)] += x * (1 - wet)
    out += y * wet * 1.4
    return out


def drive(x, k=2.0):
    return (np.tanh(x * k) / np.tanh(k)).astype(np.float32)


def pa(x, room=0.4):
    """Voix dans la sono d’une salle, filmée au téléphone."""
    return reverb(drive(band(x, 250, 4200), 2.2) * 0.9, 1.4, room, seed=7)


def phone_mic(x):
    return band(x, 120, 7000)


def whisper(x, seed=3):
    rng = np.random.default_rng(seed)
    y = band(x, 900, 6500) * 0.7
    breath = band(rng.standard_normal(len(x)).astype(np.float32), 2500, 8000) * 0.03
    e = envelope_track(x)
    return y + breath * e


def envelope_track(x, win=0.03):
    w = max(1, int(win * SR))
    e = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, mode="same"))
    return (e / (e.max() + 1e-9)).astype(np.float32)


def noise(dur, seed, lo=None, hi=None, gain=1.0):
    rng = np.random.default_rng(seed)
    return band(rng.standard_normal(int(dur * SR)).astype(np.float32), lo, hi) * gain


def adsr(n, a=0.005, r=0.1):
    e = np.ones(n, dtype=np.float32)
    na, nr = min(n, int(a * SR)), min(n, int(r * SR))
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[n - nr:] *= np.linspace(1, 0, nr)
    return e


class Track:
    def __init__(self, dur):
        self.x = np.zeros(int(dur * SR) + SR, dtype=np.float32)
        self.dur = dur

    def add(self, clip, t, gain=1.0):
        i = int(t * SR)
        if i >= len(self.x):
            return
        j = min(len(self.x), i + len(clip))
        self.x[i:j] += clip[: j - i] * gain

    def fade(self, t0, t1, g0, g1):
        a, b = int(t0 * SR), int(t1 * SR)
        self.x[a:b] *= np.linspace(g0, g1, b - a).astype(np.float32)

    def out(self):
        return self.x[: int(self.dur * SR)]


# ————————————————————————————————————————————————————— sons fabriqués
def claps(dur, density, seed, gain=0.5):
    """Applaudissements : des centaines de claquements bruités."""
    rng = np.random.default_rng(seed)
    t = Track(dur)
    n = int(dur * density)
    for k in range(n):
        at = rng.uniform(0, dur)
        ln = int(SR * rng.uniform(0.008, 0.02))
        c = rng.standard_normal(ln).astype(np.float32) * np.exp(-np.linspace(0, 6, ln)).astype(np.float32)
        t.add(c, at, rng.uniform(0.2, 1.0))
    y = band(t.out(), 600, 9000)
    y *= adsr(len(y), 0.2, min(dur * 0.6, 1.5))
    return y / (np.abs(y).max() + 1e-9) * gain


def babble(dur, seed, gain=0.25):
    """Brouhaha de soirée : des voix de synthèse qui bavardent, étouffées."""
    phrases = [
        "Tu as goûté les mini-burgers ?", "Non mais attends, c'est qui lui ?", "Il est où le bar ?",
        "Moi je dis, la synergie c'est surtout le buffet.", "Ha ha, non mais sérieux !", "Tu bosses à quel étage ?",
        "Elle est trop bien cette soirée.", "On se fait un selfie ?", "C'est open bar jusqu'à quelle heure ?",
        "Le DJ il est en feu !", "J'ai perdu mon badge.", "Vas-y raconte !",
    ]
    rng = np.random.default_rng(seed)
    t = Track(dur)
    who = ["crowd1", "crowd2", "crowd3", "steven", "kelly", "jojo", "max", "pdg"]
    at = -1.0
    while at < dur:
        p = phrases[rng.integers(len(phrases))]
        w = who[rng.integers(len(who))]
        c = say(p, w, pitch=rng.uniform(0.85, 1.15))
        t.add(c, max(0, at), rng.uniform(0.3, 0.8))
        at += rng.uniform(0.25, 0.7)
    y = band(t.out(), 180, 2200)
    y = reverb(y, 1.0, 0.5, seed=seed)[: len(y)]
    return y / (np.abs(y).max() + 1e-9) * gain


def laughs(dur, seed, gain=0.6, n=7):
    rng = np.random.default_rng(seed)
    t = Track(dur)
    bits = ["ha ha ha ha ha", "hi hi hi hi", "ho ho ho", "ha ha ha ha ha ha ha", "hé hé hé"]
    who = ["crowd1", "crowd2", "crowd3", "kelly", "steven", "jojo"]
    for k in range(n):
        c = say(bits[rng.integers(len(bits))], who[k % len(who)], rate=int(rng.uniform(260, 340)), pitch=rng.uniform(0.9, 1.25))
        t.add(c, rng.uniform(0, max(0.1, dur - len(c) / SR)), rng.uniform(0.4, 1.0))
    y = reverb(band(t.out(), 200, 5000), 0.9, 0.35, seed=seed)[: int(dur * SR)]
    y *= adsr(len(y), 0.05, min(1.2, dur / 2))
    return y / (np.abs(y).max() + 1e-9) * gain


def feedback(dur=0.7, f=2730):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * tt * (1 + 0.004 * np.sin(2 * np.pi * 5 * tt))) * np.minimum(1, tt / dur * 3) * np.minimum(1, (dur - tt) * 12)
    return (y * 0.35).astype(np.float32)


def thump(gain=1.0, f0=90, dur=0.35, seed=2):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    body = np.sin(2 * np.pi * (f0 * tt + 30 * (1 - np.exp(-tt * 30)) / 30)) * np.exp(-tt * 14)
    click = noise(dur, seed, 400, 3000)[:n] * np.exp(-tt * 60)
    return ((body + click * 0.6) * gain).astype(np.float32)


def bonk(gain=1.0):
    """BONK de batte en aluminium sur… quelqu’un (cartoon, pas gore)."""
    n = int(0.9 * SR)
    tt = np.arange(n) / SR
    ring = sum(np.sin(2 * np.pi * f * tt) * a for f, a in [(820, 1), (1310, 0.6), (2120, 0.35)]) * np.exp(-tt * 7)
    hit = noise(0.9, 9, 300, 4000)[:n] * np.exp(-tt * 45)
    return ((ring * 0.5 + hit + thump(1, 70, 0.9)[:n]) * gain * 0.6).astype(np.float32)


# ————————————————————————————————————————————————————— musique disco originale
NOTE = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def saw(f, n, detune=0.0):
    tt = np.arange(n) / SR
    y = 2 * ((tt * f * (1 + detune)) % 1) - 1
    return y.astype(np.float32)


def disco(dur, bpm=120, seed=5, lead=True):
    """Morceau disco original : kick 4/4, charleston ouvert, basse en octaves, cordes, cocotte, lead."""
    beat = 60 / bpm
    t = Track(dur)
    rng = np.random.default_rng(seed)
    # progression originale : Am7 – Dm7 – G7 – Cmaj7 (racines en MIDI)
    prog = [(57, [60, 64, 67]), (50, [60, 65, 69]), (55, [59, 62, 65]), (48, [59, 64, 67])]
    kick = thump(1.0, 55, 0.3, 11) * 0.9
    hat = noise(0.18, 12, 7000, None) * np.exp(-np.linspace(0, 9, int(0.18 * SR))).astype(np.float32) * 0.25
    clap = noise(0.2, 13, 900, 6000) * np.exp(-np.linspace(0, 12, int(0.2 * SR))).astype(np.float32) * 0.45
    nb = int(dur / beat) + 1
    for b in range(nb):
        at = b * beat
        bar = b // 4
        root, chord = prog[bar % 4]
        t.add(kick, at)
        t.add(hat, at + beat / 2)
        if b % 2 == 1:
            t.add(clap, at)
        # basse en octaves (croches)
        for e in range(2):
            m = root - 12 + (12 if e == 1 else 0)
            n = int(beat / 2 * 0.85 * SR)
            y = np.sign(np.sin(2 * np.pi * NOTE(m) * np.arange(n) / SR)).astype(np.float32)
            y = band(y, None, 900) * adsr(n, 0.004, 0.05) * 0.32
            t.add(y, at + e * beat / 2)
        # cocotte de guitare sur les doubles croches impaires
        for s in (1, 3):
            n = int(0.06 * SR)
            y = sum(saw(NOTE(c + 12), n) for c in chord) / 3
            y = band(y, 1200, 4000) * adsr(n, 0.001, 0.04) * 0.18
            t.add(y, at + s * beat / 4)
        # cordes : accord tenu, une mesure
        if b % 4 == 0:
            n = int(beat * 4 * SR)
            y = sum(saw(NOTE(c), n, d) + saw(NOTE(c), n, -d) for c in chord for d in (0.004,)) / 6
            y = band(y, 300, 3000) * adsr(n, 0.25, 0.6) * 0.16
            t.add(y, at)
    if lead:
        # mélodie originale (8 mesures, en croches), sur une onde carrée douce
        mel = [76, None, 76, 74, 72, None, 69, None, 74, None, 74, 72, 71, None, 67, None,
               71, None, 72, 74, 76, None, 79, None, 76, 74, 72, None, 72, None, None, None]
        step = beat / 2
        k = 0
        at = beat * 16
        while at < dur:
            m = mel[k % len(mel)]
            if m:
                n = int(step * 0.9 * SR)
                tt = np.arange(n) / SR
                y = np.sign(np.sin(2 * np.pi * NOTE(m) * tt * (1 + 0.003 * np.sin(2 * np.pi * 6 * tt)))).astype(np.float32)
                y = band(y, None, 3500) * adsr(n, 0.01, 0.08) * 0.10
                t.add(y, at)
            at += step
            k += 1
    y = t.out()
    return y / (np.abs(y).max() + 1e-9)


# ————————————————————————————————————————————————————— scénarios
def cue(lines, track, t, who, text, sub=None, fx=None, gain=1.0, rate=None, pitch=1.0, speaker=None, spoken=None):
    x = say(spoken or text, who, rate=rate, pitch=pitch)
    env = envelope_track(x, 0.04)
    if fx:
        x = fx(x)
    track.add(x, t, gain)
    d = len(env) / SR
    lines.append({
        "t0": round(t, 3), "t1": round(t + d, 3), "who": speaker or who, "text": sub if sub is not None else text,
        "env": [round(float(env[int(i * SR / 30)]), 2) for i in range(int(d * 30))],
    })
    return t + d


def vid_micro():
    D = 42.0
    T = Track(D)
    L = []
    T.add(babble(D, 21, 0.22), 0)
    mus = band(disco(D, 122, 3, lead=False), 80, 1800) * 0.22
    T.add(mus * np.concatenate([np.ones(int(2.6 * SR)), np.linspace(1, 0, int(1.2 * SR)), np.zeros(int(D * SR))])[: len(mus)], 0)
    T.add(feedback(0.8), 2.9, 0.5)
    cue(L, T, 0.5, "steven", "Vas-y, le boss va faire son discours.", fx=lambda x: whisper(x, 4), gain=1.2)
    cue(L, T, 3.8, "pdg", "Chers collaborateurs, chères forces vives !", fx=pa)
    cue(L, T, 6.9, "pdg", "On n'est pas là pour être bien… on est là pour être mieux !", "On n’est pas là pour être bien… on est là pour être mieux !", fx=pa)
    T.add(claps(3.0, 260, 31, 0.35), 10.6)
    cue(L, T, 12.4, "pdg", "Et cette année, la synergie… c'est vous !", "Et cette année, la synergie… c’est vous !", fx=pa)
    cue(L, T, 15.0, "steven", "Attends… c'est pas Max, là ?", "Attends… c’est pas Max, là ?", fx=lambda x: whisper(x, 5), gain=1.2)
    cue(L, T, 17.1, "pdg", "Euh… jeune homme ?", fx=lambda x: reverb(band(x, 200, 5000), 1, 0.3), gain=0.8)
    T.add(feedback(0.5, 3150), 18.3, 0.35)
    cue(L, T, 18.9, "max", "Ta synergie, tu peux te la garder !", fx=lambda x: pa(x * 1.2), gain=1.15, rate=180)
    oo = Track(2.2)
    for k, w in enumerate(["crowd1", "crowd2", "crowd3", "kelly"]):
        oo.add(say("Ooooooh !", w, rate=120, pitch=0.9 + k * 0.07), k * 0.08, 0.6)
    T.add(reverb(band(oo.out(), 200, 3500), 1, 0.4), 21.6, 0.55)
    cue(L, T, 23.0, "max", "J'irai te le dire chez toi !", "J’irai te le dire chez toi !", fx=lambda x: pa(x * 1.2), gain=1.15, rate=178)
    T.add(laughs(6.5, 41, 0.55, 9), 25.2)
    cue(L, T, 26.2, "kelly", "Il est complètement fou !", fx=lambda x: phone_mic(x), gain=0.9, pitch=1.04)
    cue(L, T, 28.6, "pdg", "Sécurité !", fx=lambda x: reverb(band(x, 200, 5000), 1, 0.3), gain=0.9, rate=150)
    T.add(feedback(0.4, 2400), 30.1, 0.25)
    cue(L, T, 30.6, "max", "Lâchez-moi ! Je suis chargé de synergie transverse junior !", fx=lambda x: pa(x), gain=1.0, rate=205)
    T.add(laughs(5.5, 43, 0.5, 8), 34.2)
    T.add(claps(4.0, 300, 33, 0.3), 34.6)
    cue(L, T, 37.0, "steven", "Ça part direct en story, ça.", fx=lambda x: whisper(x, 6), gain=1.25)
    cue(L, T, 39.6, "kelly", "Envoie-la-moi !", fx=phone_mic, gain=0.9, pitch=1.04)
    # frottements du téléphone
    for at in (0.1, 14.2, 25.6, 40.8):
        T.add(noise(0.35, int(at * 10), 100, 1500, 0.08) * adsr(int(0.35 * SR), 0.05, 0.2), at)
    return T, L, {}


def vid_dance():
    D = 18.0
    T = Track(D)
    L = []
    bpm = 120
    m = disco(D + 1, bpm, 8, lead=True)
    T.add(band(m, 40, 9000) * 0.55, 0)
    T.add(babble(D, 22, 0.08), 0)
    # chant de la foule sur le refrain (original)
    for k, at in enumerate([2.0, 10.0]):
        ch = Track(1.6)
        for j, w in enumerate(["crowd1", "crowd2", "kelly", "jojo"]):
            ch.add(say("Sy-ner-gie !", w, rate=150, pitch=0.95 + 0.05 * j), j * 0.03, 0.5)
        T.add(reverb(band(ch.out(), 200, 4000), 0.8, 0.3), at, 0.6)
    lyr = [
        (0.0, 3.9, "♪ Sy-ner-gie, sy-ner-gie, ce soir on danse hors budget ! ♪"),
        (8.0, 11.9, "♪ Tableur dans la tête, paillettes aux pieds ! ♪"),
    ]
    for a, b, s in lyr:
        L.append({"t0": a, "t1": b, "who": "lyric", "text": s, "env": []})
    cue(L, T, 4.2, "max", "Gaëtan, lâche-toi !", fx=phone_mic, gain=1.0, rate=200)
    cue(L, T, 6.0, "gaetan", "Regarde, je fais le ventilateur !", fx=phone_mic, gain=0.95, pitch=1.05)
    T.add(laughs(2.0, 51, 0.35, 3), 7.6)
    cue(L, T, 12.1, "max", "Attends, attends… on va t'équiper.", "Attends, attends… on va t’équiper.", fx=phone_mic, gain=1.0)
    cue(L, T, 14.9, "max", "RAMBO !", fx=lambda x: reverb(phone_mic(x), 0.8, 0.25), gain=1.25, rate=150)
    cue(L, T, 16.1, "gaetan", "Rambo la Tisane, au rapport !", fx=phone_mic, gain=1.0, pitch=1.05)
    T.add(laughs(2.4, 52, 0.45, 5), 15.6)
    return T, L, {"bpm": bpm}


# ————————————————————————————————————————————— sonnette : bruitages et chaîne du micro
TAU_ = 2 * np.pi


def env_follow(x, win=0.05, step=0.01, attack=0.02, release=0.8):
    """Enveloppe RMS lissée (attaque/relâchement), calculée à 100 Hz puis interpolée."""
    hop = int(step * SR)
    n = len(x) // hop + 1
    w = int(win * SR)
    rms = np.array([np.sqrt(np.mean(x[i * hop:i * hop + w] ** 2) + 1e-12) if i * hop < len(x) else 0.0 for i in range(n)], dtype=np.float32)
    out = np.zeros_like(rms)
    a_up, a_dn = np.exp(-step / attack), np.exp(-step / release)
    e = rms[0]
    for i, v in enumerate(rms):
        e = a_up * e + (1 - a_up) * v if v > e else a_dn * e + (1 - a_dn) * v
        out[i] = e
    return np.interp(np.arange(len(x)) / hop, np.arange(n), out).astype(np.float32)


def agc(x, target=0.09, max_gain=6.0, attack=0.015, release=1.2):
    """Gain automatique de micro bon marché : il remonte le souffle dans les silences et pompe sur les chocs."""
    e = env_follow(x, attack=attack, release=release)
    g = np.minimum(max_gain, target / (e + 1e-4))
    return (x * g).astype(np.float32)


def engine(dur, rpm, seed, rough=0.35):
    """Moteur à 4 cylindres : harmoniques de la fréquence d’allumage, irrégularités, souffle d’admission."""
    n = int(dur * SR)
    tt = np.arange(n) / SR
    r = np.interp(tt, rpm[0], rpm[1]).astype(np.float32)
    f0 = r / 30.0
    ph = TAU_ * np.cumsum(f0) / SR
    rng = np.random.default_rng(seed)
    y = np.zeros(n, dtype=np.float32)
    for k in range(1, 14):
        y += np.sin(k * ph + rng.uniform(0, 6.28)).astype(np.float32) * (1.0 / k ** 0.75)
    wob = 1 + rough * band(rng.standard_normal(n).astype(np.float32), None, 30) * 6
    y *= wob
    puff = band(rng.standard_normal(n).astype(np.float32), 300, 2600) * (0.5 + 0.5 * np.sin(ph)) ** 4
    return (y * 0.25 + puff * 0.8).astype(np.float32)


def metal_hit(seed, gain=1.0, dur=1.6, freqs=(430, 670, 1130, 1580, 2210, 2900, 3550)):
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    tt = np.arange(n) / SR
    y = np.zeros(n, dtype=np.float32)
    for f in freqs:
        f2 = f * rng.uniform(0.95, 1.05)
        y += np.sin(TAU_ * f2 * tt + rng.uniform(0, 6)).astype(np.float32) * np.exp(-tt * rng.uniform(2.5, 7.0)).astype(np.float32) * rng.uniform(0.3, 1.0)
    burst = rng.standard_normal(n).astype(np.float32) * np.exp(-tt * 28).astype(np.float32)
    return ((y * 0.25 + band(burst, 200, 7000) * 1.0) * gain).astype(np.float32)


def crash(seed=91):
    """Grille en fer forgé arrachée par un SUV : impact, fracas, cliquetis, débris."""
    T = Track(2.6)
    T.add(thump(1.4, 55, 0.6, seed), 0.0)
    T.add(metal_hit(seed + 1, 1.2), 0.0)
    T.add(metal_hit(seed + 2, 0.7, freqs=(520, 910, 1440, 2050, 2780)), 0.06)
    rng = np.random.default_rng(seed + 3)
    for k in range(34):
        at = 0.08 + rng.exponential(0.35)
        if at < 2.4:
            T.add(metal_hit(seed + 10 + k, rng.uniform(0.05, 0.25) * np.exp(-at * 1.2), dur=0.25, freqs=tuple(rng.uniform(900, 4200, 3))), at)
    return T.out()


def step_sound(seed, hard=1.0, grit=0.5):
    n = int(0.16 * SR)
    tt = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    heel = rng.standard_normal(n).astype(np.float32) * np.exp(-tt * 60).astype(np.float32)
    scuff = rng.standard_normal(n).astype(np.float32) * np.exp(-((tt - 0.05) / 0.035) ** 2).astype(np.float32)
    y = band(heel, 150, 3000) * hard + band(scuff, 1500, 6000) * grit * 0.6
    return y.astype(np.float32)


def steps(T, t0, t1, rate, seed, gain, hard=1.0, grit=0.5, jitter=0.12, dist=None):
    rng = np.random.default_rng(seed)
    at = t0
    k = 0
    while at < t1:
        g = gain * (float(dist(at)) if dist else 1.0) * rng.uniform(0.7, 1.1)
        T.add(step_sound(seed * 100 + k, hard, grit), at, g)
        at += (1 / rate) * rng.uniform(1 - jitter, 1 + jitter)
        k += 1


def creak(dur=0.9, seed=5, f0=420, f1=260):
    """Grincement de gond : impulsions dont la cadence glisse, filtrées par une résonance."""
    n = int(dur * SR)
    tt = np.arange(n) / SR
    rate = np.interp(tt, [0, dur], [f0, f1])
    ph = np.cumsum(rate) / SR
    pulses = (np.diff(np.floor(ph), prepend=0) > 0).astype(np.float32)
    rng = np.random.default_rng(seed)
    pulses *= rng.uniform(0.5, 1.0, n).astype(np.float32)
    y = band(pulses, 600, 2600)
    return (y * adsr(n, 0.05, 0.3) * 3.0).astype(np.float32)


def rolling(dur, speed_fn, seed):
    """Pneus sur des pavés : grondement + claquements aux joints (cadence = vitesse / 0,22 m)."""
    n = int(dur * SR)
    tt = np.arange(n) / SR
    v = speed_fn(tt).astype(np.float32)
    rng = np.random.default_rng(seed)
    rumble = band(rng.standard_normal(n).astype(np.float32), 120, 1400) * (0.2 + v) * 0.5
    ph = np.cumsum(v / 0.22) / SR
    clicks = (np.diff(np.floor(ph), prepend=0) > 0).astype(np.float32) * rng.uniform(0.3, 1.0, n).astype(np.float32)
    clicks = band(clicks, 300, 3500) * 6.0 * np.minimum(1.0, v)
    crunch = band(rng.standard_normal(n).astype(np.float32), 1500, 5000) * (v ** 1.5) * 0.15
    return (rumble + clicks + crunch).astype(np.float32)


def stutter(src, at, dur, seed, piece=0.045):
    """Son d’un fichier corrompu : le même petit morceau répété, puis des trous."""
    rng = np.random.default_rng(seed)
    i0 = max(0, int((at - piece) * SR))
    seg = src[i0:i0 + int(piece * SR)].copy()
    out = np.zeros(int(dur * SR) + 1, dtype=np.float32)
    i = 0
    while i < len(out):
        if rng.uniform() < 0.65 and len(seg):
            ln = min(len(seg), len(out) - i)
            out[i:i + ln] = seg[:ln] * rng.uniform(0.4, 1.0)
            i += ln
        else:
            i += int(rng.uniform(0.02, 0.09) * SR)
    return out


def digital_noise(d, seed):
    r = np.random.default_rng(seed)
    y = np.zeros(int(d * SR) + 1, dtype=np.float32)
    i = 0
    while i < len(y):
        ln = int(r.uniform(0.01, 0.07) * SR)
        f = r.uniform(200, 2500)
        m = min(ln, len(y) - i)
        y[i:i + m] = np.sign(np.sin(2 * np.pi * f * np.arange(m) / SR)) * r.uniform(0.01, 0.06)
        i += ln + int(r.uniform(0, 0.06) * SR)
    return y


def vid_cam():
    """DingDong Cam de Gérard : micro mono de sonnette, montage de vid-cam/meta.json (voir vid-cam/scene.js)."""
    with open(os.path.join(HERE, "vid-cam", "meta.json")) as f:
        tl = json.load(f)
    D = tl["duration"]
    seg = {(g["kind"], g.get("id")): g for g in tl["segments"]}
    A, B, C, Dd = seg[("clip", "A")]["t0"], seg[("clip", "B")]["t0"], seg[("clip", "C")]["t0"], seg[("clip", "D")]["t0"]
    T = Track(D)
    L = []
    rng = np.random.default_rng(77)
    # —— fond : vent par rafales (le micro sature un peu), circulation lointaine
    gust = (0.4 + 0.6 * np.clip(band(rng.standard_normal(int(D * SR)).astype(np.float32), None, 0.6) * 30, 0, 1)).astype(np.float32)
    T.add(noise(D, 72, 40, 700, 0.07) * gust, 0)
    T.add(noise(D, 73, 200, 1200, 0.012), 0)
    # —— A (01:15) : le SUV arrive vite par la droite, braque, emboutit le portail, monte l’allée
    na = int(9.4 * SR)
    ta = np.arange(na) / SR
    amp_a = np.interp(ta, [0, 0.5, 1.2, 1.9, 2.6, 3.3, 3.6, 5.0, 7.8, 9.4], [0.05, 0.25, 0.8, 1.0, 0.9, 1.0, 0.75, 0.45, 0.22, 0.18]).astype(np.float32)
    eng = engine(9.4, ([0, 1.0, 2.4, 2.8, 3.3, 3.5, 4.5, 6.8, 7.8, 9.4], [3200, 3600, 2600, 2400, 4200, 3000, 4800, 3800, 1100, 950]), 81)
    T.add(eng[:na] * amp_a * 0.5, A)
    tires = noise(9.4, 82, 400, 4500, 1.0)[:na] * np.interp(ta, [0, 0.6, 1.4, 2.4, 3.2, 3.4, 4.5, 7.8, 8.0], [0, 0.05, 0.25, 0.3, 0.12, 0.05, 0.12, 0.02, 0]).astype(np.float32)
    T.add(tires, A)
    T.add(crash(91), A + 3.3, 1.1)
    L.append({"t0": A + 0.8, "t1": A + 3.2, "who": "sfx", "text": "[moteur qui arrive vite]", "env": []})
    L.append({"t0": A + 3.3, "t1": A + 5.0, "who": "sfx", "text": "[fracas métallique]", "env": []})
    nq = int(0.45 * SR)
    tq = np.arange(nq) / SR
    squeal = np.sin(TAU_ * 2480 * tq * (1 + 0.01 * np.sin(TAU_ * 9 * tq))).astype(np.float32)
    T.add(squeal * adsr(nq, 0.05, 0.2) * 0.02, A + 7.3)
    # —— B (01:29:51) : le SUV en haut, portière ouverte ; à 01:30:02, clac, il dévale l’allée
    def sB(s):
        return B + s
    T.add(thump(0.55, 150, 0.22, 5), sB(11.0))
    T.add(metal_hit(97, 0.15, dur=0.3, freqs=(1800, 2600, 3900)), sB(11.0))
    L.append({"t0": sB(11.0), "t1": sB(11.6), "who": "sfx", "text": "[clac métallique]", "env": []})
    roll = rolling(7.6, lambda tt: 0.26 * tt * np.interp(tt, [0, 7.6], [0.6, 1.4]), 83)
    T.add(roll * np.interp(np.arange(len(roll)) / SR, [0, 2, 7.6], [0.15, 0.3, 1.0]).astype(np.float32) * 0.2, sB(11.0))
    L.append({"t0": sB(12.0), "t1": sB(18.4), "who": "sfx", "text": "[le SUV roule sur les pavés]", "env": []})
    T.add(thump(1.3, 50, 0.8, 6), sB(18.48))

    # —— C (01:36:04) : Max arrive en titubant, la porte s’ouvre, Marie-Christine, la batte, BONK
    def sC(s):
        return C + s
    steps(T, sC(0.2), sC(8.1), 1.55, 301, 0.22, hard=0.9, grit=0.7, jitter=0.2, dist=lambda at: np.interp(at - C, [0, 4.4, 8.1], [1.0, 0.7, 0.45]))
    T.add(noise(0.8, 302, 800, 5000, 0.04) * adsr(int(0.8 * SR), 0.1, 0.4), sC(8.2))
    T.add(metal_hit(303, 0.05, dur=0.2, freqs=(2100, 3300)), sC(7.3))
    T.add(creak(1.1, 304), sC(7.4), 0.05)
    cue(L, T, sC(8.6), "mc", "Philippe-Henri ?!", "Femme, au loin : « Philippe-Henri ?! »", fx=lambda x: reverb(band(x, 300, 3200), 0.9, 0.45, seed=21), gain=0.32, pitch=1.08)
    steps(T, sC(9.3), sC(13.7), 2.4, 305, 0.07, hard=0.35, grit=1.0, jitter=0.1, dist=lambda at: np.interp(at - C, [9.3, 13.7], [0.4, 1.0]))
    cue(L, T, sC(14.0), "mc", "Toi !", "Femme : « TOI ! »", fx=lambda x: reverb(band(x, 300, 3200), 0.6, 0.3, seed=22), gain=0.6, rate=140, pitch=1.06)
    steps(T, sC(14.9), sC(16.9), 2.3, 306, 0.1, hard=0.35, grit=1.0)
    T.add(thump(0.25, 420, 0.08, 307), sC(17.0))
    nw = int(0.9 * SR)
    whoosh = noise(0.9, 308, 600, 3000, 0.05)[:nw] * np.linspace(0.2, 1, nw).astype(np.float32) * adsr(nw, 0.05, 0.2)
    T.add(whoosh, sC(17.05))
    L.append({"t0": sC(17.0), "t1": sC(17.9), "who": "sfx", "text": "[le hayon s’ouvre]", "env": []})
    T.add(metal_hit(309, 0.22, dur=0.5, freqs=(1250, 2870, 4100)), sC(18.4))
    cue(L, T, sC(19.6), "mc", "Softball régional, quatre-vingt-neuf, mon grand.", "Femme : « Softball régional 1989, mon grand. »", fx=lambda x: reverb(band(x, 300, 3400), 0.5, 0.22, seed=23), gain=0.8, pitch=1.06)
    steps(T, sC(21.8), sC(24.4), 2.2, 310, 0.12, hard=0.4, grit=1.0)
    ns = int(0.4 * SR)
    sw = noise(0.4, 311, 400, 2500, 0.18)[:ns] * (np.sin(np.linspace(0, np.pi, ns)) ** 2).astype(np.float32)
    T.add(sw, sC(25.35))
    T.add(thump(1.5, 75, 0.5, 312), sC(25.75))
    T.add(metal_hit(313, 0.35, dur=0.9, freqs=(820, 1310, 2120, 3020)), sC(25.75))
    L.append({"t0": sC(25.75), "t1": sC(26.5), "who": "sfx", "text": "[BONK]", "env": []})
    T.add(thump(0.9, 60, 0.5, 314), sC(26.45))
    T.add(noise(0.6, 315, 300, 3000, 0.06) * adsr(int(0.6 * SR), 0.01, 0.4), sC(26.45))
    # —— D (01:37:02) : au téléphone
    cue(L, T, Dd + 0.6, "mc", "Allô, la police ? J'ai attrapé l'assassin.", "Femme : « Allô, la police ? J’ai attrapé l’assassin. »", fx=lambda x: reverb(band(x, 300, 3200), 0.6, 0.3, seed=24), gain=0.62, pitch=1.06)
    # —— chaîne du micro de sonnette : bande étroite, saturation légère, gain automatique qui pompe, souffle
    y = T.out()
    y = band(y, 260, 3800)
    y = np.tanh(y * 2.2) / 2.2
    y = agc(y, target=0.08, max_gain=2.5)
    y = y + noise(D, 74, 1200, 4000, 0.006)[: len(y)]
    y = np.tanh(y * 1.6) / 1.6
    # —— coupures du fichier : son haché puis silence (mêmes segments que l’image)
    for g in tl["segments"]:
        a0, a1 = int(g["t0"] * SR), int(g["t1"] * SR)
        if g["kind"] in ("cut", "lost", "end"):
            st = stutter(y, g["t0"], g["t1"] - g["t0"], int(g["t0"] * 10))
            y[a0:a1] = st[: a1 - a0] + digital_noise(g["t1"] - g["t0"], int(g["t0"] * 7))[: a1 - a0] * 0.5
        elif g["kind"] == "card":
            y[a0:a1] = 0.0
    T2 = Track(D)
    T2.x[: len(y)] = y
    return T2, L, {}


def vid_rec22():
    D = 51.0
    T = Track(D)
    L = []
    room = band(babble(D, 23, 0.12), 150, 1500)
    T.add(room, 0)
    T.add(band(disco(D, 118, 9, lead=False), 60, 700) * 0.12, 0)
    # la fontaine à chocolat : un glouglou continu
    goo = noise(D, 81, 120, 900, 0.06) * (0.7 + 0.3 * np.sin(np.linspace(0, 160, int(D * SR)))).astype(np.float32)
    T.add(goo, 0)
    # frottements de poche
    for at in (0.0, 11.5, 22.8, 34.6, 44.0, 49.2):
        T.add(noise(0.5, int(at * 7) + 1, 80, 2000, 0.25) * adsr(int(0.5 * SR), 0.05, 0.3), at)
    far = lambda x: reverb(band(x, 280, 3400), 1.1, 0.45, seed=12)
    near = lambda x: whisper(x, 8)
    cue(L, T, 1.0, "jojo", "Frérot, ça enregistre, là ?", "Jojo : « Frérot, ça enregistre, là ? »", fx=near, gain=1.4)
    cue(L, T, 3.2, "max", "Chut !", "Max : « Chut ! »", fx=near, gain=1.4, rate=150)
    cue(L, T, 5.2, "pdg", "Tes copains Corleoni sont venus me menacer dans mon propre bureau !", "Le PDG : « Tes copains Corleoni sont venus me menacer dans mon propre bureau ! »", fx=far, gain=0.75)
    cue(L, T, 10.6, "enzo", "C'est des partenaires business, papa !", "Enzo : « C’est des partenaires business, papa ! »", fx=far, gain=0.75)
    cue(L, T, 13.8, "pdg", "Des partenaires ? Ils m'ont offert une tête de cheval… en pâte d'amande !", "Le PDG : « Des partenaires ? Ils m’ont offert une tête de cheval… en pâte d’amande ! »", fx=far, gain=0.75)
    cue(L, T, 19.4, "jojo", "Ha ! En pâte d'amande !", "Jojo : « Ha ! En pâte d’amande ! » (pouffe)", fx=near, gain=1.2, pitch=1.05)
    cue(L, T, 21.6, "enzo", "Enzo a un business plan, papa. Enzo va tout rembourser.", "Enzo : « Enzo a un business plan, papa. Enzo va tout rembourser. »", fx=far, gain=0.75)
    cue(L, T, 26.4, "pdg", "Je te raye du testament. Pas un centime.", "Le PDG : « Je te raye du testament. Pas un centime. »", fx=far, gain=0.8, rate=150)
    cue(L, T, 30.8, "enzo", "Tu vas le regretter, je te le jure !", "Enzo : « Tu vas le regretter, je te le jure ! »", fx=far, gain=0.85, rate=200)
    cue(L, T, 34.4, "jojo", "Chut, chut, il va nous entendre…", "Jojo : « Chut, chut, il va nous entendre… »", fx=near, gain=1.4)
    gig = Track(9)
    for k in range(6):
        gig.add(say(["pfff hi hi hi", "hi hi hi hi hi", "pfffrt ha ha", "hiii hi hi"][k % 4], "jojo", rate=300, pitch=1.1 + 0.04 * k), k * 1.25, 0.8)
    for k in range(3):
        gig.add(say("ha ha ha", "max", rate=280, pitch=1.05), 2.5 + k * 1.6, 0.5)
    T.add(whisper(gig.out(), 9) * 1.3, 37.0)
    L.append({"t0": 37.0, "t1": 40.6, "who": "sfx", "text": "(fou rire étouffé)", "env": []})
    cue(L, T, 40.8, "max", "Jojo, arrête !", "Max : « Jojo, arrête ! »", fx=near, gain=1.3)
    T.add(noise(0.6, 90, 60, 900, 0.5) * adsr(int(0.6 * SR), 0.02, 0.4), 43.2)  # doigt sur le micro
    cue(L, T, 45.2, "jojo", "Oups. J'ai trempé mon doigt dans le chocolat.", "Jojo : « Oups. J’ai trempé mon doigt dans le chocolat. »", fx=near, gain=1.3)
    T.fade(49.6, 51.0, 1, 0)
    return T, L, {}


SCENES = {"vid-micro": vid_micro, "vid-dance": vid_dance, "vid-cam": vid_cam, "vid-rec22": vid_rec22}


def main():
    vid = sys.argv[1]
    T, L, meta = SCENES[vid]()
    y = T.out()
    peak = np.abs(y).max() + 1e-9
    y = np.tanh(y / peak * 1.3) / np.tanh(1.3) * 0.89
    os.makedirs(os.path.join(HERE, vid, "assets"), exist_ok=True)
    with wave.open(os.path.join(HERE, vid, "assets", "mix.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
    L.sort(key=lambda c: c["t0"])
    for a, b in zip(L, L[1:]):
        if a["who"] not in ("sfx", "lyric") and b["who"] not in ("sfx", "lyric") and a["t1"] > b["t0"] + 0.05:
            print(f"  ! chevauchement : « {a['text']} » finit à {a['t1']} s, « {b['text']} » commence à {b['t0']} s")
    with open(os.path.join(HERE, vid, "assets", "cues.js"), "w") as f:
        f.write("window.CUES = " + json.dumps(L, ensure_ascii=False) + ";\nwindow.META = " + json.dumps(meta) + ";\n")
    print(f"{vid} : {len(L)} répliques, {T.dur:.1f} s")


if __name__ == "__main__":
    main()
