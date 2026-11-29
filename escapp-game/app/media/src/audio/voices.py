"""Voix de synthèse (commande macOS `say`) + traitement « téléphone » + fonds sonores.

Les messages vocaux sont SECRETS : ils vont dans media/out/audio/<id de l’item>.m4a et ne sont
servis par /api/games/CODE/media/audio:<id> qu’une fois l’item livré.

Un script est une liste d’éléments :
  "phrase"                    → dite par la voix du personnage
  ("pause", s)                → silence (le fond continue)
  ("breath", s)               → respiration
  ("sfx", nom, gain)          → bruitage ponctuel (meow, beep, kevin…)
  ("say", texte_dit, texte_transcrit) → quand la prononciation doit différer de la transcription
"""
from __future__ import annotations

import hashlib
import os
import shutil
import subprocess
import tempfile

import numpy as np

import instruments as I
from dsp import (SR, TAU, Track, bp, compress, drive, expdecay, fft_band, hp, lp, noise, pink, read_wav, rng, secs,
                 sine, t_axis)

# personnage → (voix macOS, débit mots/min, hauteur, tempo)
CAST = {
    "camille": ("Flo (Français (France))", 205, 1.04, 1.0),
    "maman": ("Grandma (Français (France))", 178, 1.07, 1.0),
    "jojo": ("Eddy (Français (France))", 200, 1.08, 1.02),
    "avocat": ("Grandpa (Français (France))", 150, 0.94, 0.97),
    "pdg": ("Jacques", 178, 0.9, 1.0),
    "max": ("Thomas", 195, 1.0, 1.0),
    "enzo": ("Rocko (Français (France))", 200, 1.06, 1.0),
    "rh": ("Shelley (Français (France))", 185, 1.0, 1.0),
}

CACHE = os.path.join(os.path.dirname(__file__), ".cache")


def tts(who: str, text: str, rate_mul: float = 1.0) -> np.ndarray:
    voice, rate, pitch, tempo = CAST[who]
    os.makedirs(CACHE, exist_ok=True)
    key = f"{who}-{int(rate * rate_mul)}-" + hashlib.sha1(f"{voice}|{pitch}|{tempo}|{text}".encode()).hexdigest()[:16]
    out = os.path.join(CACHE, key + ".wav")
    if not os.path.exists(out):
        with tempfile.TemporaryDirectory() as td:
            raw = os.path.join(td, "raw.wav")
            subprocess.run(["say", "-v", voice, "-r", str(int(rate * rate_mul)), "-o", raw,
                            "--data-format=LEI16@22050", text], check=True)
            af = f"asetrate={int(22050 * pitch)},aresample=44100,atempo={tempo / pitch:.4f}"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", af, "-ac", "1", out], check=True)
    x = read_wav(out)
    # retire les silences de bord laissés par la synthèse
    thr = 0.01 * np.abs(x).max()
    nz = np.where(np.abs(x) > thr)[0]
    if len(nz):
        x = x[max(0, nz[0] - secs(0.02)): nz[-1] + secs(0.05)]
    return x


def breath(d=0.45, seed=0, gain=1.0):
    t = t_axis(d)
    env = np.sin(np.pi * t / d) ** 1.6
    x = bp(noise(d, 300 + seed), 600, 2400) * env
    x += 0.4 * bp(noise(d, 400 + seed), 2400, 5000) * env ** 2
    return x * 0.05 * gain


# ————————————————————————————————————————————————————————— fonds sonores (mono, avant le filtre téléphone)

