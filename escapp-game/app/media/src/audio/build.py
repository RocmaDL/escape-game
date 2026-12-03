#!/usr/bin/env python3
"""Régénère TOUT l’audio de L’Afterwork.

    python media/src/audio/build.py            # tout
    python media/src/audio/build.py sfx music  # seulement certaines familles (sfx, music, voices, films, compat)

Le script se relance tout seul dans media/src/audio/.venv (numpy + scipy) s’il existe.
Voir README.md.
"""
from __future__ import annotations

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
VENV_PY = os.path.join(HERE, ".venv", "bin", "python")
if os.path.exists(VENV_PY) and os.path.realpath(sys.prefix) != os.path.realpath(os.path.join(HERE, ".venv")) and not os.environ.get("AFW_NO_VENV"):
    os.execv(VENV_PY, [VENV_PY, __file__, *sys.argv[1:]])

sys.path.insert(0, HERE)

import numpy as np  # noqa: E402

from dsp import SR, encode, fade, lufs, normalize, secs, write_wav  # noqa: E402

APP = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
PUBLIC = os.path.join(APP, "public", "audio")
PRIVATE = os.path.join(APP, "media", "out", "audio")


def mmss(s: float) -> str:
    s = int(round(s))
    return f"{s // 60}:{s % 60:02d}"


def trim(x, floor_db=-62):
    """Coupe la queue silencieuse (réverbération sous -62 dB de la crête)."""
    a = np.abs(x).max(axis=1) if x.ndim == 2 else np.abs(x)
    idx = np.where(a > a.max() * 10 ** (floor_db / 20))[0]
    return x[: idx[-1] + secs(0.03)] if len(idx) else x


def build_sfx(manifest):
    from sfx import SFX
    for name, (fn, loop, target) in SFX.items():
        x = fn()
        x = x if loop else fade(trim(x), 0.002, 0.03)
        y = normalize(x, target, -1.0, loop=loop)
        encode(y, os.path.join(PUBLIC, name), kbps=96 if y.ndim == 1 else 128)
        manifest[name] = {"src": f"/audio/{name}", "dur": round(len(y) / SR, 3), "loop": loop}
        print(f"  sfx  {name:10s} {len(y) / SR:5.2f} s  {lufs(y):6.1f} LUFS  crête {20 * np.log10(np.abs(y).max()):5.1f} dB")


def build_music(manifest):
    from music import MUSIC
    for name, (fn, loop, target) in MUSIC.items():
        x = fn()
        x = x if loop else fade(x, 0.005, 0.05)
        y = normalize(x, target, -1.0, loop=loop)
        encode(y, os.path.join(PUBLIC, "music", name), kbps=128)
        manifest[f"music:{name}"] = {"src": f"/audio/music/{name}", "dur": round(len(y) / SR, 3), "loop": loop}
        print(f"  mus  {name:10s} {len(y) / SR:6.2f} s  {lufs(y):6.1f} LUFS")
        if name == "dance":  # aussi pour B2 (bande-son de la vidéo de danse)
            encode(y, os.path.join(PRIVATE, "films", "dance-music"), mp3=False, kbps=128)


# prises rangées dans takes/ (ne pas régénérer dans media/out/audio)
NON_SERVIS = {"vm-annonce", "b3-cam-voc1", "b3-cam-voc2", "b3-jo-voc1", "b3-mam-voc1", "b3-av-voc1"}


def build_voices():
    from scripts import VOICE
    from voices import render
    durations = {}
    for i, (item, (who, scene, script, fit)) in enumerate(VOICE.items()):
        if item in NON_SERVIS:
            continue
        x, transcript = render(who, script, scene, seed=i, fit=fit)
        y = normalize(x, -16.0, -1.0)
        encode(y, os.path.join(PRIVATE, item), mp3=False, kbps=64)
        d = len(y) / SR
        durations[item] = {"duration": mmss(d), "seconds": round(d, 2), "who": who, "transcript": transcript}
        print(f"  voix {item:14s} {mmss(d):>5s}  ({who}, {scene})")
    with open(os.path.join(HERE, "durations.json"), "w") as f:
        json.dump(durations, f, ensure_ascii=False, indent=1)


def build_films():
    from films import FILMS
    for vid, fn in FILMS.items():
        x = fn()
        y = normalize(fade(x, 0.003, 0.05), -16.0, -1.0)
        encode(y, os.path.join(PRIVATE, "films", vid), mp3=False, kbps=128)
        print(f"  film {vid:10s} {len(y) / SR:5.2f} s  {lufs(y):6.1f} LUFS")


def build_compat():
    """Anciennes URL encore utilisées par l’écran Prologue et l’audience (/ambience/*.wav).
    À supprimer quand GameRoot/screens appellent startAmbience()."""
    from music import MUSIC
    from scipy.signal import resample_poly
    for name in ("cell", "court"):
        fn, loop, target = MUSIC[name]
        y = normalize(fn(), target, -1.0, loop=True).mean(axis=1)
        y = resample_poly(y, 1, 2)
        write_wav(os.path.join(APP, "public", "ambience", f"{name}.wav"), y, sr=SR // 2)
        print(f"  compat /ambience/{name}.wav")


def main(argv):
    want = set(argv) or {"sfx", "music", "voices", "films", "compat"}
    man_path = os.path.join(PUBLIC, "manifest.json")
    manifest = {}
    if os.path.exists(man_path):
        manifest = json.load(open(man_path))
    if "sfx" in want:
        print("Sons d’interface → public/audio/")
        build_sfx(manifest)
    if "music" in want:
        print("Musiques → public/audio/music/")
        build_music(manifest)
    if "sfx" in want or "music" in want:
        os.makedirs(PUBLIC, exist_ok=True)
        with open(man_path, "w") as f:
            json.dump(manifest, f, indent=1)
    if "voices" in want:
        print("Voix (secrètes) → media/out/audio/")
        build_voices()
    if "films" in want:
        print("Bandes-son des vidéos → media/out/audio/films/")
        build_films()
    if "compat" in want:
        build_compat()


if __name__ == "__main__":
    main(sys.argv[1:])
