#!/usr/bin/env python3
"""Sons système manquants (audit 01, lot 6) → public/audio/<nom>.m4a|mp3 + public/audio/manifest.json.

    python3 media/src/audio/sons_systeme.py

numpy et ffmpeg seulement (le reste de media/src/audio dépend de scipy, absent sous Linux ici).
- charge       : branchement au démarrage, carillon de verre à deux notes (0,9 s)
- faceid-fail  : Face ID raté, deux petits coups sourds façon retour haptique (0,3 s) ; iOS ne joue pas de son,
                 celui-ci sert aux appareils sans vibration et se joue bas
- busy         : tonalité d’occupation française, 440 Hz, 0,5 s / 0,5 s (boucle de 1 s)
- repondeur    : annonce d’accueil de la messagerie de Max (prise existante vm-annonce, aucune nouvelle voix)
Les sons déjà présents (sent, recv, dial = retour d’appel 440 Hz 1,5 s / 3,5 s, pickup, hangup) ne changent pas.
"""
import json
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
PUB = os.path.join(APP, "public", "audio")


def t_axis(d):
    return np.arange(int(d * SR)) / SR


def band(x, lo=None, hi=None):
    n = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.ones_like(f)
    if lo:
        g *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi:
        g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, n)


def room(x, wet=0.12, d=0.5, seed=3):
    rng = np.random.default_rng(seed)
    n = int(d * SR)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 8, n))
    ir = band(ir, 300, 9000)
    ir /= np.sqrt((ir ** 2).sum()) + 1e-9
    m = 1 << (len(x) + n).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)[: len(x)]
    return x * (1 - wet) + y * wet * 2.0


def bell(f, d, partials=((1.0, 1.0, 1.0), (2.76, 0.35, 1.8), (5.4, 0.12, 3.0), (8.9, 0.05, 4.5))):
    t = t_axis(d)
    y = np.zeros_like(t)
    for ratio, amp, dec in partials:
        y += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t * 6.0 * dec)
    att = np.minimum(1, t / 0.004)
    return y * att


def place(total, items):
    y = np.zeros(int(total * SR))
    for at, x, g in items:
        i = int(at * SR)
        j = min(len(y), i + len(x))
        y[i:j] += x[: j - i] * g
    return y


def charge():
    y = place(0.95, [(0.0, bell(1318.5, 0.9), 0.55), (0.1, bell(1975.5, 0.85), 0.45)])
    return room(y, 0.18)


def faceid_fail():
    def thup():
        t = t_axis(0.12)
        body = np.sin(2 * np.pi * (85 * t + 40 * (1 - np.exp(-t * 60)) / 60)) * np.exp(-t * 45)
        click = band(np.random.default_rng(5).standard_normal(len(t)), 1500, 5000) * np.exp(-t * 400) * 0.15
        return body + click
    return place(0.32, [(0.0, thup(), 0.8), (0.12, thup(), 0.65)])


def busy():
    t = t_axis(1.0)
    gate = ((t % 1.0) < 0.5).astype(float)
    ramp = np.clip(np.minimum(t % 1.0, 0.5 - (t % 1.0)) / 0.006, 0, 1) * gate
    y = np.sin(2 * np.pi * 440 * t) * ramp
    return band(y, 300, 3400)


def norm(x, peak_db=-3.0):
    return x / (np.abs(x).max() + 1e-9) * 10 ** (peak_db / 20)


def write(name, x, kbps=64):
    with tempfile.TemporaryDirectory() as td:
        wav = os.path.join(td, "x.wav")
        with wave.open(wav, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
        base = os.path.join(PUB, name)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "aac", "-b:a", f"{kbps}k", "-movflags", "+faststart", base + ".m4a"], check=True)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", f"{kbps}k", base + ".mp3"], check=True)
    return len(x) / SR


def main():
    man_path = os.path.join(PUB, "manifest.json")
    with open(man_path) as f:
        man = json.load(f)
    out = {
        "charge": (norm(charge(), -4.0), False),
        "faceid-fail": (norm(faceid_fail(), -8.0), False),
        "busy": (norm(busy(), -10.0), True),
    }
    for name, (x, loop) in out.items():
        d = write(name, x)
        man[name] = {"src": f"/audio/{name}", "dur": round(d, 3), "loop": loop}
        print(f"public/audio/{name}.m4a|mp3 : {d:.2f} s")
    # annonce du répondeur : la prise existante, rendue publique (aucune information sensible)
    src = os.path.join(HERE, "takes", "vm-annonce.m4a")
    if os.path.exists(src):
        for ext, codec in ((".m4a", ["-c:a", "copy"]), (".mp3", ["-c:a", "libmp3lame", "-b:a", "64k"])):
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, *codec, os.path.join(PUB, "repondeur" + ext)], check=True)
        d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src], capture_output=True, text=True).stdout)
        man["repondeur"] = {"src": "/audio/repondeur", "dur": round(d, 3), "loop": False}
        print(f"public/audio/repondeur.m4a|mp3 : {d:.2f} s")
    with open(man_path, "w") as f:
        json.dump(man, f, indent=1, ensure_ascii=False)
        f.write("\n")


if __name__ == "__main__":
    main()
