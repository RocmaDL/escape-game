"""Musiques originales → public/audio/music/<nom>.m4a|mp3.

- cell    : boucle d’ambiance de cellule (80 s, sans couture) — néon, goutte, pizzicati « sur la pointe des pieds ».
- court   : boucle de l’audience (60 s, 128 bpm) — roulements de caisse claire, ostinato « plateau sportif ».
- credits : générique de fin disco (≈ 100 s, 118 bpm).
- dance   : 8 s de disco pour la vidéo de danse (même morceau, refrain).
Aucune mélodie empruntée : les motifs sont écrits ici, note par note.
"""
from __future__ import annotations

from functools import lru_cache

import numpy as np

import instruments as I
from dsp import (SR, TAU, Track, expdecay, fft_band, hz, lp, noise, pink, reverb, secs, rng, stereo)


def _wrap_bed(x, L):
    """Rend une nappe de longueur > L bouclable : la queue est fondue sur le début."""
    n = secs(L)
    xf = len(x) - n
    out = x[:n].copy()
    if xf > 0:
        w = np.linspace(0, 1, xf)
        w = w[:, None] if x.ndim == 2 else w
        out[:xf] = out[:xf] * w + x[n:n + xf] * (1 - w)
    return out


# ————————————————————————————————————————————————————————— cellule

def cell():
    L = 80.0
    n = secs(L)
    t = np.arange(n) / SR
    r = rng(100)
    tr = Track(L, ch=2, loop=True)

    # Rumeur de la pièce (bruit rose filtré, circulaire).
    room = fft_band(pink(L, 101), 50, 1500)
    tr.mix(np.stack([room, np.roll(room, secs(0.37))], axis=1), 0.012)

    # Néon : bourdonnement à 100 Hz (secteur 50 Hz redressé) + grésillements par épisodes.
    hum = sum(a * np.sin(TAU * f * t) for f, a in ((100, 1), (200, 0.45), (300, 0.25), (400, 0.12), (1000, 0.03)))
    flick = np.zeros(n)
    for start in (6.0, 21.5, 23.0, 37.0, 52.5, 66.0, 67.2):
        d = r.uniform(0.35, 1.3)
        i0, i1 = secs(start), secs(start + d)
        k = np.arange(i1 - i0) / SR
        flick[i0:i1] += np.sin(np.pi * k / d) * (0.5 + 0.5 * (np.sin(TAU * r.uniform(9, 17) * k) > 0.2))
    crackle = fft_band(noise(L, 102), 2000, 9000) * (np.sin(TAU * 100 * t) > 0.9) * flick
    tr.mix(pan_c(hum * (0.010 + 0.03 * flick), 0.35))
    tr.mix(pan_c(crackle, 0.35), 0.02)

    # Gouttes d’eau (irrégulières, réverbération de béton).
    drips = Track(L, ch=1, loop=True)
    tt = 1.3
    while tt < L - 0.5:
        drips.add(tt, I.drip(r.uniform(900, 1400), seed=int(tt * 10)), r.uniform(0.5, 0.9))
        if r.random() < 0.15:
            drips.add(tt + 0.21, I.drip(r.uniform(1300, 1700), seed=int(tt * 11)), 0.3)
        tt += r.uniform(2.6, 4.4)
    wet = reverb(drips.buf, wet=0.55, d=2.4, damp=4000, circular=True)
    tr.mix(wet * np.array([0.9, 0.6]), 0.09)

    # Nappe très basse (ré + la), deux couches croisées pour boucler.
    for k in range(2):
        tr.add(k * L / 2, I.strings([hz("D2"), hz("A2")], L / 2 + 8, att=8, rel=8, cut=600, seed=k), 0.16)

    # Pizzicati « sur la pointe des pieds » (100 bpm), quatre apparitions.
    beat = 0.6
    phrase = [(0, "D2"), (1, "F2"), (2, "D2"), (3, "A1"), (4, "D2"), (4.5, "F2"), (5, "G2"), (5.5, "G#2"), (6, "A2")]
    answer = [(0, "A2"), (1, "G2"), (2, "F2"), (3, "E2"), (4, "D2"), (6, "A1"), (6.5, "D2")]
    for k, start in enumerate((4.0, 24.0, 44.0, 64.0)):
        for b, nn in (phrase if k % 2 == 0 else answer):
            tr.add(start + b * beat, I.pizz(hz(nn), 0.5, seed=int(b * 7) + k), 0.22, p=-0.2)
        # clochette comique à la fin de la phrase
        tr.add(start + 6.6 * beat, I.glass(hz("A6") if k % 2 == 0 else hz("D7"), 0.9), 0.035, p=0.5)
        tr.add(start + 8.2 * beat, I.pizz(hz("D3"), 0.4, seed=k), 0.1, p=0.3)

    # Porte métallique au loin et trousseau de clés.
    for when, f in ((34.0, 140), (71.0, 118)):
        cl = I.bell(f, 1.6, seed=int(f)) * 0.6
        cl[: secs(0.4)] += lp(noise(0.4, int(f)), 1200) * expdecay(secs(0.4), 0.05)
        tr.add(when, reverb(lp(cl, 2500), wet=0.8, d=2.5)[:, 0], 0.05, p=-0.6)
    return tr.buf