def bed(kind: str, d: float, seed: int = 0) -> np.ndarray:
    r = rng(500 + seed)
    tr = Track(d, ch=1)
    base = pink(d, 600 + seed)
    if kind == "urgences":
        tr.mix(fft_band(base, 200, 2500), 0.01)
        tr.mix(lp(I.crowd(d, seed=601 + seed, density=0.5), 1500), 0.008)
        t = 0.4
        while t < d:  # moniteur cardiaque au loin
            tr.add(t, I.heart_monitor_beep(), 0.012)
            t += 0.92
        for t0 in r.uniform(2, max(3, d - 2), size=max(1, int(d / 25))):  # chariot qui grince
            tr.add(t0, bp(noise(1.2, int(t0)), 1500, 5000) * np.abs(np.sin(TAU * 9 * t_axis(1.2))) ** 4 * np.sin(np.pi * t_axis(1.2) / 1.2), 0.012)
        for t0 in r.uniform(5, max(6, d - 3), size=max(1, int(d / 40))):  # appel au micro : deux notes de carillon
            tr.add(t0, I.glass(660, 0.8), 0.01)
            tr.add(t0 + 0.35, I.glass(523, 1.0), 0.01)
    elif kind == "parking":
        tr.mix(lp(base, 700), 0.025)
        for t0 in r.uniform(1, max(2, d - 4), size=max(1, int(d / 18))):
            car = I.engine(3.5, rev=lambda tt: 38 + 10 * np.sin(np.pi * tt / 3.5)) * np.sin(np.pi * t_axis(3.5) / 3.5) ** 2
            tr.add(t0, car, 0.03)
    elif kind == "cuisine_maman":
        tr.mix(fft_band(base, 100, 1800), 0.006)
        tr.mix(lp(I.crowd(d, seed=610 + seed, density=0.4), 900), 0.006)  # la télé dans le salon
        t = 0.2
        while t < d:  # horloge de cuisine
            tr.add(t, I.wood(2400 if int(t) % 2 else 2100, 0.03), 0.008)
            t += 1.0
    elif kind == "cuisine_bruno":
        tr.mix(fft_band(base, 100, 1500), 0.005)
        sizzle = hp(noise(d, 620 + seed), 3000)
        pops = (r.random(secs(d)) > 0.9993).astype(float)
        pops = np.convolve(pops, np.exp(-np.arange(200) / 30), mode="same")
        tr.mix(sizzle * (0.004 + 0.06 * pops), 1.0)
        tr.mix(sine(55, d) * 0.002 + sine(110, d) * 0.001)  # frigo
    elif kind == "bureau_avocat":
        tr.mix(fft_band(base, 80, 1200), 0.004)
        t = 0.3
        k = 0
        while t < d:  # pendule : tic… tac…
            tr.add(t, I.wood(1100 if k % 2 else 900, 0.06), 0.014)
            t += 1.0
            k += 1
    elif kind == "soiree":
        from music import dance
        m = dance().mean(axis=1)
        reps = int(np.ceil(d / (len(m) / SR))) + 1
        m = np.tile(m, reps)[: secs(d)]
        tr.mix(lp(m, 350, 2), 0.25)
        tr.mix(lp(I.crowd(d, seed=630 + seed), 2200), 0.02)
    elif kind == "silence":
        tr.mix(fft_band(base, 100, 3000), 0.003)
    return tr.buf


SFX = {
    "meow": lambda: I.meow(),
    "beep": lambda: I.heart_monitor_beep(),
    "gulp": lambda: sine(lambda t: 300 + 500 * t / 0.12, 0.12) * expdecay(secs(0.12), 0.04),
    "laugh": lambda: None,  # rendu via tts
}


def phone(x: np.ndarray, quality: float = 1.0) -> np.ndarray:
    """Passe-bande téléphone + légère saturation + compression."""
    y = bp(x, 290, 3500 if quality >= 1 else 3000, order=4)
    y = drive(y * 2.2, 1.6) / 2.2
    y = compress(y / (np.abs(y).max() + 1e-9), thresh_db=-20, ratio=3.5, makeup_db=4)
    return y


def render(who: str, script: list, scene: str, seed: int = 0, gap=(0.18, 0.42), fit: float | None = None,
           phone_fx: bool = True, whisper: bool = False):
    """Rend un message vocal. Renvoie (signal, transcription)."""
    r = rng(900 + seed)
    parts = []
    words = []
    lead = 0.35
    parts.append(np.zeros(secs(lead)))
    for el in script:
        if isinstance(el, str):
            v = tts(who, el)
            if whisper:
                v = hp(v, 900) * 0.7 + 0.3 * bp(noise(len(v) / SR, 950), 1500, 5000) * np.abs(v).max() * 0.15
            parts.append(v)
            words.append(el)
            parts.append(np.zeros(secs(r.uniform(*gap))))
        elif el[0] == "say":
            parts.append(tts(who, el[1]))
            words.append(el[2])
            parts.append(np.zeros(secs(r.uniform(*gap))))
        elif el[0] == "pause":
            parts.append(np.zeros(secs(el[1])))
        elif el[0] == "breath":
            parts.append(breath(el[1], seed=len(parts)) * 3)
        elif el[0] == "sfx":
            s = SFX[el[1]]()
            parts.append(s * el[2] / (np.abs(s).max() + 1e-9))
    voice = np.concatenate(parts + [np.zeros(secs(0.5))])
    voice = voice / (np.abs(voice).max() + 1e-9)
    if fit:
        # ajuste la durée totale à l’étiquette affichée (« 0:05 ») : tempo puis bourrage.
        cur = len(voice) / SR
        if cur > fit + 0.4:
            voice = _atempo(voice, min(1.3, cur / fit))
        if len(voice) / SR < fit:
            voice = np.concatenate([voice, np.zeros(secs(fit) - len(voice))])
    d = len(voice) / SR
    bg = bed(scene, d, seed)
    mix = voice * 0.8 + bg * 4.0
    out = phone(mix) if phone_fx else mix
    # petit « clac » de début et de fin d’enregistrement
    n = secs(0.006)
    out[:n] *= np.linspace(0, 1, n)
    out[-secs(0.02):] *= np.linspace(1, 0, secs(0.02))
    return out, " ".join(words)


def _atempo(x, f):
    with tempfile.TemporaryDirectory() as td:
        from dsp import write_wav
        a, b = os.path.join(td, "a.wav"), os.path.join(td, "b.wav")
        write_wav(a, x / (np.abs(x).max() + 1e-9) * 0.9)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", a, "-af", f"atempo={f:.4f}", b], check=True)
        return read_wav(b)


def clear_cache():
    shutil.rmtree(CACHE, ignore_errors=True)
