"""Bandes-son des vidéos de l’agent B2 (calées sur media/src/video/write-films.mjs).

Sortie : media/out/audio/films/<id>.m4a (non servi par l’API : B2 les mixe dans ses .mp4).
"""
from __future__ import annotations

import numpy as np

import instruments as I
from dsp import SR, TAU, Track, bp, compress, drive, expdecay, hp, lp, noise, pink, reverb, rng, secs, sine, t_axis, fft_band
from voices import _atempo, tts


def _fit(x, maxd, max_speed=1.45):
    d = len(x) / SR
    if d > maxd:
        x = _atempo(x, min(max_speed, d / maxd))
    n = secs(maxd)
    if len(x) > n:
        x = x[:n] * np.concatenate([np.ones(n - secs(0.08)), np.linspace(1, 0, secs(0.08))])
    return x / (np.abs(x).max() + 1e-9)


def _laughs(d, seed=0):
    tr = Track(d, ch=2)
    r = rng(seed)
    for k, who in enumerate(("max", "camille", "jojo", "rh", "maman", "enzo")):
        s = tts(who, "ha ha ha ha !" if k % 2 else "ah ah ah !", rate_mul=1.3)
        tr.add(r.uniform(0, 0.35), s / (np.abs(s).max() + 1e-9), 0.14, p=r.uniform(-0.8, 0.8))
    return tr.buf


def _murmur(d, seed, cut=2200):
    c = I.crowd(d, seed=seed, density=0.8)
    return lp(c / (np.abs(c).max() + 1e-9), cut)


def vid_micro():
    D = 8.0
    tr = Track(D, ch=2)
    tr.add(0, np.stack([_murmur(D, 700), _murmur(D, 701)], axis=1), 0.12)
    from music import dance
    m = dance().mean(axis=1)
    tr.add(0, lp(m[: secs(D)], 400), 0.06)
    pdg = _fit(tts("pdg", "On n’est pas là pour être bien, on est là pour être mieux !", rate_mul=1.25), 2.05)
    pa = reverb(bp(pdg, 160, 6500), wet=0.35, d=1.8)
    tr.add(0.1, pa, 0.55)
    # Larsen quand Max attrape le micro
    t = t_axis(0.7)
    fb = np.sin(TAU * (2600 + 400 * t) * t) * np.minimum(1, t / 0.35) * np.clip((0.7 - t) / 0.1, 0, 1)
    tr.add(2.3, fb, 0.05)
    tr.add(2.25, I.click(0.03, 900, seed=70), 0.4)
    tr.add(2.3, I.kick(0.3, punch=0.3), 0.2)  # le micro cogne
    for t0, line, maxd in ((4.2, "Ta synergie, tu peux te la garder !", 1.75), (6.0, "J’irai te le dire chez toi !", 1.3)):
        v = _fit(tts("max", line, rate_mul=1.2), maxd)
        v = drive(hp(v, 180) * 1.5, 2.0)
        tr.add(t0, reverb(bp(v, 160, 6500), wet=0.3, d=1.6), 0.6)
    tr.add(6.7, _laughs(1.3, 71), 1.0)
    tr.add(6.9, np.stack([_murmur(1.1, 702, 3000)] * 2, axis=1) * np.linspace(0, 1, secs(1.1))[:, None], 0.15)
    return tr.buf


def vid_dance():
    D = 8.0
    tr = Track(D, ch=2)
    from music import dance
    m = dance()[: secs(D)]
    tr.add(0, m, 0.7)
    tr.add(0, np.stack([_murmur(D, 710), _murmur(D, 711)], axis=1), 0.07)
    v = _fit(tts("max", "Gaëtan, lâche-toi !", rate_mul=1.15), 1.4)
    tr.add(2.8, reverb(drive(hp(v, 180) * 1.4, 1.8), wet=0.25, d=1.4), 0.55)
    v = _fit(tts("max", "Rambo !", rate_mul=1.0), 0.9)
    tr.add(5.4, reverb(drive(hp(v, 180) * 1.6, 2.2), wet=0.25, d=1.4), 0.6)
    cheer = tts("jojo", "Ouaiiis !", rate_mul=1.0)
    tr.add(6.3, reverb(cheer / (np.abs(cheer).max() + 1e-9), wet=0.3), 0.25)
    tr.add(6.2, _laughs(1.5, 72), 0.6)
    out = tr.buf
    out[-secs(0.25):] *= np.linspace(1, 0, secs(0.25))[:, None]
    return out


