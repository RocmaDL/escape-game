#!/usr/bin/env python3
"""Bandes-son des vidéos de « L’Afterwork » (voix `say`, foule, rires, musique disco ORIGINALE).

Usage : python3 audio.py <itemId>
Écrit <itemId>/assets/mix.wav (mono 44,1 kHz) et <itemId>/assets/cues.js
(répliques horodatées + enveloppe de la voix pour animer les bouches et les sous-titres).
Tout est déterministe (graines fixes) ; les voix sont mises en cache dans .cache/.
"""
import hashlib
import json
import os
import subprocess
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
    """Synthèse `say` → numpy (44,1 kHz), mise en cache."""
    voice, r = VOICES[who]
    r = rate or r
    os.makedirs(CACHE, exist_ok=True)
    key = hashlib.sha1(f"{voice}|{r}|{text}".encode()).hexdigest()[:16]
    wav = os.path.join(CACHE, f"{key}.wav")
    if not os.path.exists(wav):
        aiff = os.path.join(CACHE, f"{key}.aiff")
        subprocess.run(["say", "-v", voice, "-r", str(r), "-o", aiff, text], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", aiff, "-ar", str(SR), "-ac", "1", wav], check=True)
        os.remove(aiff)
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


def vid_cam():
    D = 72.0
    T = Track(D)
    L = []
    rng = np.random.default_rng(77)
    # micro de sonnette : souffle, grillons, vent
    hiss = noise(D, 71, 2000, 9000, 0.02)
    T.add(hiss, 0)
    wind = noise(D, 72, 60, 500, 0.05) * (0.6 + 0.4 * np.sin(np.linspace(0, 9, int(D * SR)))).astype(np.float32)
    T.add(wind, 0)
    for k in range(70):
        at = rng.uniform(0, D)
        n = int(0.05 * SR)
        y = np.sin(2 * np.pi * 4300 * np.arange(n) / SR).astype(np.float32) * adsr(n, 0.005, 0.03) * 0.02
        for r in range(3):
            T.add(y, at + r * 0.07)
    # segment A/B (0–24 s) : portière qui grince, frein qui lâche, le SUV roule
    T.add(band(say("couic", "secu", rate=90, pitch=0.6), 400, 3000) * 0.15, 3.0)
    T.add(band(say("couiiic", "secu", rate=80, pitch=0.55), 400, 3000) * 0.12, 8.2)
    T.add(thump(0.5, 140, 0.25, 5), 12.6)  # clac
    roll = noise(11.5, 73, 80, 1600, 0.0)
    rr = noise(11.5, 74, 100, 2500, 1.0) * np.linspace(0.02, 0.35, int(11.5 * SR)).astype(np.float32)
    rr *= (0.7 + 0.3 * np.abs(np.sin(np.linspace(0, 60, len(rr))))).astype(np.float32)
    T.add(rr + roll, 13.0)
    T.add(thump(1.2, 50, 0.8, 6), 23.6)
    # coupure : bruit numérique
    def digital(d, seed):
        r = np.random.default_rng(seed)
        y = np.zeros(int(d * SR), dtype=np.float32)
        i = 0
        while i < len(y):
            ln = int(r.uniform(0.01, 0.09) * SR)
            f = r.uniform(200, 3000)
            y[i:i + ln] = np.sign(np.sin(2 * np.pi * f * np.arange(min(ln, len(y) - i)) / SR)) * r.uniform(0.02, 0.12)
            i += ln + int(r.uniform(0, 0.05) * SR)
        return y
    T.fade(23.9, 24.0, 1, 0)
    T.fade(24.0, 29.0, 0, 0)
    T.add(digital(5.0, 75), 24.0)
    # segment C (29–37) : la Clio arrive, portière, pas sur le gravier
    T.add(noise(4, 76, 40, 400, 0.25) * adsr(int(4 * SR), 1.5, 1.5), 29.0)
    T.add(thump(0.5, 160, 0.2, 7), 33.2)
    for k in range(10):
        T.add(noise(0.12, 80 + k, 800, 5000, 0.08) * adsr(int(0.12 * SR), 0.005, 0.1), 33.8 + k * 0.42)
    T.fade(36.95, 37.0, 1, 0)
    T.fade(37.0, 37.5, 0, 0)
    T.add(digital(0.5, 77), 37.0)
    # segment D1 (37,5–47) : porte de la maison, elle sort
    T.add(thump(0.4, 200, 0.2, 8), 43.6)
    cue(L, T, 44.6, "mc", "Philippe-Henri ?!", "Femme : « Philippe-Henri ?! »", fx=lambda x: band(x, 300, 3200), gain=0.6, pitch=1.08)
    cue(L, T, 46.0, "mc", "Toi !", "Femme : « TOI ! »", fx=lambda x: band(x, 300, 3200), gain=0.7, rate=140, pitch=1.06)
    T.fade(46.95, 47.0, 1, 0)
    T.fade(47.0, 47.5, 0, 0)
    T.add(digital(0.5, 78), 47.0)
    # segment D2 (47,5–64) : coffre, batte, BONK
    T.add(thump(0.35, 300, 0.15, 9), 50.4)
    T.add(band(say("clonk", "secu", rate=90, pitch=0.8), 300, 3000) * 0.2, 52.0)
    cue(L, T, 53.4, "mc", "Softball régional, quatre-vingt-neuf, mon grand.", "Femme : « Softball régional 1989, mon grand. »", fx=lambda x: band(x, 300, 3200), gain=0.6, pitch=1.06)
    T.add(noise(0.4, 79, 300, 3000, 0.25) * np.linspace(0.2, 1, int(0.4 * SR)).astype(np.float32), 60.8)
    T.add(bonk(1.0), 61.5)
    L.append({"t0": 61.5, "t1": 62.9, "who": "sfx", "text": "[BONK]", "env": []})
    T.add(thump(0.6, 80, 0.4, 10), 62.4)
    # D3 (64–69) : téléphone
    cue(L, T, 64.4, "mc", "Allô, la police ? J'ai attrapé l'assassin.", "Femme : « Allô, la police ? J’ai attrapé l’assassin. »", fx=lambda x: band(x, 300, 3200), gain=0.55, pitch=1.06)
    T.fade(68.95, 69.0, 1, 0)
    T.fade(69.0, 72.0, 0, 0)
    T.add(digital(3.0, 79), 69.0)
    L.append({"t0": 13.4, "t1": 16.5, "who": "sfx", "text": "[clac métallique… gravier qui crisse]", "env": []})
    L.append({"t0": 23.5, "t1": 24.0, "who": "sfx", "text": "[choc sourd]", "env": []})
    L.append({"t0": 29.5, "t1": 32.5, "who": "sfx", "text": "[moteur de petite voiture, portière]", "env": []})
    return T, L, {}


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
