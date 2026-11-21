#!/usr/bin/env python3
"""Étalonnage des portraits des spécialistes (src/atelier/img/*Agent-{96,192,236}.webp).

Les fonds violet néon de certains portraits (Isabelle, Sarah, Patrick) jurent avec la palette du
cabinet (encre #0c0f0e, vert sapin #0f6e4c, émeraude #3fd49a). Ce script ramène les teintes
violettes et magenta (232° à 345°) vers un vert d'encre désaturé et assombri. Les visages
(teintes chaudes 0°–50°), les noirs et les blancs ne sont pas touchés : seuls les pixels saturés
de la plage violette changent, avec un fondu aux bords de la plage pour éviter tout liseré.

Traitement fait une fois, hors exécution : les WebP produits sont versionnés, aucune dépendance
n'est ajoutée au site. Idempotent (une image déjà étalonnée n'a plus de violet à déplacer).
Usage : python3 scripts/etalonner-portraits.py [--originaux DOSSIER]   (Pillow + NumPy)
"""
import colorsys, glob, os, sys
import numpy as np
from PIL import Image

DOSSIER = os.path.join(os.path.dirname(__file__), '..', 'src', 'atelier', 'img')
CIBLE_TEINTE = 155 / 360   # vert sapin / émeraude
DEBUT, FIN, FONDU = 232 / 360, 345 / 360, 14 / 360

def poids_violet(h):
    w = np.zeros_like(h)
    plein = (h >= DEBUT + FONDU) & (h <= FIN - FONDU)
    w[plein] = 1
    bas = (h >= DEBUT) & (h < DEBUT + FONDU); w[bas] = (h[bas] - DEBUT) / FONDU
    haut = (h > FIN - FONDU) & (h <= FIN); w[haut] = (FIN - h[haut]) / FONDU
    return w

def etalonner(img):
    rgba = np.asarray(img.convert('RGBA')).astype(np.float32) / 255
    rgb = rgba[..., :3]
    mx, mn = rgb.max(-1), rgb.min(-1)
    v = mx; s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    d = np.maximum(mx - mn, 1e-6)
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
    w = poids_violet(h) * np.clip((s - 0.12) / 0.18, 0, 1)   # seuls les pixels nettement colorés
    h2 = h * (1 - w) + CIBLE_TEINTE * w
    s2 = s * (1 - w * 0.5)
    v2 = v * (1 - w * 0.3)
    # HSV → RGB vectorisé
    i = np.floor(h2 * 6).astype(int) % 6; f = h2 * 6 - np.floor(h2 * 6)
    p, q, t = v2 * (1 - s2), v2 * (1 - f * s2), v2 * (1 - (1 - f) * s2)
    choix = [(v2, t, p), (q, v2, p), (p, v2, t), (p, q, v2), (t, p, v2), (v2, p, q)]
    out = np.zeros_like(rgb)
    for k, (a, bb, c) in enumerate(choix):
        m = i == k
        out[..., 0][m], out[..., 1][m], out[..., 2][m] = a[m], bb[m], c[m]
    rgba[..., :3] = out
    return Image.fromarray((np.clip(rgba, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA'), float(w.mean())

if __name__ == '__main__':
    for f in sorted(glob.glob(os.path.join(DOSSIER, '*Agent-*.webp'))):
        im = Image.open(f)
        res, part = etalonner(im)
        if part < 0.05:   # portrait sans fond violet : fichier laissé tel quel
            continue
        res.save(f, 'WEBP', quality=82, method=6)
        print(f'{os.path.basename(f)} : {part * 100:.1f} % des pixels ramenés vers le vert')
