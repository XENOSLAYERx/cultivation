"""Blocks: 16x16 tile textures, custom geometry models and the table every block definition is generated from."""
import numpy as np
from PIL import Image
from model import Model, vnoise, rng_of
from pix import RAMPS
N = 16
def T(name, ramp, sh, alpha=None, over=None):
    y, x = np.mgrid[0:N, 0:N]; q = np.clip(np.floor((sh + ((x + y) % 2) * .04) * 6), 0, 5).astype(int); c = np.zeros((N, N, 4), np.uint8); c[..., :3] = np.array(RAMPS[ramp])[q]; c[..., 3] = 255 if alpha is None else np.where(alpha, 255, 0)
    for m, r, i in over or []: c[m, :3] = np.array(RAMPS[r])[i if np.isscalar(i) else np.clip(i[m], 0, 5).astype(int)]; c[m, 3] = 255
    c[c[..., 3] == 0, :3] = 0; return Image.fromarray(c, 'RGBA')
G = lambda n, c, seed='': tnoise(n + seed, c)
def tnoise(seed, cell):  # tileable value noise
    r = rng_of(seed); k = max(2, int(round(N / cell))); g = r.random((k, k)); t = np.arange(N) / N * k; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); a = g[i % k][:, i % k]; b = g[i % k][:, (i + 1) % k]; c = g[(i + 1) % k][:, i % k]; d = g[(i + 1) % k][:, (i + 1) % k]
    return (a * (1 - f) + b * f) * (1 - f[:, None]) + (c * (1 - f) + d * f) * f[:, None]
y, x = np.mgrid[0:N, 0:N]
stone = lambda n, lo=.30, a=.34: lo + a * tnoise(n, 4) + .16 * tnoise(n + 'b', 1.6)
def ore(name, base, ramp, k=5, baselo=.38):
    r = rng_of(name); m = np.zeros((N, N), int)
    for _ in range(k):
        cx, cy = r.integers(2, 14, 2); w = r.integers(1, 3)
        for dy in range(-2, 3):
            for dx in range(-w, w + 1):
                if abs(dx) + abs(dy) <= 2 and r.random() > .12: m[(cy + dy) % N, (cx + dx) % N] = 3 + (dx + dy < 0) + (dx == -1 and dy == -1)
    e = np.zeros((N, N), bool)
    for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)): e |= np.roll(m, (sy, sx), (0, 1)) > 0
    return T(name, base, stone(name, baselo, .22), over=[(e & (m == 0), base, 1), (m > 0, ramp, m)])
def bricks(name, ramp, h=4, w=8, m=.12, trim=None):
    row = y // h; o = (row % 2) * (w // 2); bx = (x + o) % w; r = rng_of(name).random((N, N)); tone = r[row, ((x + o) // w) % N] * .2; e = (y % h == h - 1) | (bx == w - 1); hi = (y % h == 0) & ~e; sh = .48 + tone + .10 * tnoise(name, 3) + .14 * hi; sh = np.where(e, m, sh); return T(name, ramp, sh, over=[(e, trim, 2)] if trim else None)
