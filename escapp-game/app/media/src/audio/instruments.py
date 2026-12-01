"""Instruments synthétiques (tous originaux) utilisés par build.py."""
from __future__ import annotations

import numpy as np
from scipy import signal

from dsp import (SR, TAU, additive, bp, expdecay, hp, lp, noise, rng, saw, secs, sine, t_axis, tv_lp)


# ————————————————————————————————————————————————————————— percussions mélodiques

def vibe(f, d=1.2, bright=1.0, trem=5.5, seed=0):
    """Vibraphone doux (lames + trémolo léger)."""
    x = additive(f, d, [(1, 1.0, d * 0.55), (4.0, 0.25 * bright, 0.18), (10.0, 0.06 * bright, 0.05)], seed)
    t = t_axis(d)
    x *= 1 - 0.18 * (0.5 + 0.5 * np.sin(TAU * trem * t))
    return x * expdecay(len(x), d * 0.9, 0.003)


def glass(f, d=0.9, seed=0):
    """Verre / clochette : partiels inharmoniques."""
    x = additive(f, d, [(1, 1.0, d * 0.45), (2.32, 0.45, d * 0.2), (4.25, 0.22, d * 0.1), (6.63, 0.1, 0.05)], seed)
    return x * expdecay(len(x), d, 0.0015)


def bell(f, d=2.0, seed=0):
    """Petite cloche (partiels de cloche de table)."""
    x = additive(f, d, [(1, 1.0, d * 0.5), (2.0, 0.55, d * 0.35), (2.76, 0.35, d * 0.25), (5.4, 0.18, d * 0.12),
                        (8.93, 0.08, 0.06), (0.5, 0.25, d * 0.6)], seed)
    return x * expdecay(len(x), d, 0.001)


def wood(f=900, d=0.12, seed=3):
    """Bloc de bois / « toc »."""
    x = sine(f, d) * expdecay(secs(d), 0.025, 0.0008)
    x += 0.5 * sine(f * 2.7, d) * expdecay(secs(d), 0.01, 0.0005)
    x += 0.25 * bp(noise(d, seed), f, f * 4) * expdecay(secs(d), 0.006, 0.0003)
    return x


def pluck(f, d=0.8, damp=0.5, bright=0.7, seed=4):
    """Corde pincée (Karplus-Strong)."""
    n = secs(d)
    N = max(2, int(round(SR / f)))
    exc = rng(seed).uniform(-1, 1, N)
    exc = lp(exc, 800 + 9000 * bright, 1)
    x = np.zeros(n)
    x[:N] = exc
    # y[n] = x[n] + g*(y[n-N] + y[n-N-1])/2
    g = 0.5 * (0.996 - 0.02 * (1 - damp))
    a = np.zeros(N + 2)
    a[0] = 1
    a[N] = -g
    a[N + 1] = -g
    y = signal.lfilter([1.0], a, x)
    return y / (np.abs(y).max() + 1e-9) * expdecay(n, d * 0.6, 0.0)


def pizz(f, d=0.35, seed=5):
    """Pizzicato (contrebasse/violoncelle) : corde très amortie."""
    x = pluck(f, d, damp=0.0, bright=0.35, seed=seed)
    return lp(x, 1800, 2) * expdecay(len(x), d * 0.35, 0.002)


# ————————————————————————————————————————————————————————— cuivres, cordes, synthés

def brass(f, d, vib=5.2, vib_depth=0.006, bright=1.0, att=0.035, seed=0):
    """Cuivre synthétique : dent de scie + filtre qui s’ouvre à l’attaque."""
    n = secs(d)
    t = np.arange(n) / SR
    fv = f * (1 + vib_depth * np.sin(TAU * vib * t) * np.clip(t / 0.25, 0, 1))
    fv *= 1 - 0.02 * np.exp(-t / 0.03)  # attaque légèrement par en dessous
    x = additive(fv, d, [(k, 1 / k, None) for k in range(1, 22)], seed)
    cut = 500 + (2600 * bright) * (1 - np.exp(-t / att)) * (0.75 + 0.25 * np.exp(-t / 0.3))
    y = tv_lp(x, cut)
    env = np.minimum(1, t / att) * np.minimum(1, (d - t) / 0.06).clip(0, 1)
    return y * env


