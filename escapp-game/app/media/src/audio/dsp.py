"""Outils DSP de L’Afterwork (numpy + scipy) : oscillateurs, enveloppes, filtres,
réverbération, mesure de sonie BS.1770 (LUFS), écriture et encodage.

Tout est déterministe : chaque bruit a sa graine, deux constructions donnent les
mêmes fichiers (à l’encodeur près).
"""
from __future__ import annotations

import os
import subprocess
import tempfile
import wave

import numpy as np
from scipy import signal

SR = 44100
TAU = 2 * np.pi


# ————————————————————————————————————————————————————————— bases

def secs(d: float) -> int:
    return int(round(d * SR))


def t_axis(d: float) -> np.ndarray:
    return np.arange(secs(d)) / SR


def rng(seed: int) -> np.random.Generator:
    return np.random.default_rng(seed)


def midi(n: float) -> float:
    return 440.0 * 2 ** ((n - 69) / 12)


NOTE = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6,
        "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}


def n2m(name: str) -> int:
    """« A4 » → 69, « F#2 » → 42."""
    p, o = (name[:2], name[2:]) if len(name) > 2 and name[1] in "#b" else (name[:1], name[1:])
    return 12 * (int(o) + 1) + NOTE[p]


def hz(name: str) -> float:
    return midi(n2m(name))


def adsr(n: int, a=0.005, d=0.05, s=0.6, r=0.05, sustain_len: float | None = None) -> np.ndarray:
    """Enveloppe ADSR sur n échantillons (r pris sur la fin)."""
    na, nd, nr = secs(a), secs(d), secs(r)
    ns = max(0, n - na - nd - nr)
    env = np.concatenate([
        np.linspace(0, 1, max(na, 1), endpoint=False),
        np.linspace(1, s, max(nd, 1), endpoint=False),
        np.full(ns, s),
        np.linspace(s, 0, max(nr, 1)),
    ])
    out = np.zeros(n)
    m = min(n, len(env))
    out[:m] = env[:m]
    return out


def expdecay(n: int, tau: float, attack: float = 0.002) -> np.ndarray:
    t = np.arange(n) / SR
    e = np.exp(-t / tau)
    na = max(1, secs(attack))
    e[:na] *= np.linspace(0, 1, na)
    return e


def fade(x: np.ndarray, fin=0.004, fout=0.01) -> np.ndarray:
    x = x.copy()
    a, b = secs(fin), secs(fout)
    if a:
        x[:a] *= np.linspace(0, 1, a)[:, None] if x.ndim == 2 else np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b)[:, None] if x.ndim == 2 else np.linspace(1, 0, b)
    return x


def sine(f, d, phase=0.0):
    t = t_axis(d)
    if callable(f):
        f = f(t)
    if np.ndim(f):
        return np.sin(TAU * np.cumsum(f) / SR + phase)
    return np.sin(TAU * f * t + phase)


def additive(f, d, partials, phase_seed=0):
    """Somme d’harmoniques [(rang, amplitude, décroissance_s|None)], f peut être un tableau (glissando)."""
    n = secs(d)
    t = np.arange(n) / SR
    fv = np.full(n, f) if np.ndim(f) == 0 else np.asarray(f)[:n]
    ph = TAU * np.cumsum(fv) / SR
    out = np.zeros(n)
    r = rng(phase_seed)
    for k, amp, dec in partials:
        if np.max(fv) * k >= SR / 2 - 500:
            continue
        p = np.sin(k * ph + r.uniform(0, TAU))
        if dec:
            p *= np.exp(-t / dec)
        out += amp * p
    return out


def saw(f, d, nh=40, bright=1.0):
    """Dent de scie à bande limitée (additive)."""
    return additive(f, d, [(k, (1 / k) ** bright, None) for k in range(1, nh + 1)])


def square(f, d, nh=25):
    return additive(f, d, [(k, 1 / k, None) for k in range(1, nh + 1, 2)])


def noise(d, seed=1):
    return rng(seed).standard_normal(secs(d))


def pink(d, seed=2):
    n = secs(d)
    w = rng(seed).standard_normal(n)
    spec = np.fft.rfft(w)
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = f[1]
    spec /= np.sqrt(f)
    x = np.fft.irfft(spec, n)
    return x / (np.std(x) + 1e-12)


# ————————————————————————————————————————————————————————— filtres

def _sos(kind, f, order=2):
    nyq = SR / 2
    if kind in ("bandpass", "bandstop"):
        wn = [max(10, f[0]) / nyq, min(f[1], nyq * 0.95) / nyq]
    else:
        wn = min(f, nyq * 0.95) / nyq
    return signal.butter(order, wn, btype=kind, output="sos")


def lp(x, f, order=2):
    return signal.sosfilt(_sos("lowpass", f, order), x, axis=0)


def hp(x, f, order=2):
    return signal.sosfilt(_sos("highpass", f, order), x, axis=0)


def bp(x, lo, hi, order=2):
    return signal.sosfilt(_sos("bandpass", (lo, hi), order), x, axis=0)