def tiles(name, ramp, k=8, inlay=None):
    e = (x % k == 0) | (y % k == 0); d = np.abs(x % k - k / 2) + np.abs(y % k - k / 2); sh = .56 + .18 * (((x // k) + (y // k)) % 2) - .1 * (d / k) + .08 * tnoise(name, 3) + .14 * ((x % k == 1) | (y % k == 1)); return T(name, ramp, np.where(e, .15, sh), over=[(e, inlay, 3)] + [(d < 1.6, inlay, 4)] if inlay else None)
def planks(name, ramp):
    row = y // 4; r = rng_of(name).random(8); sh = .44 + r[row] * .16 + .14 * np.sin(x * .7 + r[row] * 20 + 2 * tnoise(name, 4)) + .06 * tnoise(name + 'z', 2); e = (y % 4 == 3) | ((x + row * 5) % 16 == 0); return T(name, ramp, np.where(e, .24, sh))
def pillar(name, ramp, trim): sh = .34 + .42 * np.cos((x - 5) / 16 * 3.2) + .06 * tnoise(name, 3); b = (y == 0) | (y == 15); b2 = (y == 1) | (y == 14); return T(name, ramp, sh, over=[(b, trim, 2), (b2, trim, 4)])
def rtop(name, ramp, trim): d = np.maximum(np.abs(x - 7.5), np.abs(y - 7.5)); return T(name, ramp, .5 + .2 * tnoise(name, 3) + .12 * (d.astype(int) % 2), over=[(d > 7, trim, 2), ((d > 5.9) & (d < 7), trim, 4)])
def roof(name, ramp): c = np.abs((x % 4) - 1.5); sh = .62 - .16 * c + .10 * ((y // 5) % 2) * 0 + .06 * tnoise(name, 3); e = y % 5 == 4; lip = y % 5 == 3; sh = np.where(e, .12, np.where(lip & (c < 1), .92, sh)); return T(name, ramp, np.where(x % 4 == 3, .18, sh))
def lattice(name, ramp): m = (x % 5 == 0) | (y % 5 == 0) | ((x + y) % 10 == 5) & False; f = (x == 0) | (x == 15) | (y == 0) | (y == 15); dia = (np.abs(x - 7.5) + np.abs(y - 7.5)).round() == 6; a = m | f | dia; return T(name, 'paper', .78 + .1 * tnoise(name, 3), over=[(a, ramp, np.where(f, 2, 3))])
def turf_side(name, ramp, base, blo=.34): d = 3 + (tnoise(name + 'e', 2)[0] * 4).astype(int); return T(name, base, stone(name, blo, .24), over=[(y < d[x], ramp, (2 + 3 * tnoise(name + 'g', 1.6)).astype(int)), (y == d[x], ramp, 1)])
def leaves(name, ramp, hi=None): n = tnoise(name, 1.8); r = rng_of(name).random((N, N)); return T(name, ramp, .22 + .7 * n, alpha=r + n * .5 > .42, over=[((r > .93), hi, 4)] if hi else None)
def cross(name, fn):  # plant sprite on transparent 16x16
    c = np.zeros((N, N, 4), np.uint8); fn(lambda px, py, ramp, i: c.__setitem__((int(py), int(px)), (*RAMPS[ramp][max(0, min(5, int(i)))], 255)) if 0 <= px < N and 0 <= py < N else None); return Image.fromarray(c, 'RGBA')
def shards(name, ramp, cols):
    def f(p):
        for cx, h, w, lean in cols:
            for k in range(h):
                ww = w if k < h * .7 else max(1, int(w * (h - k) / (h * .3 + .1)));
                for d in range(ww): p(cx + d - ww // 2 + int(lean * k), 15 - k, ramp, 5 if d == 0 else (3 if d < ww - 1 else 1))
    return cross(name, f)
HERB_ART = dict(spirit_grass=('leaf', 'jade', 'blade'), jade_ginseng=('leaf', 'red', 'berry'), cloud_mushroom=('snow', 'azure', 'shroom'), moonflower=('leaf', 'ice', 'flower'), dragon_fern=('crimson', 'leaf', 'fern'), ember_blossom=('wood', 'ember', 'flower'), frost_petal=('azure', 'ice', 'lotus'), thunder_root=('violet', 'gold', 'bolt'), soul_flower=('ink', 'void', 'bell'), void_orchid=('void', 'violet', 'flower'), golden_lotus=('leaf', 'gold', 'lotus'), immortal_peony=('leaf', 'crimson', 'peony'))
def herb(hid, stage):
    a, b, kind = HERB_ART[hid]; r = rng_of(hid); g = [.35, .62, 1][min(stage, 2)]; ripe = stage >= 2
    def f(p):
        if kind == 'shroom':
            for cx, h in ((8, 9), (4, 5), (12, 6)):
                h = max(2, int(h * g)); [p(cx + d, 15 - k, a, 4 - (d > 0)) for k in range(h) for d in (0, 1)]; w = max(1, int((3 if cx != 8 else 4) * g))
                for j in range(3):
                    for d in range(-w + j, w + 2 - j): p(cx + d, 15 - h - j, b, (2, 3, 5)[j] if (d + j) % 3 else 4)
            return
        stems = {'blade': [(3, 7, -.25), (5, 11, -.12), (8, 14, .02), (10, 10, .15), (12, 8, .3)], 'fern': [(8, 13, 0), (6, 10, -.4), (10, 10, .4), (7, 7, -.8), (9, 7, .8)]}.get(kind, [(8, 10, 0)])
        for cx, h, lean in stems:
            h = max(3, int(h * g))
            for k in range(h): X = cx + lean * k; p(X, 15 - k, a, 2 + (k > h * .5) + (k > h * .8)); (kind == 'fern' and k % 2 and [p(X + s, 15 - k + 1, a, 4) for s in (-1, 1)])
            if kind == 'blade' and ripe: p(cx + lean * h, 15 - h, b, 5); p(cx + lean * h, 16 - h, b, 4)
        if kind not in ('blade', 'fern'):
            h = max(3, int(10 * g)); L = 3 if stage else 2
            for s in (-1, 1): [p(8 + s * (d + 1), 14 - d // 2 - (s > 0), a, 4 - d // 2) for d in range(L + 1)]; [p(8 + s * (d + 1), 11 - d // 2, a, 4 - d // 2) for d in range(L) if stage]
            cy = 15 - h
            if not ripe: p(8, cy, b, 3); p(8, cy - 1, b, 4); return
            if kind == 'berry': [p(8 + dx, cy + dy, b, 4 if (dx, dy) == (0, -1) else 3) for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
            if kind == 'flower': [p(8 + dx, cy + dy, b, 5 if dx * dy == 0 else 3) for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2) if abs(dx) + abs(dy) <= 3]; p(8, cy, 'gold', 4); p(8, cy + 1, 'gold', 3)
            if kind == 'peony': [p(8 + dx, cy + dy, b, 2 + (dx * 2 + dy * 3) % 4) for dx in range(-3, 4) for dy in range(-3, 3) if abs(dx) + abs(dy) <= 4]; p(8, cy, 'gold', 5)
            if kind == 'lotus':
                for d in range(-4, 5): [p(8 + d, cy + j, b, 5 - j if d % 2 == 0 else 3) for j in range(-(3 - abs(d) // 2) - (d % 2 == 0), 2)]
                p(8, cy, 'gold', 5)
            if kind == 'bolt': [p(8 + dx, cy + dy, b, 5 if i % 2 else 4) for i, (dx, dy) in enumerate(((1, -4), (0, -3), (-1, -2), (0, -2), (1, -1), (0, 0), (-1, 1), (3, 0), (4, -1), (-3, -1), (-4, 0)))]
            if kind == 'bell': [p(8 + dx + ox, cy + dy + oy, b, 3 + (dx == 0)) for ox, oy in ((-3, 1), (3, 0), (0, -2)) for dx in (-1, 0, 1) for dy in (0, 1, 2) if not (dy == 0 and dx)]; [p(8 + ox, cy + oy + 3, 'ice', 5) for ox, oy in ((-3, 1), (3, 0), (0, -2))]
    return cross(hid, f)
RUNES = ["...##......####....#..#....####....#..#.....##..", "..#..#.....#.......####.....##.....####....#..#."]
def rune(base, ramp, k, lit=True):
    r = rng_of('rune' + str(k)); m = np.zeros((N, N), bool); g = r.random((7, 4)) > .42; g = np.concatenate([g, g[:, ::-1]], 1); m[4:11, 4:12] = g; m[3, 4:12] = m[11, 4:12] = True; fr = (x == 1) | (x == 14); return T('rune', base, stone('rune', .30, .2), over=[(fr, base, 1), (m, ramp, 5 if lit else 1), (np.roll(m, 1, 1) & ~m, ramp, 3 if lit else 0)])
ELS = ['violet', 'ember', 'azure', 'jade', 'gold', 'ice']  # rune pillar states 0..5

TEX = {}
def build_textures():
    t = TEX
    t['spirit_stone_ore'] = ore('spirit_stone_ore', 'steel', 'azure'); t['spirit_iron_ore'] = ore('spirit_iron_ore', 'steel', 'snow', 6); t['azure_jade_ore'] = ore('azure_jade_ore', 'steel', 'jade', 5); t['star_metal_ore'] = ore('star_metal_ore', 'ink', 'violet', 6, .30); t['void_crystal_ore'] = ore('void_crystal_ore', 'void', 'violet', 5, .22); t['immortal_jade_ore'] = ore('immortal_jade_ore', 'snow', 'jade', 5, .5)
    t['jade_bricks'] = bricks('jade_bricks', 'jade'); t['jade_tiles'] = tiles('jade_tiles', 'jade', 8, 'gold'); t['azure_bricks'] = bricks('azure_bricks', 'steel'); t['vermilion_planks'] = planks('vermilion_planks', 'red'); t['vermilion_pillar'] = pillar('vermilion_pillar', 'red', 'gold'); t['vermilion_pillar_top'] = rtop('vermilion_pillar_top', 'wood', 'gold'); t['jade_pillar'] = pillar('jade_pillar', 'jade', 'gold'); t['jade_pillar_top'] = rtop('jade_pillar_top', 'jade', 'gold')
    t['roof_azure'] = roof('roof_azure', 'azure'); t['roof_gold'] = roof('roof_gold', 'gold'); t['roof_dark'] = roof('roof_dark', 'ink'); t['lattice'] = lattice('lattice', 'wood')
    t['abyss_stone'] = T('abyss_stone', 'void', stone('abyss_stone', .16, .40)); t['abyss_turf'] = T('abyss_turf', 'violet', .14 + .5 * tnoise('at', 1.8)); t['abyss_turf_side'] = turf_side('abyss_turf_side', 'violet', 'void', .14)
    t['heaven_marble'] = T('heaven_marble', 'snow', .62 + .24 * tnoise('hm', 5) - .30 * (np.abs(tnoise('hmv', 6) - .5) < .035)); t['heaven_tiles'] = tiles('heaven_tiles', 'snow', 16, 'gold'); t['cloud_block'] = T('cloud_block', 'snow', .72 + .26 * tnoise('cb', 5))
    t['immortal_turf'] = T('immortal_turf', 'jade', .40 + .5 * tnoise('it', 1.7), over=[(rng_of('itf').random((N, N)) > .97, 'gold', 5)]); t['immortal_turf_side'] = turf_side('immortal_turf_side', 'jade', 'snow', .5); t['immortal_jade_block'] = T('ijb', 'jade', .5 + .3 * (((x * .8 + y * .5) // 4) % 3) / 2 + .1 * tnoise('ijb', 3), over=[((x == 0) | (y == 0) | (x == 15) | (y == 15), 'gold', 3)])
    t['spirit_log'] = T('spirit_log', 'snow', .34 + .30 * rng_of('sl').random(N)[None, :] + .16 * tnoise('sl', 3), over=[((np.abs(tnoise('slv', 3) - .5) < .04) & (x % 5 < 2), 'jade', 4)]); d = np.hypot(x - 7.5, y - 7.5); t['spirit_log_top'] = T('slt', 'paper', .5 + .24 * np.sin(d * 1.9) + .06 * tnoise('slt', 3), over=[(d > 8.2, 'snow', 2), ((d > 2.4) & (d < 3.2), 'jade', 4)])
    t['spirit_leaves'] = leaves('spirit_leaves', 'crimson', 'snow'); r = T('q', 'crimson', np.zeros((N, N))); t['blossom_leaves'] = Image.fromarray(_pink(np.array(leaves('blossom_leaves', 'crimson', 'snow'))), 'RGBA'); del t['spirit_leaves']; t['ginkgo_leaves'] = leaves('ginkgo_leaves', 'gold', 'amber'); t['jade_leaves'] = leaves('jade_leaves', 'jade', 'snow')
    t['spirit_soil'] = T('ss', 'wood', .24 + .34 * tnoise('ss', 1.7) + .1 * (y % 4 == 0), over=[(rng_of('ssf').random((N, N)) > .95, 'jade', 4)]); t['spirit_soil_side'] = T('sss', 'wood', stone('sss', .22, .3), over=[(rng_of('ssg').random((N, N)) > .97, 'jade', 3)]); t['spirit_vein'] = T('sv', 'azure', .22 + .3 * tnoise('sv', 4), over=[(np.abs(tnoise('svv', 5) - .5) < .11, 'ice', 5), ((np.abs(tnoise('svv', 5) - .5) < .17) & (np.abs(tnoise('svv', 5) - .5) >= .11), 'azure', 4)])
    t['blood_sand'] = T('bs', 'ember', .40 + .2 * tnoise('bs', 1.6) + .12 * np.sin(y * .8 + x * .25)); t['war_soil'] = T('ws', 'ink', .24 + .34 * tnoise('ws', 1.8), over=[(rng_of('wsf').random((N, N)) > .965, 'steel', 3), (rng_of('wsg').random((N, N)) > .985, 'crimson', 2)])
    t['crimson_crystal_cluster'] = shards('ccc', 'crimson', [(8, 13, 4, 0), (4, 8, 3, -.15), (12, 9, 3, .15)]); t['frost_crystal_cluster'] = shards('fcc', 'ice', [(7, 14, 4, .05), (3, 7, 3, -.2), (12, 10, 3, .2)]); t['spirit_crystal_cluster'] = shards('scc', 'jade', [(8, 12, 4, -.05), (4, 9, 3, -.2), (12, 7, 3, .25)]); t['void_crystal_cluster'] = shards('vcc', 'violet', [(8, 14, 3, .06), (5, 9, 3, -.2), (12, 11, 3, .12)])
    def bb(p): [p(5 + k * .45, 15 - k, 'steel', 4 if k % 3 else 5) or p(6 + k * .45, 15 - k, 'steel', 2) for k in range(9)]; [p(9 + d, 6, 'wood', 3) for d in range(-2, 4)]; [p(10 + k * .45, 5 - k, 'wood', 2) for k in range(4)]; [p(12 + d, 15 - d, 'steel', 3) for d in (0, 1)]
    t['broken_blade'] = cross('bb', bb)
    for i, e in enumerate(ELS): t[f'rune_pillar_{i}'] = rune('steel', e, i)
    t['rune_pillar_off'] = rune('steel', 'ink', 9, False); t['rune_pillar_top'] = rtop('rune_pillar_top', 'steel', 'gold')
    for h in HERB_ART:
        for st in range(3): t[f'herb_{h}_{st}'] = herb(h, st)
    return t
def _pink(a): m = a[..., 3] > 0; g = a[m, :3].astype(float); lum = g.mean(1, keepdims=True) / 255; a[m, :3] = np.clip(np.array([[150, 60, 95]]) + lum * np.array([[160, 190, 175]]), 0, 255).astype(np.uint8); return a

# ---------------------------------------------------------------- custom geometry
def bm(name): m = Model('block_' + name, (2, 2.5), square=True); return m, m.bone('block', [0, 0, 0])
def furnace():
    m, b = bm('alchemy_furnace'); b.cube([-6, 4, -6], [12, 8, 12], 'metal', 'amber', over={k: _tao for k in ('north', 'south', 'east', 'west')}); b.cube([-7, 11, -7], [14, 2, 14], 'metal', 'gold'); b.cube([-5, 2.6, -5], [10, 1.6, 10], 'metal', 'amber'); [b.cube([sx * 5 - 1, 0, sz * 5 - 1], [2, 5, 2], 'metal', 'gold', tag='leg') for sx in (-1, 1) for sz in (-1, 1)]; b.cube([-5, 13, -5], [10, 2, 10], 'metal', 'amber', tag='lid'); b.cube([-3, 15, -3], [6, 1.6, 6], 'metal', 'amber', tag='lid2'); b.cube([-1, 16.6, -1], [2, 2.4, 2], 'metal', 'gold'); [b.cube([sx * 7 - (1 if sx < 0 else 0), 8, -2], [1, 5, 4], 'metal', 'gold', tag='ear') for sx in (-1, 1)]; b.cube([-3, .2, -3], [6, 2.4, 6], 'glow', 'ember', glow=True); return m
def _tao(F): F.rows(['.gg..gg.', 'g..gg..g', 'g.g..g.g', '.g.gg.g.', '..g..g..'], int(F.W / 2) - 4, 5, {'g': ('gold', 4)}); F.rect(0, 1, F.W, 2, 'gold', 3)
def anvil(): m, b = bm('refining_anvil'); b.cube([-7, 0, -7], [14, 3, 14], 'stone', 'steel'); b.cube([-4, 3, -4], [8, 5, 8], 'stone', 'ink'); b.cube([-7, 8, -4.6], [14, 5, 9.2], 'metal', 'steel', over={'north': _tao, 'south': _tao}); b.cube([-7.6, 9, -3], [15.2, 2.6, 6], 'metal', 'ink'); b.cube([-5, 13, -2], [10, .6, 4], 'glow', 'ember', glow=True); return m
def stele(): m, b = bm('root_monolith'); b.cube([-7.8, 0, -6], [15.6, 3, 12], 'stone', 'steel'); b.cube([-6.6, 3, -4.6], [13.2, 2, 9.2], 'stone', 'ink'); b.cube([-5.4, 5, -3], [10.8, 20, 6], 'stone', 'steel', over={'north': _stele, 'south': _stele}); b.cube([-6.6, 25, -3.8], [13.2, 2.4, 7.6], 'stone', 'jade'); b.cube([-4.4, 27.4, -2.6], [8.8, 2, 5.2], 'stone', 'jade'); return m
def _stele(F): 
    r = rng_of('stele'); c = int(F.W / 2); F.rect(2, 2, F.W - 2, 3, 'gold', 3); F.rect(2, F.H - 3, F.W - 2, F.H - 2, 'gold', 3)
    for j in range(5):
        g = r.random((5, 3)) > .4; g = np.concatenate([g, g[:, ::-1]], 1)
        for yy, xx in zip(*np.nonzero(g)): F.col[5 + j * 7 + yy, c - 3 + xx] = F.ramp('ice')[5]; F.col[5 + j * 7 + yy, min(F.W - 1, c - 2 + xx)] = F.ramp('azure')[4]
def cushion(): m, b = bm('meditation_cushion'); b.cube([-7, 0, -7], [14, 3, 14], 'cloth', 'violet', trim='gold'); b.cube([-6, 3, -6], [12, 1.4, 12], 'cloth', 'violet', over={'up': _lotus}, tag='top'); [b.cube([sx * 7.2 - .8, 0, sz * 7.2 - .8], [1.6, 1.6, 1.6], 'hair', 'gold', tag='tas') for sx in (-1, 1) for sz in (-1, 1)]; return m
def _lotus(F): yy, xx = F.grid(); d = np.hypot(xx - F.W / 2 + .5, yy - F.H / 2 + .5); a = np.arctan2(yy - F.H / 2 + .5, xx - F.W / 2 + .5); m = d < 5 + 3.4 * np.abs(np.cos(a * 4)); F.col[m] = F.ramp('gold')[3]; F.col[(d < 4 + 2.4 * np.abs(np.cos(a * 4)))] = F.ramp('snow')[4]; F.col[d < 2.4] = F.ramp('gold')[4]
def fcore(): m, b = bm('formation_core'); b.cube([-7, 0, -7], [14, 2, 14], 'stone', 'steel', over={'up': _array}); b.cube([-3, 2, -3], [6, 2, 6], 'metal', 'gold'); b.cube([-2, 5, -2], [4, 6, 4], 'crystal', 'azure', rot=[0, 45, 0], pivot=[0, 8, 0]); b.cube([-1, 11, -1], [2, 2, 2], 'crystal', 'ice', rot=[0, 45, 0], pivot=[0, 8, 0]); return m
def _array(F): yy, xx = F.grid(); d = np.hypot(xx - F.W / 2 + .5, yy - F.H / 2 + .5); a = np.arctan2(yy - F.H / 2 + .5, xx - F.W / 2 + .5); F.col[(np.abs(d - 12) < .8) | (np.abs(d - 8) < .6) | ((d > 8) & (d < 12) & (np.cos(a * 8) > .92))] = F.ramp('ice')[5]
def fflag(): m, b = bm('formation_flag'); b.cube([-2, 0, -2], [4, 1.4, 4], 'stone', 'steel'); b.cube([-.5, 1, -.5], [1, 22, 1], 'wood', 'wood'); b.cube([-.8, 23, -.8], [1.6, 2, 1.6], 'metal', 'gold'); b.cube([.5, 11, -.2], [9, 11, .4], 'cloth', 'azure', trim='gold', over={'north': _flag, 'south': _flag}); return m
def _flag(F): yy, xx = F.grid(); d = np.hypot(xx - F.W / 2 + .5, yy - F.H / 2 + .5); F.col[np.abs(d - 5) < .8] = F.ramp('gold')[4]; F.col[(d < 2)] = F.ramp('gold')[5]
def lantern(): m, b = bm('paper_lantern'); b.cube([-4, 3, -4], [8, 9, 8], 'glow', 'ember', glow=True, over={k: lambda F: (F.rect(0, 0, F.W, 1, 'red', 2), F.rect(0, F.H - 1, F.W, F.H, 'red', 2), [F.rect(i, 0, i + 1, F.H, 'red', 3) for i in range(0, F.W, 4)]) and None for k in ('north', 'south', 'east', 'west')}); b.cube([-3, 12, -3], [6, 1.4, 6], 'wood', 'wood'); b.cube([-3, 1.6, -3], [6, 1.4, 6], 'wood', 'wood'); b.cube([-.5, 13, -.5], [1, 3, 1], 'wood', 'wood'); b.cube([-.7, -.0, -.7], [1.4, 1.8, 1.4], 'hair', 'gold'); return m
def lion(): 
    m, b = bm('stone_lion'); b.cube([-7, 0, -7.6], [14, 4, 15.2], 'stone', 'steel'); b.cube([-4, 4, -1], [8, 9, 7], 'stone', 'steel'); b.cube([-4, 4, -6], [2.6, 7, 3], 'stone', 'steel', tag='paw'); b.cube([1.4, 4, -6], [2.6, 7, 3], 'stone', 'steel', tag='paw'); b.cube([-4.6, 11, -5.6], [9.2, 8.4, 8.4], 'stone', 'steel', over={'north': lambda F: (F.rect(3, 5, 6, 8, 'gold', 4), F.rect(F.W - 6, 5, F.W - 3, 8, 'gold', 4), F.rect(4, 12, F.W - 4, 14, 'ink', 0)) and None}); b.cube([-2.6, 11.4, -7.6], [5.2, 3.6, 2.4], 'stone', 'steel'); [b.cube([px - 1.2, py, -3 + (px + py) % 2], [2.4, 2.4, 2.4], 'stone', 'ink', tag='curl') for px, py in ((-4.6, 16), (4.6, 16), (-3, 19), (0, 19.6), (3, 19), (-5, 12.6), (5, 12.6))]; b.cube([-1.4, 8, 5.6], [2.8, 8, 2.8], 'stone', 'ink'); return m
def burner(): m, b = bm('incense_burner'); b.cube([-5, 3, -5], [10, 6, 10], 'metal', 'gold', over={k: _tao for k in ('north', 'south')}); [b.cube([sx * 4 - .8, 0, sz * 4 - .8], [1.6, 4, 1.6], 'metal', 'amber', tag='l') for sx in (-1, 1) for sz in (-1, 1)]; b.cube([-5.6, 9, -5.6], [11.2, 1.4, 11.2], 'metal', 'amber'); [b.cube([px - .3, 10, pz - .3], [.6, h, .6], 'wood', 'red') for px, pz, h in ((-2, 0, 5), (0, 1, 6), (2, -1, 5))]; [b.cube([px - .3, 10 + h, pz - .3], [.6, .8, .6], 'glow', 'ember', glow=True) for px, pz, h in ((-2, 0, 5), (0, 1, 6), (2, -1, 5))]; return m
def altar(): m, b = bm('inheritance_altar'); b.cube([-7.8, 0, -7.8], [15.6, 3, 15.6], 'stone', 'steel'); b.cube([-5, 3, -5], [10, 8, 10], 'stone', 'steel', over={k: _altar for k in ('north', 'south', 'east', 'west')}); b.cube([-7, 11, -7], [14, 2.6, 14], 'stone', 'jade', trim='gold', over={'up': _array}); b.cube([-2.4, 15.4, -2.4], [4.8, 4.8, 4.8], 'crystal', 'jade', rot=[45, 0, 45], pivot=[0, 17.8, 0]); return m
def _altar(F): F.rows(['gggggggg', 'g......g', 'g.gggg.g', 'g.g..g.g', 'g.gg.g.g', 'g....g.g', 'gggggg.g'], int(F.W / 2) - 4, 4, {'g': ('gold', 4)})
def gong(): m, b = bm('challenge_gong'); [b.cube([sx * 7 - 1, 0, -1], [2, 22, 2], 'wood', 'red', tag='post') for sx in (-1, 1)]; b.cube([-9, 22, -1.4], [18, 2.4, 2.8], 'wood', 'red', trim='gold'); b.cube([-5, 6, -.8], [10, 14, 1.6], 'metal', 'gold', over={'north': _gong, 'south': _gong}); b.cube([-6.6, 8, -.8], [13.2, 10, 1.6], 'metal', 'gold', over={'north': _gong2, 'south': _gong2}); [b.cube([sx * 7 - 2.4, 0, -3], [4.8, 2, 6], 'stone', 'steel', tag='base') for sx in (-1, 1)]; return m
def _gong(F): yy, xx = F.grid(); d = np.hypot(xx - F.W / 2 + .5, yy - F.H / 2 + .5); F.col[np.abs(d - 8.5) < .9] = F.ramp('amber')[1]; F.col[d < 4] = F.ramp('gold')[5]; F.col[np.abs(d - 4) < .7] = F.ramp('amber')[2]
def _gong2(F): yy, xx = F.grid(); d = np.hypot(xx - F.W / 2 + .5, yy - F.H / 2 + .5); F.col[np.abs(d - 8.5) < .9] = F.ramp('amber')[1]; F.col[d < 4] = F.ramp('gold')[5]; F.col[np.abs(d - 4) < .7] = F.ramp('amber')[2]
def gate(): m, b = bm('realm_gate'); b.cube([-8, 0, -.5], [16, 16, 1], 'void', 'violet', over={k: _swirl for k in ('north', 'south')}); return m
def _swirl(F): yy, xx = F.grid(); X, Y = xx - F.W / 2 + .5, yy - F.H / 2 + .5; d, a = np.hypot(X, Y), np.arctan2(Y, X); s = np.sin(a * 3 + d * .45); F.col[:] = np.array(F.ramp('violet'))[np.clip((s * 1.6 + 2.6).astype(int), 0, 5)]
def coffer(): m, b = bm('jade_coffer'); b.cube([-7, 0, -5], [14, 7, 10], 'wood', 'red', trim='gold'); b.cube([-7.4, 7, -5.4], [14.8, 4, 10.8], 'metal', 'jade', trim='gold'); b.cube([-1.4, 5, -6], [2.8, 4, 1], 'metal', 'gold'); [b.cube([sx * 7 - .9, 0, -5.6], [1.8, 11, 11.2], 'metal', 'gold', tag='band') for sx in (-1, 1)]; return m
def banner(): m, b = bm('sect_banner'); b.cube([-3, 0, -3], [6, 2, 6], 'stone', 'steel'); b.cube([-.7, 2, -.7], [1.4, 28, 1.4], 'wood', 'red'); b.cube([-7, 27, -1.6], [14, 1.2, 1], 'metal', 'gold'); b.cube([-6, 6, -1.4], [12, 21, .5], 'cloth', 'azure', trim='gold', over={'north': _banner, 'south': _banner}); return m
def _banner(F): yy, xx = F.grid(); d = np.hypot(xx - F.W / 2 + .5, yy - F.H * .42); F.col[np.abs(d - 8) < 1] = F.ramp('gold')[4]; F.rows(['...ss...', '...ss...', 'ssssssss', '...ss...', '..s..s..', '.s....s.', 's......s'], int(F.W / 2) - 4, int(F.H * .42) - 3, {'s': ('snow', 5)})
def scroll(): m, b = bm('scroll_shelf'); b.cube([-8, 0, -2], [16, 16, 10], 'wood', 'wood', over={'north': _shelf}); return m
def _shelf(F):
    r = rng_of('shelf')
    for j in range(3):
        y0 = 2 + j * 10; F.rect(1, y0, F.W - 1, y0 + 8, 'ink', 0)
        for i in range(9): c = ['jade', 'paper', 'crimson', 'azure', 'gold'][r.integers(5)]; X = 2 + i * 3; h = r.integers(4, 8); F.rect(X, y0 + 8 - h, X + 2, y0 + 8, c, 3); F.rect(X, y0 + 8 - h, X + 2, y0 + 9 - h, 'gold', 4)
MODELS = dict(alchemy_furnace=furnace, refining_anvil=anvil, root_monolith=stele, meditation_cushion=cushion, formation_core=fcore, formation_flag=fflag, paper_lantern=lantern, stone_lion=lion, incense_burner=burner, inheritance_altar=altar, challenge_gong=gong, realm_gate=gate, jade_coffer=coffer, sect_banner=banner, scroll_shelf=scroll)
