"""Sons d’interface (non secrets) → public/audio/<nom>.m4a|mp3.

Tous originaux : aucun motif de marque (ni « tri-tone », ni sonnerie de téléphone connue,
ni son de messagerie existante). Chaque fonction renvoie (signal, boucle?)."""
from __future__ import annotations

import numpy as np

import instruments as I
from dsp import SR, TAU, Track, bp, expdecay, hp, hz, lp, noise, reverb, secs, sine, t_axis, fade


def _room(x, wet=0.12, d=0.6):
    """Petite pièce douce, repliée en mono (les sons d’interface restent mono)."""
    return reverb(x, wet=wet, d=d, damp=5000).mean(axis=1)


def sms():
    tr = Track(0.7, ch=1)
    tr.add(0.0, I.glass(hz("B5"), 0.5), 0.7)
    tr.add(0.085, I.glass(hz("F#6"), 0.6), 0.8)
    tr.add(0.0, I.wood(1300, 0.08), 0.25)
    return _room(tr.buf)


def whatsup():
    d = 0.09
    t = t_axis(d)
    f = 320 + 700 * (t / d) ** 0.7
    bubble = np.sin(TAU * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 0.8
    tr = Track(0.6, ch=1)
    tr.add(0.0, bubble, 0.8)
    tr.add(0.075, I.vibe(hz("A6"), 0.45, bright=0.6), 0.55)
    tr.add(0.075, I.vibe(hz("E6"), 0.45, bright=0.6), 0.3)
    return _room(tr.buf)


def mail():
    tr = Track(0.85, ch=1)
    tr.add(0.0, I.whoosh(0.13, up=False, seed=31), 0.18)
    tr.add(0.06, I.vibe(hz("D6"), 0.6), 0.6)
    tr.add(0.19, I.vibe(hz("A5"), 0.65), 0.6)
    return _room(tr.buf, 0.15)


def sent():
    tr = Track(0.42, ch=1)
    tr.add(0.0, I.whoosh(0.3, up=True, seed=32), 0.8)
    tr.add(0.26, I.glass(hz("E7"), 0.12), 0.12)
    return tr.buf


def recv():
    tr = Track(0.2, ch=1)
    tr.add(0.0, I.wood(1650, 0.1), 0.7)
    tr.add(0.0, I.glass(hz("C#7"), 0.15), 0.12)
    return tr.buf


def key():
    tr = Track(0.05, ch=1)
    tr.add(0.0, I.click(0.012, 3000), 0.8)
    tr.add(0.0, sine(190, 0.02) * expdecay(secs(0.02), 0.004, 0.0003), 0.35)
    return tr.buf


def lock():
    tr = Track(0.12, ch=1)
    tr.add(0.0, I.click(0.02, 1800, seed=40), 0.9)
    tr.add(0.0, I.wood(420, 0.08), 0.5)
    return tr.buf


def unlock():
    tr = Track(0.75, ch=1)
    tr.add(0.0, I.click(0.015, 2200, seed=41), 0.7)
    tr.add(0.0, I.wood(600, 0.06), 0.3)
    tr.add(0.06, I.glass(hz("C6"), 0.45), 0.45)
    tr.add(0.12, I.glass(hz("G6"), 0.55), 0.5)
    tr.add(0.03, I.whoosh(0.3, up=True, seed=42), 0.12)
    return _room(tr.buf)


def error():
    tr = Track(0.45, ch=1)
    for i, (f, t0) in enumerate(((233.1, 0.0), (207.7, 0.16))):
        d = 0.15
        x = I.additive(f, d, [(k, 1 / k, None) for k in range(1, 12, 2)] + [(2, 0.3, None)], i)
        x = lp(x, 1400, 2) * expdecay(secs(d), 0.07, 0.003) * np.clip((d - t_axis(d)) / 0.02, 0, 1)
        tr.add(t0, x, 0.8)
    return tr.buf


# Sonnerie originale « Valmont » : motif en la majeur, vibraphone + corde pincée.
RING_A = [(0.00, "A5", 1), (0.14, "E5", 0.8), (0.28, "C#6", 1), (0.42, "B5", 0.9),
          (0.70, "A5", 0.9), (0.84, "E6", 1), (0.98, "C#6", 0.9), (1.12, "B5", 1.0)]
RING_B = [(0.00, "A5", 1), (0.14, "E5", 0.8), (0.28, "C#6", 1), (0.42, "B5", 0.9),
          (0.70, "F#6", 1), (0.84, "E6", 0.9), (0.98, "C#6", 0.9), (1.12, "A5", 1.0)]


def _ring_phrase(tr, t0, notes):
    for t, n, v in notes:
        tr.add(t0 + t, I.vibe(hz(n), 0.9, bright=1.1), 0.5 * v)
        tr.add(t0 + t, I.pluck(hz(n), 0.4, bright=0.6, seed=int(t * 100)), 0.22 * v)
        tr.add(t0 + t, I.wood(hz(n) * 2, 0.05), 0.05 * v)


def ring():
    """Un cycle (2,4 s) : appelé toutes les 2,4 s par l’écran d’appel."""
    tr = Track(2.4, ch=1)
    _ring_phrase(tr, 0.0, RING_A)
    return fade(_room(tr.buf, 0.1)[: secs(2.4)], 0.001, 0.08)


def ring_loop():
    """Boucle de 4,8 s (phrases A puis B), sans couture."""
    tr = Track(4.8, ch=1, loop=True)
    _ring_phrase(tr, 0.0, RING_A)
    _ring_phrase(tr, 2.4, RING_B)
    return tr.buf


def dial():
    """Tonalité de retour d’appel (440 Hz, 1,5 s / 3,5 s), boucle de 5 s, légèrement « ligne »."""
    n = secs(5.0)
    t = np.arange(n) / SR
    on = (t < 1.5).astype(float)
    ramp = secs(0.012)
    env = np.convolve(on, np.ones(ramp) / ramp, mode="same")
    x = np.sin(TAU * 440 * t) * env
    x = bp(x, 300, 3400)
    return x


def pickup():
    tr = Track(0.35, ch=1)
    tr.add(0.0, I.click(0.02, 1500, seed=50), 0.8)
    tr.add(0.02, bp(noise(0.25, 51), 400, 3000) * expdecay(secs(0.25), 0.06, 0.004), 0.12)
    tr.add(0.05, I.glass(hz("E6"), 0.25), 0.2)
    return tr.buf


def hangup():
    tr = Track(1.6, ch=1)
    tr.add(0.0, I.click(0.02, 1300, seed=52), 0.8)
    for i in range(3):
        d = 0.22
        b = np.sin(TAU * 440 * t_axis(d)) * np.clip(np.minimum(t_axis(d), d - t_axis(d)) / 0.01, 0, 1)
        tr.add(0.2 + i * 0.45, bp(b, 300, 3400), 0.45)
    return tr.buf


def missed():
    tr = Track(1.0, ch=1)
    tr.add(0.0, I.vibe(hz("E5"), 0.7), 0.6)
    tr.add(0.17, I.vibe(hz("C#5"), 0.8), 0.6)
    tr.add(0.17, I.vibe(hz("A4"), 0.8), 0.25)
    return _room(tr.buf, 0.15)


def team():
    """Couche HORS fiction (joueurs de l’équipe) : timbre « jeu », distinct du téléphone."""
    tr = Track(0.6, ch=1)
    for i, (t0, n) in enumerate(((0.0, "D5"), (0.08, "A5"))):
        d = 0.16
        x = I.additive(hz(n), d, [(k, 1 / k, None) for k in range(1, 14, 2)], i)
        x = lp(x, 2500, 2) * expdecay(secs(d), 0.05, 0.002)
        tr.add(t0, x, 0.45)
    tr.add(0.12, I.glass(hz("D7"), 0.35), 0.25)
    tr.add(0.15, I.glass(hz("A7"), 0.3), 0.12)
    return _room(tr.buf, 0.18)


def hint():
    """Indice de l’avocat : grattement de plume, puis petite cloche."""
    tr = Track(1.6, ch=1)
    d = 0.32
    t = t_axis(d)
    jitter = np.abs(np.sin(TAU * 23 * t)) ** 3 * (0.6 + 0.4 * np.sin(TAU * 7 * t))
    quill = bp(noise(d, 60), 2500, 7500) * jitter * np.sin(np.pi * t / d)
    tr.add(0.0, quill, 0.35)
    tr.add(0.3, I.bell(hz("G6"), 1.2), 0.5)
    tr.add(0.3, I.bell(hz("D7"), 0.8, seed=2), 0.15)
    return _room(tr.buf, 0.2, 1.0)


def reveal():
    """Étape importante obtenue : montée + accord scintillant."""
    tr = Track(2.8, ch=2)
    tr.add(0.0, I.whoosh(1.0, up=True, seed=61), 0.25)
    sw = I.strings([hz("D4"), hz("F#4"), hz("A4"), hz("D5")], 1.1, att=0.9, rel=0.08)
    tr.add(0.0, sw, 0.9)
    for i, n in enumerate(("D6", "F#6", "A6", "D7")):
        tr.add(1.0 + i * 0.035, I.glass(hz(n), 1.4, seed=i), 0.35, p=-0.5 + i * 0.33)
    tr.add(1.0, I.bell(hz("D5"), 1.8), 0.4)
    tr.add(1.0, I.timpani(hz("D2"), 1.4), 0.5)
    out = reverb(tr.buf.mean(axis=1), wet=0.3, d=1.8)
    return out[: secs(2.8)]


def verdict():
    """Libération : fanfare comique originale (roulement, cuivres, cymbale, sifflet à coulisse)."""
    tr = Track(5.0, ch=2)
    tr.add(0.0, I.roll(0.9, crescendo=True), 0.35, p=0.1)
    melody = [(0.90, "C5", 0.11), (1.03, "C5", 0.11), (1.16, "C5", 0.11), (1.29, "G5", 0.45),
              (1.80, "E5", 0.13), (1.95, "F5", 0.13), (2.10, "G5", 0.13), (2.25, "A5", 0.13), (2.40, "C6", 1.3)]
    for t0, n, d in melody:
        tr.add(t0, I.brass(hz(n), d), 0.35, p=-0.15)
        tr.add(t0, I.brass(hz(n) / 2, d, seed=3), 0.2, p=0.2)
    for n in ("C4", "E4", "G4"):
        tr.add(2.40, I.brass(hz(n), 1.3, seed=5), 0.2, p=0.3)
    tr.add(0.9, I.timpani(hz("C2"), 0.6), 0.5)
    tr.add(1.29, I.timpani(hz("G1"), 0.6), 0.45)
    tr.add(2.40, I.timpani(hz("C2"), 1.6), 0.6)
    tr.add(2.40, I.cymbal(2.2), 0.25)
    t = t_axis(0.45)
    slide = np.sin(TAU * np.cumsum(700 + 1500 * (t / 0.45) ** 1.3) / SR) * np.sin(np.pi * t / 0.45)
    tr.add(3.85, slide, 0.18, p=0.4)
    tr.add(4.3, I.wood(1200, 0.1), 0.25)
    return reverb(tr.buf.mean(axis=1), wet=0.18, d=1.5)[: secs(5.0)]


def fail():
    """Fausse fin : « trombone triste » original (quatre notes qui descendent, la dernière qui tremble)."""
    tr = Track(3.4, ch=1)
    notes = [(0.0, "D4", 0.42), (0.48, "C#4", 0.42), (0.96, "C4", 0.42), (1.44, "B3", 1.5)]
    for i, (t0, n, d) in enumerate(notes):
        nn = secs(d)
        tt = np.arange(nn) / SR
        f = hz(n) * (1 - 0.03 * np.exp(-tt / 0.05))
        if i == 3:
            f = f * (1 + 0.035 * np.sin(TAU * 6.5 * tt) * np.clip(tt / 0.3, 0, 1)) * (1 - 0.06 * (tt / d) ** 2)
        x = I.additive(f, d, [(k, 1 / k ** 0.9, None) for k in range(1, 20)], i)
        wah = 500 + 1500 * (0.5 - 0.5 * np.cos(np.pi * np.clip(tt / 0.18, 0, 1)))
        if i == 3:
            wah = wah * (1 - 0.6 * (tt / d))
        y = I.tv_lp(x, wah)
        env = np.minimum(1, tt / 0.03) * np.clip((d - tt) / 0.08, 0, 1)
        tr.add(t0, y * env, 0.5)
    return _room(tr.buf, 0.15, 1.0)


def seal():
    """Cachet sur le dossier : coup de tampon + deux notes claires."""
    tr = Track(1.2, ch=1)
    tr.add(0.0, I.kick(0.3, punch=0.6), 0.6)
    tr.add(0.0, I.wood(260, 0.12), 0.5)
    tr.add(0.0, lp(noise(0.08, 70), 1500) * expdecay(secs(0.08), 0.015), 0.3)
    tr.add(0.25, I.glass(hz("E5"), 0.6), 0.4)
    tr.add(0.38, I.glass(hz("B5"), 0.7), 0.4)
    return _room(tr.buf, 0.15)


def ping():
    """Bannière générique (système)."""
    tr = Track(0.5, ch=1)
    tr.add(0.0, I.glass(hz("G#6"), 0.35), 0.5)
    tr.add(0.07, I.glass(hz("C#7"), 0.4), 0.45)
    return _room(tr.buf, 0.1)


# nom → (fonction, boucle ?, sonie cible LUFS)
SFX = {
    "ping": (ping, False, -18), "sms": (sms, False, -16), "whatsup": (whatsup, False, -16), "mail": (mail, False, -17),
    "sent": (sent, False, -20), "recv": (recv, False, -22), "key": (key, False, -26), "lock": (lock, False, -20),
    "unlock": (unlock, False, -17), "error": (error, False, -17), "ring": (ring, False, -16),
    "ring-loop": (ring_loop, True, -16), "dial": (dial, True, -20), "pickup": (pickup, False, -19),
    "hangup": (hangup, False, -19), "missed": (missed, False, -18), "team": (team, False, -18),
    "hint": (hint, False, -17), "reveal": (reveal, False, -16), "verdict": (verdict, False, -15),
    "fail": (fail, False, -16), "seal": (seal, False, -16),
}
