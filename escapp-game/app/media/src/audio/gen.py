#!/usr/bin/env python3
"""Sons originaux de L'Afterwork : effets d'interface, ambiances, boucle disco."""
import math
import os
import struct
import wave

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
PUBLIC = os.path.join(ROOT, "public", "sfx")
PRIVATE = os.path.join(ROOT, "media", "out", "audio")
RATE = 22050


def write(path, samples):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        frames = b"".join(struct.pack("<h", max(-32767, min(32767, int(s * 32767)))) for s in samples)
        w.writeframes(frames)
    print(path, len(samples) / RATE)


def env(i, n, attack=0.02, release=0.25):
    if n <= 1:
        return 0
    t = i / n
    if t < attack:
        return t / attack
    if t > 1 - release:
        return max(0, (1 - t) / release)
    return 1


def tone(freq, dur, kind="sine", gain=0.35):
    n = int(dur * RATE)
    out = []
    for i in range(n):
        t = i / RATE
        ph = (freq * t) % 1
        if kind == "tri":
            s = 2 * abs(2 * ph - 1) - 1
        elif kind == "square":
            s = 1 if ph < 0.5 else -1
        else:
            s = math.sin(2 * math.pi * freq * t)
        out.append(gain * s * env(i, n))
    return out


def mix(*tracks):
    n = max(len(t) for t in tracks)
    out = [0.0] * n
    for t in tracks:
        for i, s in enumerate(t):
            out[i] += s
    peak = max(1e-6, max(abs(s) for s in out))
    return [s / peak * 0.85 for s in out]


def silence(dur):
    return [0.0] * int(dur * RATE)


def concat(*parts):
    out = []
    for p in parts:
        out.extend(p)
    return out


def noise(dur, gain=0.08):
    n = int(dur * RATE)
    # LCG déterministe, pas de hasard à l'exécution.
    x = 0xC0FFEE
    out = []
    for i in range(n):
        x = (1103515245 * x + 12345) & 0x7FFFFFFF
        s = (x / 0x7FFFFFFF) * 2 - 1
        out.append(gain * s * env(i, n, 0.05, 0.2))
    return out


def main():
    ping = mix(tone(1318, 0.16, gain=0.3), [0] * int(0.1 * RATE) + tone(1760, 0.22, gain=0.25))
    ring = concat(tone(880, 0.16, "tri", 0.28), tone(1100, 0.16, "tri", 0.28), silence(0.12), tone(880, 0.16, "tri", 0.28), tone(1100, 0.16, "tri", 0.28))
    seal = mix(tone(140, 0.18, "square", 0.2), [0] * int(0.08 * RATE) + tone(90, 0.35, gain=0.3), [0] * int(0.22 * RATE) + tone(660, 0.28), [0] * int(0.34 * RATE) + tone(990, 0.36))
    unlock = concat(tone(520, 0.06, "square", 0.12), tone(780, 0.14))
    error = concat(tone(220, 0.12, "square", 0.16), tone(180, 0.16, "square", 0.16))
    for name, data in {"ping": ping, "ring": ring, "seal": seal, "unlock": unlock, "error": error}.items():
        write(os.path.join(PUBLIC, f"{name}.wav"), data)

    # Cellule : bourdonnement bas + néon.
    cell = mix(tone(55, 8, gain=0.25), tone(82, 8, gain=0.08), noise(8, 0.04))
    write(os.path.join(PRIVATE, "cell.wav"), cell)
    court = mix(tone(196, 6, gain=0.12), tone(247, 6, gain=0.08), noise(6, 0.03))
    write(os.path.join(PRIVATE, "court.wav"), court)

    # Boucle disco originale (pas une chanson existante) : basse + cloche.
    disco = []
    for beat in range(16):
        disco += tone(110 if beat % 4 == 0 else 165, 0.12, "square", 0.22)
        disco += silence(0.08)
        disco += tone(880 if beat % 2 == 0 else 1174, 0.06, gain=0.12)
        disco += silence(0.06)
    write(os.path.join(PRIVATE, "disco.wav"), disco)
    write(os.path.join(PUBLIC, "disco.wav"), disco)


if __name__ == "__main__":
    main()