def vid_cam():
    """Caméra de sonnette, nuit : grillons, vent, SUV, signal corrompu, coup sourd. Pas de voix."""
    D = 10.0
    tr = Track(D, ch=1)
    t = t_axis(D)
    wind = fft_band(pink(D, 720), 80, 900) * (0.6 + 0.4 * np.sin(TAU * 0.13 * t))
    tr.mix(wind, 0.05)
    crick = np.sin(TAU * 4300 * t) * (np.sin(TAU * 28 * t) > 0.3) * (np.sin(TAU * 0.9 * t) > 0)
    tr.mix(crick, 0.006)
    # SUV au ralenti, portière ouverte : carillon d’alerte générique
    idle = I.engine(4.4, f0=33, seed=721)
    tr.add(0.0, idle * np.minimum(1, t_axis(4.4) / 0.2) * np.clip((4.4 - t_axis(4.4)) / 0.3, 0, 1), 0.18)
    for k in range(4):
        tr.add(0.3 + k * 0.55, I.glass(1250, 0.25), 0.03)
    # 2,2 s : il se met à rouler tout seul (gravier qui crisse)
    d = 2.2
    gravel = bp(noise(d, 722), 800, 5000) * (0.5 + 0.5 * (rng(723).random(secs(d)) > 0.97))
    tr.add(2.2, gravel * np.linspace(0.2, 1, secs(d)), 0.05)
    # 4,4–5,6 s : signal corrompu
    d = 1.2
    g = rng(724).standard_normal(secs(d))
    g = np.round(g * 3) / 3  # quantification grossière
    gate = np.repeat(rng(725).random(int(d * 40)) > 0.4, secs(d) // int(d * 40) + 1)[: secs(d)]
    buzz = np.sign(np.sin(TAU * 120 * t_axis(d)))
    tr.add(4.4, (g * 0.5 + buzz * 0.4) * gate, 0.12)
    # 5,6 s : chaussons sur les dalles
    for k in range(4):
        tr.add(5.9 + k * 0.45, lp(noise(0.08, 730 + k), 900) * expdecay(secs(0.08), 0.02), 0.08)
    # 7,8 s : coup sourd
    tr.add(8.0, I.kick(0.5, punch=0.2), 0.45)
    tr.add(8.0, I.wood(180, 0.15), 0.3)
    out = tr.buf
    out = bp(out, 200, 5000) + 0.004 * hp(noise(D, 740), 3000)  # micro de sonnette + souffle
    return out


def vid_rec22():
    """Enregistrement du téléphone de Jojo, caché derrière la fontaine à chocolat."""
    D = 8.0
    tr = Track(D, ch=1)
    from music import dance
    m = dance().mean(axis=1)[: secs(D)]
    tr.mix(lp(m, 260, 2), 0.18)
    tr.mix(_murmur(D, 750, 1200), 0.03)
    # la fontaine : glouglous
    r = rng(751)
    for t0 in np.sort(r.uniform(0, D, 60)):
        tr.add(t0, I.drip(r.uniform(180, 380), seed=int(t0 * 100)), 0.05)
    # chuchotements indistincts
    w = _fit(tts("jojo", "pss pss, regarde, regarde là-bas", rate_mul=1.1), 1.6)
    whisper = hp(w, 1200) * 0.4 + bp(noise(len(w) / SR, 752), 2000, 6000) * np.abs(lp(np.abs(w), 30)) * 2
    tr.add(0.4, whisper, 0.25)
    pdg = _fit(tts("pdg", "Tes copains Corleoni sont venus me menacer !", rate_mul=1.15), 2.6)
    tr.add(2.4, drive(pdg * 1.3, 1.6), 0.55)
    enzo = _fit(tts("enzo", "Tu vas le regretter !", rate_mul=1.1), 1.2)
    tr.add(5.2, drive(enzo * 1.4, 1.8), 0.55)
    chut = _fit(tts("jojo", "Chut… chut…", rate_mul=1.0), 1.0)
    tr.add(6.5, hp(chut, 900) * 0.6, 0.35)
    giggle = _fit(tts("jojo", "hi hi hi hi", rate_mul=1.4), 0.9)
    tr.add(7.1, hp(giggle, 700), 0.2)
    out = lp(hp(tr.buf, 120), 3800)  # micro de téléphone dans une poche
    return out


FILMS = {"vid-micro": vid_micro, "vid-dance": vid_dance, "vid-cam": vid_cam, "vid-rec22": vid_rec22}