def pan_c(x, p):
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=1)


# ————————————————————————————————————————————————————————— audience

def court():
    bpm = 128
    beat = 60 / bpm
    bar = 4 * beat
    bars = 32
    L = bars * bar  # 60 s pile
    tr = Track(L, ch=2, loop=True)

    # Brouhaha de la salle.
    bed = _wrap_bed(I.crowd(L + 3, seed=200, density=0.7), L)
    bed = lp(bed, 2500)
    tr.mix(np.stack([bed, np.roll(bed, secs(0.8))], axis=1), 0.03)

    roots = ["A1", "A1", "F1", "E1"]
    pat = [0, None, 12, 0, None, 0, 12, None]  # croches staccato
    for b in range(bars):
        t0 = b * bar
        root = roots[b % 4]
        for i, off in enumerate(pat):
            if off is None:
                continue
            tr.add(t0 + i * beat / 2, I.synth_bass(hz(root) * 2 ** (off / 12), beat * 0.42, cut=900), 0.16)
        # pulsation sourde
        for k in (0, 2):
            tr.add(t0 + k * beat, I.kick(0.35, punch=0.4), 0.18)
        for k in range(8):
            tr.add(t0 + k * beat / 2, I.hat(0.04, seed=k), 0.025 if k % 2 else 0.04, p=0.3)
        if b % 4 == 0:
            tr.add(t0, I.timpani(hz(root) * 2, 1.4), 0.25, p=-0.2)
        # roulement montant à chaque fin de groupe de 8 mesures, suivi d’une cymbale douce
        if b % 8 == 7:
            tr.add(t0, I.roll(bar, crescendo=True, seed=b), 0.12, p=0.15)
            tr.add(t0 + bar, I.cymbal(2.0, seed=b), 0.06, p=-0.3)
        # « Jingle » de plateau : trois coups de cuivres
        if b % 8 == 0:
            for k, (dt, chord) in enumerate(((0, ("A3", "C4", "E4")), (beat * 0.75, ("A3", "C4", "E4")), (beat * 1.5, ("C4", "E4", "A4")))):
                for nn in chord:
                    tr.add(t0 + dt, I.brass(hz(nn), beat * (0.3 if k < 2 else 1.2), seed=k), 0.07, p=-0.3)
        if b % 8 == 3:
            for nn in ("G#3", "B3", "E4"):
                tr.add(t0 + 2 * beat, I.brass(hz(nn), beat * 1.6, seed=9), 0.06, p=0.3)
        # trémolo de cordes aigu (tension)
        if b % 16 >= 12:
            s = I.strings([hz("E5"), hz("A5")], bar, att=0.3, rel=0.2, cut=5000, seed=b)
            trem = 0.6 + 0.4 * np.sin(TAU * 12 * np.arange(len(s)) / SR)
            tr.add(t0, s * trem, 0.25, p=0.5)
    tr.buf = reverb(tr.buf.mean(axis=1), wet=0.12, d=1.4, circular=True) * 0.5 + tr.buf * 0.5
    return tr.buf


