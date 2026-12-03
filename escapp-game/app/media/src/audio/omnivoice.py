"""Client OmniVoice (VoiceStudio local) : voix parlées du jeu, avec cache versionné dans .cache/.

Partagé par voices.py (messages vocaux, films.py) et par media/src/video/audio.py (vidéos).
Aucune dépendance hors bibliothèque standard + ffmpeg.

Chaque personnage : profil enregistré dans VoiceStudio, attributs `instruct` (vocabulaire anglais
uniquement : gender, age, pitch, style), graine fixe (timbre stable d’une réplique à l’autre) et vitesse.
Profils (préréglages FRANÇAIS, ce qui évite l’accent anglais) :
  04c165f3 = French Explainer (homme), 15de1666 = French Narrator (femme),
  e35d24bb = French Companion (femme jeune).
Serveur : voicestudio serve (127.0.0.1:3900), niveau global « quality » (num_step 32).
"""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import urllib.request

OMNI_URL = os.environ.get("OMNIVOICE_URL", "http://127.0.0.1:3900/v1/audio/speech")
NUM_STEP = 32
HOMME, FEMME, JEUNE = "04c165f3", "15de1666", "e35d24bb"

CAST = {
    # personnages des messages vocaux
    "camille": {"voice": JEUNE, "instruct": "female, young adult, moderate pitch", "seed": 7, "speed": 1.05},
    "maman": {"voice": FEMME, "instruct": "female, middle-aged, moderate pitch", "seed": 11, "speed": 0.98},
    "jojo": {"voice": HOMME, "instruct": "male, young adult, high pitch", "seed": 21, "speed": 1.08},
    "avocat": {"voice": HOMME, "instruct": "male, elderly, low pitch", "seed": 7, "speed": 0.92},
    "pdg": {"voice": HOMME, "instruct": "male, middle-aged, very low pitch", "seed": 5, "speed": 0.98},
    "max": {"voice": HOMME, "instruct": "male, young adult, moderate pitch", "seed": 3, "speed": 1.0},
    "enzo": {"voice": HOMME, "instruct": "male, young adult, low pitch", "seed": 9, "speed": 1.05},
    "josette": {"voice": FEMME, "instruct": "female, elderly, moderate pitch", "seed": 29, "speed": 0.9},
    "rh": {"voice": JEUNE, "instruct": "female, middle-aged, high pitch", "seed": 13, "speed": 1.0},
    # figurants des vidéos
    "steven": {"voice": HOMME, "instruct": "male, young adult, high pitch", "seed": 31, "speed": 1.1},
    "kelly": {"voice": JEUNE, "instruct": "female, young adult, high pitch", "seed": 17, "speed": 1.05},
    "gaetan": {"voice": HOMME, "instruct": "male, middle-aged, moderate pitch", "seed": 19, "speed": 0.95},
    "mc": {"voice": FEMME, "instruct": "female, middle-aged, low pitch", "seed": 23, "speed": 1.0},
    "secu": {"voice": HOMME, "instruct": "male, middle-aged, low pitch", "seed": 25, "speed": 0.95},
    "crowd1": {"voice": HOMME, "instruct": "male, young adult, moderate pitch", "seed": 41, "speed": 1.0},
    "crowd2": {"voice": JEUNE, "instruct": "female, young adult, moderate pitch", "seed": 43, "speed": 1.0},
    "crowd3": {"voice": HOMME, "instruct": "male, elderly, moderate pitch", "seed": 45, "speed": 0.95},
}
# graine de remplacement pour une réplique ratée (clé : (personnage, texte))
SEED_OVERRIDE: dict[tuple[str, str], int] = {}

CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".cache")


def _omni(c: dict, text: str, speed: float, seed: int, out_wav: str) -> None:
    body = json.dumps({"model": "omnivoice", "input": text, "voice": c["voice"], "language": "fr",
                       "instruct": c["instruct"], "speed": speed, "seed": seed, "response_format": "wav",
                       "num_step": NUM_STEP}).encode()
    last = None
    for _ in range(3):
        try:
            req = urllib.request.Request(OMNI_URL, data=body, headers={
                "Content-Type": "application/json", "X-OmniVoice-Client-Id": "claude-code"})
            with urllib.request.urlopen(req, timeout=900) as r:
                data = r.read()
            if data[:4] != b"RIFF":
                raise RuntimeError(data[:200])
            with open(out_wav, "wb") as f:
                f.write(data)
            return
        except Exception as e:  # noqa: BLE001
            last = e
    raise RuntimeError(f"OmniVoice a échoué pour {text!r} : {last}")


def wav_path(who: str, text: str, rate_mul: float = 1.0) -> str:
    """Chemin du wav 44,1 kHz mono d’une réplique (généré par OmniVoice s’il n’est pas en cache).
    `rate_mul` multiplie la vitesse de base du personnage (bornée à 0,8–1,3)."""
    c = CAST[who]
    seed = SEED_OVERRIDE.get((who, text), c["seed"])
    speed = round(min(1.3, max(0.8, c["speed"] * rate_mul)), 3)
    os.makedirs(CACHE, exist_ok=True)
    sig = f"{c['voice']}|{c['instruct']}|{seed}|{speed}|{NUM_STEP}|{text}"
    out = os.path.join(CACHE, f"{who}-omni-" + hashlib.sha1(sig.encode()).hexdigest()[:16] + ".wav")
    if not os.path.exists(out):
        raw = out + ".part"
        _omni(c, text, speed, seed, raw)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-ar", "44100", "-ac", "1", "-f", "wav", out],
                       check=True)
        os.remove(raw)
    return out