def strings(freqs, d, att=0.4, rel=0.5, cut=3200, seed=0):
    """Nappe de cordes (dents de scie désaccordées)."""
    n = secs(d)
    t = np.arange(n) / SR
    out = np.zeros(n)
    r = rng(seed)
    for f in freqs:
        for det in (-0.006, 0.0, 0.0065):
            vib = 1 + 0.003 * np.sin(TAU * r.uniform(4.5, 6) * t + r.uniform(0, TAU))
            out += saw(f * (1 + det) * vib, d, nh=int(min(30, 9000 / f)))
    out = lp(out, cut, 2)
    env = np.minimum(1, t / att) * np.clip((d - t) / rel, 0, 1)
    return out * env / (len(freqs) * 3)


def organ_stab(freqs, d=0.18):
    out = sum(additive(f, d, [(1, 1, None), (2, 0.5, None), (3, 0.25, None), (4, 0.12, None)]) for f in freqs)
    return out * expdecay(secs(d), d * 0.5, 0.003) / len(freqs)


def lead(f, d, seed=0):
    """Lead disco (carré filtré + léger vibrato)."""
    n = secs(d)
    t = np.arange(n) / SR
    fv = f * (1 + 0.005 * np.sin(TAU * 5.8 * t) * np.clip((t - 0.12) / 0.2, 0, 1))
    x = additive(fv, d, [(k, 1 / k, None) for k in range(1, 18, 2)] + [(2, 0.2, None)], seed)
    x = lp(x, 3800, 2)
    env = np.minimum(1, t / 0.01) * (0.75 + 0.25 * np.exp(-t / 0.15)) * np.clip((d - t) / 0.04, 0, 1)
    return x * env


def synth_bass(f, d, cut=1200):
    n = secs(d)
    t = np.arange(n) / SR
    x = additive(f, d, [(k, 1 / k, None) for k in range(1, 16)])
    x = tv_lp(x, 300 + cut * np.exp(-t / 0.08))
    return x * np.minimum(1, t / 0.004) * np.clip((d - t) / 0.02, 0, 1)


# ————————————————————————————————————————————————————————— batterie

def kick(d=0.45, punch=1.0):
    t = t_axis(d)
    f = 45 + 110 * np.exp(-t / 0.035)
    x = np.sin(TAU * np.cumsum(f) / SR) * expdecay(len(t), 0.18, 0.001)
    x += 0.3 * punch * hp(noise(d, 11), 2000) * expdecay(len(t), 0.004, 0.0003)
    return x


def snare(d=0.25, seed=12, tone=190):
    t = t_axis(d)
    x = 0.8 * bp(noise(d, seed), 1200, 9000) * expdecay(len(t), 0.07, 0.0008)
    x += 0.5 * np.sin(TAU * tone * t) * expdecay(len(t), 0.04, 0.0008)
    return x


def hat(d=0.05, open_=False, seed=13):
    d = 0.3 if open_ else d
    x = hp(noise(d, seed), 7000, 2)
    return x * expdecay(secs(d), 0.11 if open_ else 0.018, 0.0005)


def clap(seed=14):
    d = 0.3
    t = t_axis(d)
    env = np.zeros(len(t))
    for k, off in enumerate((0, 0.011, 0.022)):
        i = secs(off)
        env[i:] += np.exp(-(t[: len(t) - i]) / 0.006) * (0.8 if k < 2 else 1)
    env += 0.6 * np.exp(-t / 0.09) * (t > 0.022)
    return bp(noise(d, seed), 900, 3500) * env


def roll(d, seed=15, crescendo=True, rate=26.0):
    """Roulement de caisse claire (frappes rapides + bruit continu)."""
    n = secs(d)
    t = np.arange(n) / SR
    base = bp(noise(d, seed), 1500, 8000)
    pulses = 0.55 + 0.45 * np.abs(np.sin(np.pi * rate * t)) ** 6
    env = (t / d) ** 1.4 if crescendo else np.ones(n)
    return base * pulses * (0.15 + 0.85 * env)


def timpani(f=98.0, d=1.6, seed=16):
    t = t_axis(d)
    fv = f * (1 + 0.04 * np.exp(-t / 0.05))
    x = additive(fv, d, [(1, 1, d * 0.5), (1.5, 0.45, d * 0.25), (1.98, 0.25, d * 0.2), (2.44, 0.1, 0.2)], seed)
    x += 0.4 * lp(noise(d, seed), 600) * expdecay(len(t), 0.03, 0.001)
    return x * expdecay(len(t), d * 0.6, 0.002)


