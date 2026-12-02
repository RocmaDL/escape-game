#!/usr/bin/env python3
# Convertit une fois pour toutes une ligne manuscrite en tracés SVG : aucune police au moment du rendu,
# l’indice ne peut donc pas changer d’aspect d’une machine à l’autre (audit 05, P0-1).
# Formes de départ : Caveat (OFL, kit/fonts/caveat), instance de graisse choisie ; chaque lettre reçoit un petit
# désordre (rotation, échelle, ligne de base, approche) comme une vraie écriture à main levée.
# Usage : python3 media/src/images/tools/handpath.py 430 "15 allée des" "Magnolias !!" > media/src/images/kit/hand-adresse.js
import json, math, os, random, re, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

here = os.path.dirname(os.path.abspath(__file__))
wght = float(sys.argv[1])
lines = sys.argv[2:]
font = instantiateVariableFont(TTFont(os.path.join(here, "../kit/fonts/caveat/Caveat_wght.ttf")), {"wght": wght})
gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]
rnd = random.Random(7)
out = []
for text in lines:
    x, paths = 0.0, []
    for ch in text:
        name = cmap[ord(ch)]
        if ch != " ":
            r, sc, dy = math.radians(rnd.uniform(-4, 4)), rnd.uniform(0.95, 1.06), rnd.uniform(-14, 14)
            c, s = math.cos(r) * sc, math.sin(r) * sc
            pen = SVGPathPen(gs)
            # (x, y) police (y vers le haut) → SVG (y vers le bas), rotation autour de l’origine de la lettre
            gs[name].draw(TransformPen(pen, (c, -s, -s, -c, x, dy)))
            paths.append(re.sub(r"-?\d+\.\d+", lambda m: "%.1f" % float(m.group()), pen.getCommands()))
        x += hmtx[name][0] * rnd.uniform(0.96, 1.02)
    out.append({"d": " ".join(paths), "w": round(x)})
print("// Généré par tools/handpath.py (formes : Caveat, OFL ; graisse %d). Ne pas éditer à la main." % wght)
print("// Unités : 1/1000 de corps, y vers le bas, ligne de base à 0.")
print("window.HAND_ADRESSE = " + json.dumps(out, ensure_ascii=False) + ";")