# ————————————————————————————————————————————————————————— disco

BPM = 118
BEAT = 60 / BPM
BAR = 4 * BEAT
ROOTS = ["A1", "D2", "F1", "E1"]
CHORDS = [("A3", "C4", "E4", "G4", "B4"), ("D3", "F#3", "A3", "C4", "E4"), ("F3", "A3", "C4", "E4"), ("E3", "G#3", "B3", "D4")]
MELODY = [(0, "E5", 1), (1, "G5", 0.5), (1.5, "A5", 1), (3, "C6", 0.5), (3.5, "B5", 0.5),
          (4, "A5", 1.5), (5.5, "F#5", 0.5), (6, "A5", 1), (7, "D6", 1),
          (8, "C6", 0.5), (8.5, "A5", 0.5), (9, "C6", 1), (10, "E6", 1.5), (11.5, "D6", 0.5),
          (12, "B5", 1), (13, "G#5", 1), (14, "B5", 0.5), (14.5, "D6", 0.5), (15, "E6", 1)]


def _disco_bar(tr, b, t0, f):
    ci = b % 4
    if f.get("kick"):
        for k in range(4):
            tr.add(t0 + k * BEAT, I.kick(0.4), 0.5)
    if f.get("clap"):
        for k in (1, 3):
            tr.add(t0 + k * BEAT, I.clap(seed=b * 4 + k), 0.22, p=0.05)
            tr.add(t0 + k * BEAT, I.snare(0.18, seed=b + k), 0.12)
    if f.get("hats"):
        for k in range(16):
            if k % 4 == 2:
                tr.add(t0 + k * BEAT / 4, I.hat(open_=True, seed=k), 0.09, p=0.35)
            else:
                tr.add(t0 + k * BEAT / 4, I.hat(0.04, seed=k + 20), 0.05 if k % 2 else 0.07, p=-0.35)
    if f.get("bass"):
        root = hz(ROOTS[ci])
        for k in range(8):
            fr = root * (2 if k % 2 else 1)
            if ci == 3 and k == 7:
                fr = hz("G#2")
            tr.add(t0 + k * BEAT / 2, I.synth_bass(fr, BEAT * 0.45, cut=f.get("bass_cut", 1500)), 0.33)
    if f.get("strings"):
        tr.add(t0, I.strings([hz(n) for n in CHORDS[ci]], BAR + 0.15, att=0.08 if f.get("strings") == "stab" else 0.35,
                             rel=0.25, cut=4200, seed=b), 0.55, p=0.0)
    if f.get("guitar"):
        for k in range(16):
            if k % 4 in (1, 3) or k % 8 == 6:
                tr.add(t0 + k * BEAT / 4, I.scratch_guitar(hz(CHORDS[ci][1]), seed=k), 0.09, p=0.55)
    if f.get("stabs"):
        tr.add(t0 + 3.5 * BEAT, I.organ_stab([hz(n) * 2 for n in CHORDS[ci][:4]], 0.2), 0.12, p=-0.5)
    if f.get("roll"):
        tr.add(t0, I.roll(BAR, crescendo=True, seed=b), 0.25)
    if f.get("crash"):
        tr.add(t0, I.cymbal(2.4, seed=b), 0.12, p=-0.2)


