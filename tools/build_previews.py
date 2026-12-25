#!/usr/bin/env python3
"""Draws docs/images/*.png with the offline previewer: pictures of the models, icons and buildings, not game screenshots.
usage: python3 tools/build_previews.py"""
import sys, os, math, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path[:0] = [ROOT + '/tools', ROOT + '/tools/art']
from PIL import Image
from model import render
import creatures_art as CA, humanoids as HU
PLACES = ('clearwater', 'sect_azure', 'thunder_pagoda', 'sect_crimson', 'azure_ruins', 'sect_frost', 'heaven_arrival', 'hollow_palace')
OUT = ROOT + '/docs/images'; os.makedirs(OUT, exist_ok=True); BG = (47, 54, 70)
def sheet(ims, cols, size, out, gap=6):
    rows = math.ceil(len(ims) / cols); S = Image.new('RGB', (cols * (size[0] + gap) + gap, rows * (size[1] + gap) + gap), BG)
    for i, im in enumerate(ims): S.paste(im, (gap + (i % cols) * (size[0] + gap), gap + (i // cols) * (size[1] + gap)))
    S.save(f'{OUT}/{out}', optimize=True); print(out, S.size)
def shot(m, size=230, yaw=32):
    g = m.geo(); t, glow = m.paint(); return render(g, t, size, yaw, 14, glow=glow)
sheet([shot(f()) for f in CA.CREATURE_MODELS.values()], 6, (230, 230), 'creatures.png')
sheet([shot(HU.humanoid(k, **v)) for k, v in HU.FOES.items()], 6, (230, 230), 'foes.png')
sheet([shot(HU.humanoid(k, **v), 170) for k, v in HU.SKINS.items()], 8, (170, 170), 'people.png')
def fit(p, w, h):
    im = Image.open(p).convert('RGB'); sky = im.getpixel((0, 0)); im.thumbnail((w, h), Image.LANCZOS); c = Image.new('RGB', (w, h), sky); c.paste(im, ((w - im.width) // 2, h - im.height)); return c
sys.path.insert(0, ROOT + '/tools/structures'); import sites, export, tempfile
T = tempfile.mkdtemp(); FN = {f.__name__: f for f in sites.ALL}
for n in PLACES: export.preview(FN[n](), f'{T}/{n}.png', export.colours(ROOT + '/packs/PathOfTheImmortal_BP'), 6, True if n in ('heaven_arrival', 'hollow_palace') else None)
sheet([fit(f'{T}/{n}.png', 620, 440) for n in PLACES], 2, (620, 440), 'places.png')