def peak_filter(x, f, q=4.0, gain_db=6.0):
    b, a = signal.iirpeak(f / (SR / 2), q)
    y = signal.lfilter(b, a, x, axis=0)
    g = 10 ** (gain_db / 20) - 1
    return x + g * y


def fft_band(x, lo, hi, tilt=0.0):
    """Filtre passe-bande CIRCULAIRE (FFT) : idéal pour les boucles sans couture."""
    n = len(x)
    spec = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(n, 1 / SR)
    m = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    if tilt:
        m *= (np.maximum(f, 20) / 1000) ** tilt
    if x.ndim == 2:
        m = m[:, None]
    return np.fft.irfft(spec * m, n, axis=0)


def tv_lp(x, cut):
    """Passe-bas à fréquence de coupure variable (un pôle par bloc de 64 échantillons)."""
    out = np.zeros_like(x)
    zi = None
    blk = 64
    for i in range(0, len(x), blk):
        fc = float(cut[min(i, len(cut) - 1)])
        sos = _sos("lowpass", max(60, min(fc, SR * 0.45)), 2)
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        out[i:i + blk], zi = signal.sosfilt(sos, x[i:i + blk], zi=zi)
    return out


def drive(x, amt=2.0):
    return np.tanh(amt * x) / np.tanh(amt)


def compress(x, thresh_db=-18, ratio=3.0, att=0.005, rel=0.12, makeup_db=0.0):
    mono = np.abs(x if x.ndim == 1 else x.mean(axis=1))
    a1, r1 = np.exp(-1 / (att * SR)), np.exp(-1 / (rel * SR))
    # suivi d’enveloppe (attaque/relâche) vectorisé à peu près : filtre un pôle sur la valeur absolue
    env = signal.lfilter([1 - r1], [1, -r1], mono)
    env = np.maximum(env, signal.lfilter([1 - a1], [1, -a1], mono))
    lvl = 20 * np.log10(env + 1e-9)
    over = np.maximum(0, lvl - thresh_db)
    gain = 10 ** ((-over * (1 - 1 / ratio) + makeup_db) / 20)
    return x * (gain if x.ndim == 1 else gain[:, None])


# ————————————————————————————————————————————————————————— espace

def reverb_ir(d=1.6, seed=7, stereo=True, damp=6000, predelay=0.012):
    n = secs(d)
    t = np.arange(n) / SR
    chans = []
    for c in range(2 if stereo else 1):
        w = rng(seed + c).standard_normal(n) * np.exp(-t * 6.9 / d)
        w = lp(w, damp, 1)
        w = np.concatenate([np.zeros(secs(predelay)), w])
        chans.append(w / np.sqrt(np.sum(w ** 2)))
    return np.stack(chans, axis=1) if stereo else chans[0]


def reverb(x, wet=0.25, d=1.6, seed=7, damp=6000, circular=False):
    """Réverbération par convolution. x mono → sortie stéréo."""
    ir = reverb_ir(d, seed, True, damp)
    if circular:
        n = len(x)
        out = np.zeros((n, 2))
        for c in range(2):
            h = np.zeros(n)
            m = min(n, len(ir))
            h[:m] = ir[:m, c]
            out[:, c] = np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(h), n)
    else:
        out = np.stack([signal.fftconvolve(x, ir[:, c]) for c in range(2)], axis=1)
        out = out[: len(x) + len(ir) - 1]
    dry = np.zeros_like(out)
    dry[: len(x), 0] = x
    dry[: len(x), 1] = x
    return dry * (1 - wet) + out * wet


def pan(x, p=0.0):
    """p ∈ [-1, 1] → stéréo à puissance constante."""
    a = (p + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], axis=1)


def stereo(x):
    return x if x.ndim == 2 else np.stack([x, x], axis=1)


# ————————————————————————————————————————————————————————— pistes

class Track:
    """Tampon où l’on pose des sons à un instant donné. loop=True : ce qui dépasse
    revient au début (boucle parfaitement continue)."""

    def __init__(self, d: float, ch: int = 2, loop: bool = False):
        self.n = secs(d)
        self.ch = ch
        self.loop = loop
        self.buf = np.zeros((self.n, ch)) if ch == 2 else np.zeros(self.n)

    def add(self, t: float, x: np.ndarray, gain: float = 1.0, p: float | None = None):
        if self.ch == 2:
            x = pan(x, p) if (x.ndim == 1 and p is not None) else stereo(x)
        elif x.ndim == 2:
            x = x.mean(axis=1)
        x = x * gain
        i = secs(t)
        if self.loop:
            idx = (i + np.arange(len(x))) % self.n
            np.add.at(self.buf, idx, x)
        else:
            if i >= self.n:
                return
            m = min(len(x), self.n - i)
            self.buf[i:i + m] += x[:m]

    def mix(self, other, gain=1.0):
        o = other.buf if isinstance(other, Track) else other
        if self.ch == 2:
            o = stereo(o)
        m = min(len(o), self.n)
        self.buf[:m] += gain * o[:m]


# ————————————————————————————————————————————————————————— sonie