def _melody(tr, t0, octave=1.0, gain=0.22, cycle_bars=4):
    for beat, n, d in MELODY:
        tr.add(t0 + beat * BEAT, I.lead(hz(n) * octave, d * BEAT * 0.92, seed=int(beat * 3)), gain, p=-0.1)
        tr.add(t0 + beat * BEAT + BEAT * 0.75, I.lead(hz(n) * octave, d * BEAT * 0.6, seed=7) * 0.3, gain * 0.4, p=0.6)


def credits():
    plan = []
    for b in range(48):
        f = {}
        if b < 4:
            f = {"kick": True, "hats": b >= 2, "bass": True, "bass_cut": 300 + 300 * b}
        elif b < 12:
            f = {"kick": True, "hats": True, "clap": True, "bass": True, "strings": True, "guitar": True}
        elif b < 20:
            f = {"kick": True, "hats": True, "clap": True, "bass": True, "strings": True, "guitar": True, "lead": b in (12, 16)}
        elif b < 24:
            f = {"clap": True, "strings": True, "hats": b >= 22, "roll": b == 23, "bass": b >= 22, "bass_cut": 500}
        elif b < 32:
            f = {"kick": True, "hats": True, "clap": True, "bass": True, "strings": "stab", "guitar": True, "stabs": True, "crash": b == 24}
        elif b < 40:
            f = {"kick": True, "hats": True, "clap": True, "bass": True, "strings": True, "guitar": True, "stabs": True,
                 "lead": b in (32, 36), "lead_oct": 2.0 if b == 36 else 1.0}
        elif b < 46:
            f = {"kick": True, "hats": True, "clap": True, "bass": True, "guitar": True, "strings": b >= 44}
        plan.append(f)
    L = 48 * BAR + 3.0
    tr = Track(L, ch=2)
    for b, f in enumerate(plan):
        t0 = b * BAR
        _disco_bar(tr, b, t0, f)
        if f.get("lead"):
            _melody(tr, t0, f.get("lead_oct", 1.0))
            if f.get("lead_oct", 1.0) > 1:
                _melody(tr, t0, 1.0, gain=0.1)
    # Accord final + cymbale + petit sifflet de clôture.
    tf = 46 * BAR
    for n in ("A2", "E3", "A3", "C4", "E4", "G4", "B4"):
        tr.add(tf, I.brass(hz(n), 2.2, seed=n2(n)), 0.09)
    tr.add(tf, I.strings([hz("A3"), hz("C4"), hz("E4"), hz("G4")], 3.5, att=0.05, rel=2.0), 0.5)
    tr.add(tf, I.cymbal(3.5), 0.2)
    tr.add(tf, I.timpani(hz("A1"), 2.5), 0.5)
    tr.add(tf, I.kick(0.6), 0.5)
    out = tr.buf
    wet = reverb(out.mean(axis=1), wet=1.0, d=1.6)[: len(out)]
    out = out * 0.85 + wet * 0.18
    # fondu de fin
    nf = secs(2.5)
    out[-nf:] *= np.linspace(1, 0, nf)[:, None] ** 1.5
    return out


def n2(name):
    return sum(ord(c) for c in name)


@lru_cache(maxsize=1)
def _dance_cached():
    return _dance()


def dance():
    return _dance_cached().copy()


def _dance():
    """8 s du refrain : « le DJ relance le même tube »."""
    L = 4 * BAR + 0.5
    tr = Track(L, ch=2)
    for b in range(4):
        _disco_bar(tr, b, b * BAR, {"kick": True, "hats": True, "clap": True, "bass": True, "strings": True,
                                    "guitar": True, "stabs": True, "crash": b == 0})
    _melody(tr, 0.0)
    out = tr.buf
    wet = reverb(out.mean(axis=1), wet=1.0, d=1.6)[: len(out)]
    return out * 0.85 + wet * 0.2


# nom → (fonction, boucle ?, sonie cible)
MUSIC = {
    "cell": (cell, True, -24),
    "court": (court, True, -20),
    "credits": (credits, False, -16),
    "dance": (dance, False, -16),
}
