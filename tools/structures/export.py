"""Writes voxel canvases as .mcstructure files and draws isometric previews."""
import os, re, json, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from nbt import dump, Ints, Byte
VER = 18168865
def parse(b):
    m = re.match(r'^([^\[]+)(?:\[(.*)\])?$', b); st = {}
    if m.group(2):
        for kv in m.group(2).split(','):
            k, v = kv.split('='); st[k] = Byte(1) if v == 'true' else Byte(0) if v == 'false' else int(v) if re.match(r'^-?\d+$', v) else v
    return m.group(1), st
def write(b, folder):
    idx = Ints(b.a.reshape(-1).tolist()); pal = [{'name': n, 'states': st, 'version': VER} for n, st in map(parse, b.pal)]
    root = {'format_version': 1, 'size': [b.w, b.h, b.d], 'structure': {'block_indices': [idx, Ints([-1] * len(idx))], 'entities': [], 'palette': {'default': {'block_palette': pal, 'block_position_data': {}}}}, 'structure_world_origin': [0, 0, 0]}
    os.makedirs(folder, exist_ok=True); open(os.path.join(folder, b.name + '.mcstructure'), 'wb').write(dump(root))
# ---------------------------------------------------------------- preview colours
COL = {'birch': (196, 179, 123), 'bookshelf': (120, 90, 52), 'ladder': (124, 98, 60), 'stone': (125, 125, 125), 'grass_block': (105, 150, 70), 'dirt': (120, 85, 58), 'water': (60, 110, 210), 'lava': (240, 110, 20), 'sand': (220, 205, 160), 'red_sand': (190, 100, 40), 'snow': (240, 248, 252), 'ice': (170, 205, 250), 'packed_ice': (150, 190, 245), 'blue_ice': (120, 170, 245), 'smooth_stone': (158, 158, 158), 'stone_brick': (120, 120, 118), 'cobble': (115, 115, 115), 'moss': (90, 115, 45), 'gravel': (135, 128, 125), 'gold_block': (245, 210, 60), 'blackstone': (45, 40, 48), 'deepslate': (75, 75, 80), 'basalt': (80, 80, 85), 'quartz': (235, 230, 222), 'spruce': (100, 75, 45), 'oak': (165, 130, 80), 'dark_oak': (65, 45, 25), 'cherry': (225, 175, 170), 'bamboo': (110, 150, 50), 'glass': (200, 225, 230), 'terracotta': (155, 95, 70), 'wool': (220, 220, 220), 'leaves': (60, 110, 40), 'hay': (190, 160, 40), 'andesite': (135, 135, 138), 'calcite': (225, 225, 220), 'tuff': (105, 108, 100), 'soul': (80, 62, 50), 'bone': (225, 220, 195), 'farmland': (100, 65, 40), 'path': (150, 125, 70), 'coarse': (118, 85, 60), 'podzol': (110, 78, 45), 'mud': (60, 57, 60), 'magma': (150, 65, 25), 'campfire': (220, 130, 40), 'lantern': (255, 205, 90), 'obsidian': (25, 20, 38), 'crying': (45, 15, 90), 'amethyst': (135, 100, 190), 'end_stone': (220, 222, 160), 'purpur': (170, 125, 170), 'prismarine': (100, 160, 150), 'red': (165, 40, 35), 'white': (235, 235, 235), 'flower': (230, 120, 150), 'fern': (80, 140, 60), 'barrel': (120, 90, 55), 'bell': (240, 200, 60), 'diorite': (205, 205, 208), 'packed_mud': (140, 105, 80), 'sword': (180, 180, 190), 'wheat': (200, 175, 70), 'short_grass': (110, 165, 70), 'poppy': (220, 50, 40), 'dandelion': (245, 215, 50), 'azure_bluet': (230, 235, 240), 'cornflower': (80, 110, 220), 'oxeye_daisy': (240, 240, 235), 'waterlily': (40, 120, 40), 'crimson': (120, 35, 60), 'nether_brick': (70, 15, 20), 'orange_stained_glass': (235, 130, 40), 'red_stained_glass': (200, 50, 40), 'yellow_stained_glass': (240, 215, 60), 'black_stained_glass': (25, 25, 30), 'tinted_glass': (60, 45, 75), 'lime_stained_glass': (130, 220, 60), 'iron': (215, 215, 215), 'copper': (195, 110, 80), 'lightning_rod': (200, 120, 90), 'mushroom': (190, 40, 40), 'spruce_leaves': (55, 95, 60), 'dark_oak_leaves': (50, 95, 35), 'smithing_table': (60, 60, 70), 'brown_wool': (115, 75, 45), 'red_wool': (165, 45, 40), 'gray_wool': (70, 75, 80), 'hay_block': (190, 160, 40)}
def colours(packs):
    c = {}
    for f in os.listdir(os.path.join(packs, 'blocks')):
        b = json.load(open(os.path.join(packs, 'blocks', f)))['minecraft:block']; m = b['components'].get('minecraft:map_color'); 
        if isinstance(m, dict): m = m.get('color')
        c[b['description']['identifier']] = tuple(int(m[i:i + 2], 16) for i in (1, 3, 5)) if m else (200, 60, 200)
    return c
def colour(b, C):
    n = b.split('[')[0]
    if n in C: return C[n]
    k = n.replace('minecraft:', ''); best = max((x for x in COL if x in k), key=len, default=None); return COL[best] if best else (255, 0, 255)
def preview(b, path, C, scale=6, deep=None):
    from PIL import Image, ImageDraw
    W, H, D = b.a.shape; s = scale; im = Image.new('RGB', ((W + D) * s + 20, (W + D) * s // 2 + H * s + 20), (150, 190, 225)); dr = ImageDraw.Draw(im); air = b.ix.get('minecraft:air', -9); solid = (b.a != -1) & (b.a != air); ox, oy = D * s + 10, H * s + 10; cols = [colour(p, C) for p in b.pal]; thin = [any(t in p for t in ('_slab', 'herb_', 'flower', 'cluster', 'cushion', 'carpet', 'lattice', 'broken_blade', 'fern', 'short_grass')) for p in b.pal]
    lo = max(0, b.g - 2) if deep is None else 0; full = solid & ~np.array(thin + [False])[b.a]
    for x in range(W):
        for z in range(D):
            for y in range(lo, H):
                if not solid[x, y, z]: continue
                tv = y + 1 >= H or not full[x, y + 1, z]; rv = x + 1 >= W or not full[x + 1, y, z]; lv = z + 1 >= D or not full[x, y, z + 1]
                if not (tv or rv or lv): continue
                c = cols[b.a[x, y, z]]; hh = s // 2 if thin[b.a[x, y, z]] else s; px, py = ox + (x - z) * s, oy + (x + z) * s // 2 - (y - b.g) * s; sh = lambda k: tuple(int(max(0, min(255, v * k))) for v in c)
                top = [(px, py - hh), (px + s, py - hh + s // 2), (px, py - hh + s), (px - s, py - hh + s // 2)]
                if tv or hh < s: dr.polygon(top, fill=sh(1.08))
                if lv: dr.polygon([(px - s, py - hh + s // 2), (px, py - hh + s), (px, py + s), (px - s, py + s // 2)], fill=sh(0.86))
                if rv: dr.polygon([(px + s, py - hh + s // 2), (px, py - hh + s), (px, py + s), (px + s, py + s // 2)], fill=sh(0.68))
    im.save(path)