def _biquad_kw(fs):
    G, Q, fc = 3.999843853973347, 0.7071752369554196, 1681.974450955533
    A = 10 ** (G / 40)
    w0 = TAU * fc / fs
    al = np.sin(w0) / (2 * Q)
    c = np.cos(w0)
    b1 = [A * ((A + 1) + (A - 1) * c + 2 * np.sqrt(A) * al), -2 * A * ((A - 1) + (A + 1) * c),
          A * ((A + 1) + (A - 1) * c - 2 * np.sqrt(A) * al)]
    a1 = [(A + 1) - (A - 1) * c + 2 * np.sqrt(A) * al, 2 * ((A - 1) - (A + 1) * c),
          (A + 1) - (A - 1) * c - 2 * np.sqrt(A) * al]
    fc2, Q2 = 38.13547087602444, 0.5003270373238773
    w0 = TAU * fc2 / fs
    al = np.sin(w0) / (2 * Q2)
    c = np.cos(w0)
    b2 = [1.0, -2.0, 1.0]
    a2 = [1 + al, -2 * c, 1 - al]
    return (np.array(b1) / a1[0], np.array(a1) / a1[0]), (np.array(b2) / a2[0], np.array(a2) / a2[0])


def lufs(x: np.ndarray) -> float:
    """Sonie intégrée BS.1770-4. Pour un son plus court que 400 ms : un seul bloc."""
    x = stereo(x) if x.ndim == 1 else x
    (b1, a1), (b2, a2) = _biquad_kw(SR)
    y = signal.lfilter(b2, a2, signal.lfilter(b1, a1, x, axis=0), axis=0)
    blk, hop = secs(0.4), secs(0.1)
    if len(y) < blk:
        z = np.mean(y ** 2, axis=0).sum()
        return -0.691 + 10 * np.log10(z + 1e-12)
    starts = range(0, len(y) - blk + 1, hop)
    z = np.array([np.mean(y[s:s + blk] ** 2, axis=0).sum() for s in starts])
    L = -0.691 + 10 * np.log10(z + 1e-12)
    z = z[L > -70]
    if not len(z):
        return -70.0
    rel = -0.691 + 10 * np.log10(z.mean()) - 10
    L2 = -0.691 + 10 * np.log10(z + 1e-12)
    z = z[L2 > rel]
    return -0.691 + 10 * np.log10(z.mean())


def limit(x, ceiling_db=-1.0, loop=False):
    """Limiteur doux : gain lissé (attaque 1 ms, relâche 80 ms) pour rester sous le plafond."""
    c = 10 ** (ceiling_db / 20)
    pk = np.abs(x).max(axis=1) if x.ndim == 2 else np.abs(x)
    need = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    if need.min() >= 1.0:
        return x
    # minimum glissant sur 2 ms (anticipation), puis relâche exponentielle
    w = secs(0.002)
    from scipy.ndimage import minimum_filter1d
    g = minimum_filter1d(need, size=2 * w + 1, mode="wrap" if loop else "nearest")
    r = np.exp(-1 / (0.08 * SR))
    g2 = g.copy()
    for _ in range(1):
        # relâche : on remonte lentement (filtre un pôle sur 1-g, inversé)
        g2 = 1 - signal.lfilter([1 - r], [1, -r], 1 - g)
        g2 = np.minimum(g2, g)
    y = x * (g2[:, None] if x.ndim == 2 else g2)
    return np.clip(y, -c, c)


def normalize(x, target=-16.0, ceiling_db=-1.0, loop=False):
    L = lufs(x)
    y = x * 10 ** ((target - L) / 20)
    return limit(y, ceiling_db, loop)


# ————————————————————————————————————————————————————————— fichiers

def write_wav(path, x, sr=SR):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = np.clip(x, -1, 1)
    ch = 1 if x.ndim == 1 else x.shape[1]
    with wave.open(path, "w") as w:
        w.setnchannels(ch)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((x * 32767).astype("<i2").tobytes())


def read_wav(path) -> np.ndarray:
    with wave.open(path) as w:
        sr, ch, n = w.getframerate(), w.getnchannels(), w.getnframes()
        raw = np.frombuffer(w.readframes(n), dtype="<i2").astype(float) / 32768
    x = raw.reshape(-1, ch).mean(axis=1) if ch > 1 else raw
    if sr != SR:
        from math import gcd
        g = gcd(sr, SR)
        x = signal.resample_poly(x, SR // g, sr // g)
    return x


def encode(x, base, m4a=True, mp3=True, kbps=None):
    """Écrit base.m4a (AAC) et/ou base.mp3 à partir du signal (mono ou stéréo)."""
    os.makedirs(os.path.dirname(base), exist_ok=True)
    ch = 1 if x.ndim == 1 else 2
    with tempfile.TemporaryDirectory() as td:
        wav = os.path.join(td, "x.wav")
        write_wav(wav, x)
        if m4a:
            br = kbps or (64 if ch == 1 else 128)
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "aac", "-b:a", f"{br}k",
                            "-movflags", "+faststart", base + ".m4a"], check=True)
        if mp3:
            br = kbps or (64 if ch == 1 else 128)
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-c:a", "libmp3lame", "-b:a", f"{br}k",
                            base + ".mp3"], check=True)
