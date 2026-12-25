"""Bedrock geometry builder: bones + box cubes, auto UV packing, procedural painting and a small software renderer."""
import json, zlib, numpy as np
from PIL import Image
from pix import RAMPS
D = 2  # texture pixels per model unit

def rng_of(s): return np.random.default_rng(zlib.crc32(s.encode()))
def vnoise(r, H, W, cell):
    gh, gw = max(2, int(np.ceil(H / cell)) + 2), max(2, int(np.ceil(W / cell)) + 2); g = r.random((gh, gw))
    y = np.arange(H) / cell; x = np.arange(W) / cell; yi, xi = y.astype(int), x.astype(int); fy, fx = (y - yi)[:, None], (x - xi)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx); a = g[yi][:, xi]; b = g[yi][:, xi + 1]; c = g[yi + 1][:, xi]; d = g[yi + 1][:, xi + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

# --- materials return a shade field in 0..1 -------------------------------------------------
def m_fur(f, W, H, r, y, x):   n = vnoise(r, H, W, 2.2); s = r.random(W)[None, :] * .22; return .42 + .34 * n + s - .11 + .06 * np.sin(y * .9 + r.random(W)[None, :] * 9)
def m_smooth(f, W, H, r, y, x): return .55 + .14 * (vnoise(r, H, W, 4) - .5)
def m_scales(f, W, H, r, y, x): o = (y // 3) % 2 * 2; return .42 + .34 * (1 - np.abs(((x + o) % 4) - 1.5) / 2) - .24 * (y % 3 == 2) + .16 * vnoise(r, H, W, 5)
def m_feather(f, W, H, r, y, x): o = (y // 4) % 2 * 2; a = np.abs(((x + o) % 5) - 2); return .66 - .34 * ((y % 4) + a * .55 > 3) - .10 * (a > 1.7) + .16 * vnoise(r, H, W, 4)
def m_stone(f, W, H, r, y, x): n = vnoise(r, H, W, 3.4); c = np.abs(vnoise(r, H, W, 5) - .5) < .035; return .36 + .42 * n + .12 * vnoise(r, H, W, 1.4) - .32 * c
def m_cloth(f, W, H, r, y, x): return .52 + .16 * np.sin(x * .85 + r.random() * 6 + y * .05) + .08 * vnoise(r, H, W, 3) - .08 * (y / max(1, H))
def m_metal(f, W, H, r, y, x): return .50 + .28 * np.cos((x / max(1, W) - .3) * 4.2) + .10 * (vnoise(r, H, W, 2) - .5) - .24 * ((y % 6) == 5)
def m_hair(f, W, H, r, y, x): s = r.random(W)[None, :]; return .34 + .42 * s + .14 * np.exp(-((y - H * .28) / 2.2) ** 2)
def m_chitin(f, W, H, r, y, x): return .40 + .42 * np.exp(-((x - W * .32) / max(1.5, W * .16)) ** 2) + .12 * vnoise(r, H, W, 3) - .30 * ((y % 7) == 6)
def m_bone(f, W, H, r, y, x): return .62 + .14 * vnoise(r, H, W, 2.6) - .18 * (vnoise(r, H, W, 1.8) > .82)
def m_crystal(f, W, H, r, y, x): return .35 + .55 * (((x * .8 + y * .5 + r.random() * 6) // 3) % 3) / 2
def m_void(f, W, H, r, y, x): return .12 + .30 * vnoise(r, H, W, 3) + .85 * (r.random((H, W)) > .965)
def m_wood(f, W, H, r, y, x): return .46 + .22 * np.sin(x * 1.5 + 2.4 * vnoise(r, H, W, 5)) + .10 * r.random((H, W))
def m_glow(f, W, H, r, y, x): return .68 + .30 * vnoise(r, H, W, 2.5)
MATS = {k[2:]: v for k, v in globals().items() if k.startswith('m_')}
FACE_LIGHT = dict(up=.12, down=-.22, north=.02, south=-.05, west=-.04, east=-.04)

class Cube:
    def __init__(s, bone, o, sz, mat, ramp, inflate=0, rot=None, pivot=None, glow=False, over=None, trim=None, flat=False, tag=''):
        s.bone, s.o, s.sz, s.mat, s.ramp, s.inflate, s.rot, s.pivot, s.glow, s.over, s.trim, s.flat, s.tag = bone, o, sz, mat, ramp, inflate, rot, pivot, glow, over or {}, trim, flat, tag

class Bone:
    def __init__(s, m, name, pivot, parent=None, rot=None): s.m, s.name, s.pivot, s.parent, s.rot, s.cubes = m, name, list(pivot), parent, rot, []
    def cube(s, o, sz, mat='smooth', ramp='steel', **k): c = Cube(s, list(o), list(sz), mat, ramp, **k); s.cubes.append(c); s.m.cubes.append(c); return s
    def mcube(s, o, sz, *a, **k):  # mirrored pair across x=0
        s.cube(o, sz, *a, **k); k2 = dict(k)
        if k.get('rot'): k2['rot'] = [k['rot'][0], -k['rot'][1], -k['rot'][2]]; k2['pivot'] = [-k['pivot'][0], *k['pivot'][1:]]
        return s.cube([-o[0] - sz[0], o[1], o[2]], sz, *a, **k2)

class Model:
    def __init__(s, name, bounds=(3, 3, 1), square=False): s.square = square; s.name, s.bones, s.cubes, s.bounds, s.img, s.glowimg, s.locators = name, {}, [], bounds, None, None, {}
    def bone(s, name, pivot, parent=None, rot=None): b = Bone(s, name, pivot, parent, rot); s.bones[name] = b; return b
    # ---- UV packing (shelf)
    def _faces(s, c):
        w, h, d = c.sz; return dict(up=(w, d), down=(w, d), north=(w, h), south=(w, h), east=(d, h), west=(d, h))
    def pack(s):
        seen, order = {}, []
        for c in s.cubes:
            for f, (a, b) in s._faces(c).items():
                pw, ph = max(1, int(round(a * D))), max(1, int(round(b * D)))
                if a < .02 or b < .02: continue
                key = (c.mat, str(c.ramp), pw, ph, f, c.glow, c.tag, repr(sorted((k, id(v)) for k, v in c.over.items() if k in (f, 'all'))), str(c.trim), c.bone.name.replace('left', '').replace('right', '') if c.tag else '')
                if key not in seen: seen[key] = [pw, ph, None]; order.append(key)
                c.__dict__.setdefault('fk', {})[f] = key
        order.sort(key=lambda k: (-seen[k][1], -seen[k][0]))
        for size in ((64, 64), (128, 64), (128, 128), (256, 128), (256, 256), (512, 256), (512, 512)):
            if s.square and size[0] != size[1]: continue
            x = y = sh = 0; ok = True
            for k in order:
                pw, ph, _ = seen[k]
                if x + pw > size[0]: x, y, sh = 0, y + sh, 0
                if pw > size[0] or y + ph > size[1]: ok = False; break
                seen[k][2] = (x, y); x += pw; sh = max(sh, ph)
            if ok: break
        assert ok, f'{s.name}: texture overflow'
        s.size, s.rects = size, seen
    def paint(s, variant=None, seed=''):
        """variant maps ramp name -> replacement ramp name (used for colour variants)."""
        variant = variant or {}; W, H = s.size; px = np.zeros((H, W, 4), np.uint8); gl = np.zeros((H, W, 4), np.uint8); done = set()
        for c in s.cubes:
            for f, key in getattr(c, 'fk', {}).items():
                if key in done: continue
                done.add(key); pw, ph, (u, v) = s.rects[key]; r = rng_of(s.name + repr(key[:7]) + seed); y, x = np.mgrid[0:ph, 0:pw]
                ramp = RAMPS[variant.get(c.ramp, c.ramp)]; sh = MATS[c.mat](f, pw, ph, r, y, x) * np.ones((ph, pw))
                if not c.flat and not c.glow:
                    sh = sh + FACE_LIGHT[f]
                    if f in ('north', 'south', 'east', 'west') and ph > 3: sh = sh + .10 - .22 * y / ph
                    if min(pw, ph) > 4: edge = (x == 0) | (x == pw - 1) | (y == ph - 1); sh = sh - .12 * edge + .10 * ((y == 0) & (f != 'down'))
                q = np.clip(np.floor((sh + ((x + y) % 2) * .05 - .02) * 6), 0, 5).astype(int); col = np.array(ramp)[q]; a = np.full((ph, pw), 255, np.uint8)
                if c.trim and f in ('north', 'south', 'east', 'west'):
                    t = RAMPS[variant.get(c.trim, c.trim)]; n = 2 if ph > 8 else 1; col[ph - n:, :] = t[3]; col[ph - n, :] = t[4]
                g = np.zeros((ph, pw), bool) if not c.glow else np.ones((ph, pw), bool)
                for fn in (c.over.get('all'), c.over.get(f)):
                    if fn: fc = Face(col, a, g, pw, ph, r, variant, q); fc.face = f; fn(fc)
                px[v:v + ph, u:u + pw, :3] = col; px[v:v + ph, u:u + pw, 3] = a
                gl[v:v + ph, u:u + pw, :3] = col; gl[v:v + ph, u:u + pw, 3] = np.where(g & (a > 0), 255, 0)
        return Image.fromarray(px, 'RGBA'), (Image.fromarray(gl, 'RGBA') if gl[..., 3].any() else None)
    def geo(s):
        s.pack(); bones = []; W, H = s.size
        for b in s.bones.values():
            o = {'name': b.name, 'pivot': b.pivot}
            if b.parent: o['parent'] = b.parent
            if b.rot: o['rotation'] = b.rot
            cs = []
            for c in b.cubes:
                cu = {'origin': c.o, 'size': c.sz, 'uv': {}}
                if c.inflate: cu['inflate'] = c.inflate
                if c.rot: cu['rotation'] = c.rot; cu['pivot'] = c.pivot or [c.o[i] + c.sz[i] / 2 for i in range(3)]
                for f, key in c.fk.items():
                    pw, ph, (u, v) = s.rects[key]; cu['uv'][f] = {'uv': [u / D, v / D], 'uv_size': [pw / D, ph / D]}
                cs.append(cu)
            if cs: o['cubes'] = cs
            if b.name in s.locators: o['locators'] = s.locators[b.name]
            bones.append(o)
        return {'description': {'identifier': f'geometry.poti.{s.name}', 'texture_width': W // D, 'texture_height': H // D, 'visible_bounds_width': s.bounds[0], 'visible_bounds_height': s.bounds[1], 'visible_bounds_offset': [0, s.bounds[1] / 2 - .25, 0]}, 'bones': bones}

class Face:
    """Handed to overlay painters: put pixels, rectangles, eyes, patterns."""
    def __init__(s, col, a, g, W, H, r, variant, q=None): s.col, s.a, s.g, s.W, s.H, s.r, s.v, s.q = col, a, g, W, H, r, variant, q
    def ramp(s, n): return RAMPS[s.v.get(n, n)]
    def rect(s, x0, y0, x1, y1, ramp, i=3, glow=False):
        x0, y0, x1, y1 = [int(round(k)) for k in (x0, y0, x1, y1)]; sl = (slice(max(0, y0), y1), slice(max(0, x0), x1)); s.col[sl] = np.array(s.ramp(ramp))[s.q[sl]] if i is None else s.ramp(ramp)[i]
        if glow: s.g[max(0, y0):y1, max(0, x0):x1] = True
        return s
    def rows(s, art, x, y, key):
        """art: list of strings; key: char -> (ramp, index[, glow])"""
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                if ch in key and 0 <= x + i < s.W and 0 <= y + j < s.H:
                    k = key[ch]; s.col[int(y + j), int(x + i)] = s.ramp(k[0])[k[1]] if k[0] else 0
                    if len(k) > 2 and k[2]: s.g[int(y + j), int(x + i)] = True
        return s
    def cut(s, mask): s.a[mask] = 0; return s
    def grid(s): return np.mgrid[0:s.H, 0:s.W]

# ---------------------------------------------------------------- preview renderer
def _R(rx, ry, rz):
    a, b, c = np.radians([-rx, ry, -rz]); cx, sx, cy, sy, cz, sz = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]); return Z @ Y @ X
def render(geo, tex, size=260, yaw=35, pitch=18, scale=None, pose=None, bg=(120, 134, 152), glow=None, tint=None):
    pose = pose or {}; T = np.array(tex.convert('RGBA')).astype(float); gm = np.array(glow)[..., 3] > 0 if glow else None; tw, th = geo['description']['texture_width'], geo['description']['texture_height']; mats = {}
    by = {b['name']: b for b in geo['bones']}
    def mat(n):
        if n in mats: return mats[n]
        b = by[n]; p = np.array(b['pivot'], float); r = np.array(b.get('rotation', [0, 0, 0]), float) + np.array(pose.get(n, {}).get('rot', [0, 0, 0]), float); M = np.eye(4); M[:3, :3] = _R(*r); M[:3, 3] = p - M[:3, :3] @ p + np.array(pose.get(n, {}).get('pos', [0, 0, 0]), float)
        mats[n] = (mat(b['parent']) @ M) if b.get('parent') else M; return mats[n]
    quads = []
    for b in geo['bones']:
        M = mat(b['name'])
        for c in b.get('cubes', []):
            i = c.get('inflate', 0); o = np.array(c['origin'], float) - i; s = np.array(c['size'], float) + 2 * i; x0, y0, z0 = o; x1, y1, z1 = o + s; m = M
            if 'rotation' in c: p = np.array(c['pivot'], float); m2 = np.eye(4); m2[:3, :3] = _R(*c['rotation']); m2[:3, 3] = p - m2[:3, :3] @ p; m = M @ m2
            F = dict(north=((x0, y1, z0), (x1, y1, z0), (x0, y0, z0)), south=((x1, y1, z1), (x0, y1, z1), (x1, y0, z1)), east=((x0, y1, z1), (x0, y1, z0), (x0, y0, z1)), west=((x1, y1, z0), (x1, y1, z1), (x1, y0, z0)), up=((x0, y1, z1), (x1, y1, z1), (x0, y1, z0)), down=((x0, y0, z0), (x1, y0, z0), (x0, y0, z1)))
            for f, uv in c['uv'].items():
                P = np.array([m @ np.array([*p, 1]) for p in F[f]])[:, :3]; P[:, 0] *= -1; quads.append((P, uv))
    ya, pa = np.radians(yaw), np.radians(-pitch); V = np.array([[1, 0, 0], [0, np.cos(pa), -np.sin(pa)], [0, np.sin(pa), np.cos(pa)]]) @ np.array([[np.cos(ya), 0, np.sin(ya)], [0, 1, 0], [-np.sin(ya), 0, np.cos(ya)]])
    allp = np.concatenate([q[0] for q in quads] + [np.stack([q[0][1] + q[0][2] - q[0][0]]) for q in quads]) @ V.T; lo, hi = allp.min(0), allp.max(0); sc = scale or (size - 16) / max(hi[0] - lo[0], hi[1] - lo[1]); ctr = (lo + hi) / 2
    img = np.zeros((size, size, 3)); img[:] = bg; img *= np.linspace(1.12, .78, size)[:, None, None]; zb = np.full((size, size), 1e9)
    for P, uv in quads:
        Q = P @ V.T; sx = size / 2 - (Q[:, 0] - ctr[0]) * sc; sy = size / 2 - (Q[:, 1] - ctr[1]) * sc; A = np.array([[sx[1] - sx[0], sx[2] - sx[0]], [sy[1] - sy[0], sy[2] - sy[0]]]); det = np.linalg.det(A)
        if abs(det) < 1e-3: continue
        n = np.cross(P[1] - P[0], P[2] - P[0]); n = n / (np.linalg.norm(n) + 1e-9); L = .74 + .26 * abs(n[1]) + (.10 if abs(n[2]) > .7 else -.02)
        xs = [sx[0], sx[1], sx[2], sx[1] + sx[2] - sx[0]]; ys = [sy[0], sy[1], sy[2], sy[1] + sy[2] - sy[0]]; xa, xb, ya_, yb = int(max(0, min(xs))), int(min(size, max(xs) + 1)), int(max(0, min(ys))), int(min(size, max(ys) + 1))
        if xa >= xb or ya_ >= yb: continue
        gy, gx = np.mgrid[ya_:yb, xa:xb]; I = np.linalg.inv(A); dx, dy = gx + .5 - sx[0], gy + .5 - sy[0]; a = I[0, 0] * dx + I[0, 1] * dy; b = I[1, 0] * dx + I[1, 1] * dy; ok = (a >= 0) & (a < 1) & (b >= 0) & (b < 1)
        z = Q[0, 2] + a * (Q[1, 2] - Q[0, 2]) + b * (Q[2, 2] - Q[0, 2]); k = T.shape[1] / tw; tx = np.clip(((uv['uv'][0] + a * uv['uv_size'][0]) * k).astype(int), 0, T.shape[1] - 1); ty = np.clip(((uv['uv'][1] + b * uv['uv_size'][1]) * k).astype(int), 0, T.shape[0] - 1)
        smp = T[ty, tx]; ok &= (smp[..., 3] > (3 if tint else 20)) & (z < zb[ya_:yb, xa:xb]); sub = img[ya_:yb, xa:xb]; lit = smp[..., :3] * L
        if gm is not None: lit = np.where(gm[ty, tx][..., None], np.clip(smp[..., :3] * 1.12, 0, 255), lit)
        if tint: al = smp[..., 3:4] / 255.; lit = smp[..., :3] * np.array(tint); lit = sub * (1 - al) + lit * al; ok2 = ok & (smp[..., 3] > 250)
        else: ok2 = ok
        sub[ok] = lit[ok]; zb[ya_:yb, xa:xb][ok2] = z[ok2]
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