def cymbal(d=2.5, seed=17):
    x = hp(noise(d, seed), 4000, 2) + 0.4 * bp(noise(d, seed + 1), 2500, 6000)
    return x * expdecay(secs(d), d * 0.35, 0.002)


def scratch_guitar(f, d=0.09, seed=18):
    """« Tchik » de guitare funk étouffée."""
    x = sum(pluck(f * k, d, damp=0.0, bright=0.9, seed=seed + i) for i, k in enumerate((1, 1.5, 2, 2.52)))
    x = bp(x + 0.4 * noise(d, seed), 700, 4500)
    return x * expdecay(secs(d), 0.025, 0.001)


# ————————————————————————————————————————————————————————— bruitages

def drip(f0=1100, seed=20):
    """Goutte d’eau : bulle dont la fréquence monte vite."""
    d = 0.12
    t = t_axis(d)
    f = f0 * (1 + 2.2 * t / 0.03).clip(max=3.2)
    x = np.sin(TAU * np.cumsum(f) / SR) * expdecay(len(t), 0.022, 0.0005)
    x += 0.04 * hp(noise(d, seed), 3000) * expdecay(len(t), 0.003, 0.001)
    return x


def whoosh(d=0.35, up=True, seed=21):
    n = secs(d)
    t = np.arange(n) / SR
    x = noise(d, seed)
    prog = t / d
    cut = 400 + 6000 * (prog if up else 1 - prog) ** 1.5
    y = tv_lp(hp(x, 300), cut)
    env = np.sin(np.pi * np.clip(prog, 0, 1)) ** 1.5
    return y * env


def click(d=0.012, f=3500, seed=22):
    x = bp(noise(d, seed), f * 0.6, f * 1.8) * expdecay(secs(d), 0.0025, 0.0002)
    x += 0.4 * sine(f * 0.45, d) * expdecay(secs(d), 0.002, 0.0002)
    return x


def crowd(d, seed=23, density=1.0):
    """Brouhaha de foule : bruit rose filtré « formantique » modulé lentement."""
    n = secs(d)
    t = np.arange(n) / SR
    r = rng(seed)
    out = np.zeros(n)
    for k, (lo, hi) in enumerate(((250, 700), (600, 1400), (1300, 2800))):
        b = bp(noise(d, seed + k), lo, hi)
        mod = np.ones(n)
        for _ in range(int(6 * density)):
            fm = r.uniform(1.5, 5.5)
            mod += 0.35 * np.maximum(0, np.sin(TAU * fm * t + r.uniform(0, TAU)))
        out += b * mod / (k + 1)
    return out


def meow(seed=24):
    """Miaulement de chat (Montesquieu ou Biscotte)."""
    d = 0.75
    t = t_axis(d)
    p = t / d
    f = 480 + 380 * np.sin(np.pi * np.clip(p * 1.15, 0, 1)) - 120 * p
    src = additive(f, d, [(k, 1 / k ** 0.8, None) for k in range(1, 20)], seed)
    form = 900 + 1700 * np.sin(np.pi * np.clip(p * 1.3, 0, 1))  # « mi-a-ou »
    y = tv_lp(src, form) + 0.3 * tv_lp(hp(src, 1200), form * 2)
    env = np.minimum(1, t / 0.05) * np.clip((d - t) / 0.2, 0, 1)
    return y * env


def heart_monitor_beep(f=980, d=0.11):
    return sine(f, d) * np.minimum(1, t_axis(d) / 0.004) * np.clip((d - t_axis(d)) / 0.006, 0, 1)


def engine(d, f0=32, seed=25, rev=None):
    t = t_axis(d)
    fr = f0 if rev is None else rev(t)
    x = additive(fr, d, [(k, 1 / k ** 0.6, None) for k in range(1, 14)], seed)
    x *= 1 + 0.3 * np.sin(TAU * (fr if np.ndim(fr) == 0 else fr.mean()) * 0.5 * t)
    return lp(x, 900, 2) + 0.15 * lp(noise(d, seed), 300)
