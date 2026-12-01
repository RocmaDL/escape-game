#!/usr/bin/env python3
"""Durées réelles des messages vocaux servis au joueur → media/src/audio/durations.json.

    python3 media/src/audio/durees.py

Décision de l’audit : la bulle affiche la vraie durée du fichier (arrondie à la seconde, format m:ss).
Lit chaque media/out/audio/<id>.m4a avec ffprobe ; garde les transcriptions déjà notées.
Les prises longues rangées dans takes/ (anciens ids b3-*, annonce du répondeur) sont listées à part.
"""
import glob
import json
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, "..", "..", "out", "audio"))


def dur(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def mmss(s):
    s = int(round(s))
    return f"{s // 60}:{s % 60:02d}"


def main():
    path = os.path.join(HERE, "durations.json")
    old = {}
    if os.path.exists(path):
        with open(path) as f:
            old = json.load(f)
    res = {}
    for f in sorted(glob.glob(os.path.join(OUT, "*.m4a"))):
        k = os.path.splitext(os.path.basename(f))[0]
        s = dur(f)
        res[k] = {"duration": mmss(s), "seconds": round(s, 2)}
        if k in old and "transcript" in old[k]:
            res[k]["transcript"] = old[k]["transcript"]
    takes = {}
    for f in sorted(glob.glob(os.path.join(HERE, "takes", "*.m4a"))):
        k = os.path.splitext(os.path.basename(f))[0]
        s = dur(f)
        takes[k] = {"duration": mmss(s), "seconds": round(s, 2), "note": "prise rangée, non servie"}
        if k in old and "transcript" in old[k]:
            takes[k]["transcript"] = old[k]["transcript"]
    res["_takes"] = takes
    with open(path, "w") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
        f.write("\n")
    for k, v in res.items():
        if not k.startswith("_"):
            print(f"{k:14s} {v['duration']:>5s}  ({v['seconds']} s)")


if __name__ == "__main__":
    main()
