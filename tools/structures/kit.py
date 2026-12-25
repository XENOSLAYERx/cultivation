"""Architecture kit: a voxel canvas with the vocabulary of a xianxia world (halls, pagodas, gates, terraces, trees, rock)."""
import math, random, re
import numpy as np
P = 'poti:'
VOID = -1
F = {'n': 'north', 's': 'south', 'e': 'east', 'w': 'west'}
OUT = {'n': (0, -1), 's': (0, 1), 'e': (1, 0), 'w': (-1, 0)}
WD = {'w': 0, 'e': 1, 'n': 2, 's': 3}  # vanilla stairs: side the LOW edge faces -> weirdo_direction
def stair(b, side, upside=False):
    if b.startswith(P): return f'{b}[minecraft:cardinal_direction={F[side]}]'
    return f'{b}[weirdo_direction={WD[side]},upside_down_bit={"true" if upside else "false"}]'
def face(b, side): return f'{b}[minecraft:cardinal_direction={F[side]}]'
def slab(b, top=False): return f'{b}[minecraft:vertical_half={"top" if top else "bottom"}]'
def log(b, axis='y'): return f'{b}[pillar_axis={axis}]'
def herb(h, g=2): return f'{P}herb_{h}[poti:growth={g}]'
def noise(seed):
    r = np.random.RandomState(seed); g = r.rand(16, 16)
    def f(x, y, s=8.0):
        x, y = x / s, y / s; xi, yi = math.floor(x), math.floor(y); fx, fy = x - xi, y - yi; fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy); v = lambda a, b: g[(xi + a) % 16, (yi + b) % 16]
        return (v(0, 0) * (1 - fx) + v(1, 0) * fx) * (1 - fy) + (v(0, 1) * (1 - fx) + v(1, 1) * fx) * fy
    return f
class Roof:
    def __init__(s, c): s.full, s.st, s.sl = P + f'roof_{c}', P + f'roof_{c}_stairs', P + f'roof_{c}_slab'
AZ, DK, GD = Roof('azure'), Roof('dark'), Roof('gold')

class B:
    """w (x) by h (y) by d (z). g = index of the walking surface's floor block; everything below is foundation."""
    def __init__(s, name, w, h, d, g=5, seed=None):
        s.name, s.w, s.h, s.d, s.g = name, w, h, d, g; s.a = np.full((w, h, d), VOID, np.int32); s.pal, s.ix = [], {}; s.marks = []; s.r = random.Random(seed if seed is not None else name); s.n = noise(sum(map(ord, name)))
    def id(s, b):
        if b is None: return VOID
        if b not in s.ix: s.ix[b] = len(s.pal); s.pal.append(b)
        return s.ix[b]
    def inside(s, x, y, z): return 0 <= x < s.w and 0 <= y < s.h and 0 <= z < s.d
    def set(s, x, y, z, b):
        x, y, z = int(x), int(y) + s.g, int(z)
        if callable(b): b = b(x, y - s.g, z)
        if s.inside(x, y, z): s.a[x, y, z] = s.id(b)
    def get(s, x, y, z):
        y += s.g; v = s.a[x, y, z] if s.inside(x, y, z) else VOID; return None if v == VOID else s.pal[v]
    def box(s, x0, y0, z0, x1, y1, z1, b):
        x0, x1 = sorted((int(x0), int(x1))); y0, y1 = sorted((int(y0), int(y1))); z0, z1 = sorted((int(z0), int(z1)))
        if callable(b): return s.paint(x0, y0, z0, x1, y1, z1, b)
        y0 += s.g; y1 += s.g
        s.a[max(0, x0):x1 + 1, max(0, y0):y1 + 1, max(0, z0):z1 + 1] = s.id(b)
    def frame(s, x0, y0, z0, x1, y1, z1, b):
        s.box(x0, y0, z0, x1, y1, z0, b); s.box(x0, y0, z1, x1, y1, z1, b); s.box(x0, y0, z0, x0, y1, z1, b); s.box(x1, y0, z0, x1, y1, z1, b)
    def disc(s, cx, cz, r, y, b, y1=None, test=None):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            for z in range(int(cz - r) - 1, int(cz + r) + 2):
                if (x - cx) ** 2 + (z - cz) ** 2 <= (r + 0.3) ** 2 and (test is None or test(x, z)):
                    for k in range(y, (y1 if y1 is not None else y) + 1): s.set(x, k, z, b(x, k, z) if callable(b) else b)
    def ringd(s, cx, cz, r, y, b, y1=None, t=1.0): s.disc(cx, cz, r, y, b, y1, lambda x, z: (x - cx) ** 2 + (z - cz) ** 2 > (r - t + 0.3) ** 2)
    def mix(s, *bs):
        """Weighted random material: mix(('stone',3),('cobble',1))"""
        tot = sum(w for _, w in bs)
        def f(*_):
            r = s.r.random() * tot
            for b, w in bs:
                r -= w
                if r <= 0: return b
            return bs[-1][0]
        return f
    def paint(s, x0, y0, z0, x1, y1, z1, fn):
        for x in range(int(x0), int(x1) + 1):
            for y in range(int(y0), int(y1) + 1):
                for z in range(int(z0), int(z1) + 1): s.set(x, y, z, fn(x, y, z))
    def mark(s, kind, id, x, y, z, yaw=0): s.marks.append([kind, id, round(x, 2), y, round(z, 2), yaw])
    # ---- ground
    def ground(s, top, sub, mask=None, clear=14, deep=None):
        """Solid ground with foundation below and cleared air above; mask(x,z)->bool gives the outline (default rounded rectangle)."""
        m = mask or s.rounded(6); deep = deep or sub
        for x in range(s.w):
            for z in range(s.d):
                if not m(x, z): continue
                s.set(x, 0, z, top(x, 0, z) if callable(top) else top); edge = min(x, z, s.w - 1 - x, s.d - 1 - z)
                for k in range(1, s.g + 1): s.set(x, -k, z, (sub(x, -k, z) if callable(sub) else sub) if k < 3 else (deep(x, -k, z) if callable(deep) else deep))
                for k in range(1, clear + 1): s.set(x, k, z, 'minecraft:air')
        s.mask = m; return m
    def rounded(s, r):
        s.rr = r
        def m(x, z):
            dx = max(r - x, 0, x - (s.w - 1 - r)); dz = max(r - z, 0, z - (s.d - 1 - r)); return dx * dx + dz * dz <= (r + 0.4) ** 2
        return m
    def path(s, pts, b, width=3, y=0):
        for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(z1 - z0), 1)
            for i in range(n + 1):
                cx, cz = round(x0 + (x1 - x0) * i / n), round(z0 + (z1 - z0) * i / n)
                for a in range(-(width // 2), (width - 1) // 2 + 1):
                    for c in range(-(width // 2), (width - 1) // 2 + 1): s.set(cx + a, y, cz + c, b(cx + a, y, cz + c) if callable(b) else b)
    # ---- buildings
    def roof(s, x0, z0, x1, z1, y, R, over=1, ridge=True, max_h=99, lip=True):
        """Hipped roof with upturned corners over the rectangle, first course at height y."""
        a0, b0, a1, b1 = x0 - over, z0 - over, x1 + over, z1 + over; k = 0
        while a0 <= a1 and b0 <= b1 and k < max_h:
            s.box(a0, y + k, b0, a1, y + k, b1, R.full)
            if a1 - a0 < 1 or b1 - b0 < 1: s.box(a0, y + k, b0, a1, y + k, b1, R.sl if k else R.full); break
            for x in range(a0, a1 + 1): s.set(x, y + k, b0, stair(R.st, 'n')); s.set(x, y + k, b1, stair(R.st, 's'))
            for z in range(b0, b1 + 1): s.set(a0, y + k, z, stair(R.st, 'w')); s.set(a1, y + k, z, stair(R.st, 'e'))
            for x, z in ((a0, b0), (a1, b0), (a0, b1), (a1, b1)): s.set(x, y + k, z, R.full if k == 0 else R.sl if k % 2 else R.full)
            if k == 0 and lip:
                for x, z in ((a0, b0), (a1, b0), (a0, b1), (a1, b1)): s.set(x, y + 1, z, R.sl)
            a0 += 1; b0 += 1; a1 -= 1; b1 -= 1; k += 1
        if ridge and k:
            a0 -= 1; b0 -= 1; a1 += 1; b1 += 1
            if a1 - a0 > b1 - b0 + 1: s.set(a0, y + k, (b0 + b1) // 2, R.sl); s.set(a1, y + k, (b0 + b1) // 2, R.sl)
            elif b1 - b0 > a1 - a0 + 1: s.set((a0 + a1) // 2, y + k, b0, R.sl); s.set((a0 + a1) // 2, y + k, b1, R.sl)
        return k
    def hall(s, x0, z0, x1, z1, y=1, h=4, wall=P + 'azure_bricks', pillar=P + 'vermilion_pillar', floor=P + 'vermilion_planks', R=AZ, base='minecraft:smooth_stone', door='s', win=P + 'lattice', over=2, lift=1, open_sides='', lantern=P + 'paper_lantern', tiers=1):
        """A walled hall on a raised base. door: sides with an opening. Returns the inner floor height."""
        for i in range(lift): s.box(x0 - 1 + i * 0, y + i, z0 - 1, x1 + 1, y + i, z1 + 1, base)
        fy = y + lift - 1; s.box(x0, fy, z0, x1, fy, z1, floor); s.box(x0, fy + 1, z0, x1, fy + h + 1, z1, 'minecraft:air')
        cx, cz = (x0 + x1) // 2, (z0 + z1) // 2; step = 4
        for side, rng, at in (('n', range(x0, x1 + 1), z0), ('s', range(x0, x1 + 1), z1), ('w', range(z0, z1 + 1), x0), ('e', range(z0, z1 + 1), x1)):
            horizontal = side in 'ns'; mid = cx if horizontal else cz; lo, hi = rng[0], rng[-1]
            for i in rng:
                x, z = (i, at) if horizontal else (at, i); col = i in (lo, hi) or ((i - mid) % step == 2 and hi - lo > 6); dooring = side in door and abs(i - mid) <= 1
                for k in range(1, h + 1):
                    if col: b = pillar
                    elif side in open_sides: b = 'minecraft:air' if k < h else None
                    elif dooring and k <= 3: b = 'minecraft:air'
                    elif k in (2, 3) and k < h: b = face(win, side) if abs(i - mid) > 1 else wall
                    else: b = wall
                    if b: s.set(x, fy + k, z, b)
                if side in open_sides and not col: s.set(x, fy + h, z, wall)
            if side in door:
                ox, oz = OUT[side]
                for t in (-1, 0, 1):
                    x, z = (mid + t, at + oz * 1) if horizontal else (at + ox * 1, mid + t)
                    for q in range(lift): 
                        px, pz = x + ox * (lift - q), z + oz * (lift - q); 
                        for u in range(0, 1): s.set(px, y + q, pz, stair('minecraft:stone_brick_stairs', side)); s.set(px, y + q + 1, pz, 'minecraft:air'); s.set(px, y + q + 2, pz, 'minecraft:air')
                if lantern:
                    for t in (-2, 2):
                        x, z = (mid + t, at + oz) if horizontal else (at + ox, mid + t); s.set(x, fy + h, z, lantern)
        top = fy + h + 1; s.box(x0, top, z0, x1, top, z1, floor); n = s.roof(x0, z0, x1, z1, top, R, over, max_h=99 if tiers == 1 else 2)
        if tiers > 1:
            q = 3; ax0, az0, ax1, az1 = x0 + q, z0 + q, x1 - q, z1 - q; yy = top + 2
            for t in range(tiers - 1):
                if ax1 - ax0 < 2 or az1 - az0 < 2: break
                s.box(ax0, yy, az0, ax1, yy + 1, az1, wall); s.frame(ax0, yy, az0, ax1, yy + 1, az1, wall)
                for x in range(ax0 + 1, ax1): s.set(x, yy + 1, az0, face(win, 'n')); s.set(x, yy + 1, az1, face(win, 's'))
                for z in range(az0 + 1, az1): s.set(ax0, yy + 1, z, face(win, 'w')); s.set(ax1, yy + 1, z, face(win, 'e'))
                for x, z in ((ax0, az0), (ax1, az0), (ax0, az1), (ax1, az1)): s.box(x, yy, z, x, yy + 1, z, pillar)
                last = t == tiers - 2; k = s.roof(ax0, az0, ax1, az1, yy + 2, R, 1, max_h=99 if last else 2); yy += 4; ax0 += 2; az0 += 2; ax1 -= 2; az1 -= 2
        return fy
    def pagoda(s, cx, cz, tiers, r, y=1, h=4, wall=P + 'azure_bricks', pillar=P + 'vermilion_pillar', R=AZ, base='minecraft:smooth_stone', floor=P + 'vermilion_planks', door='s', spire='minecraft:gold_block', hollow=False, shrink=1):
        s.box(cx - r - 1, y, cz - r - 1, cx + r + 1, y, cz + r + 1, base); yy = y + 1
        for t in range(tiers):
            q = max(2, r - (t * shrink) // 1); s.box(cx - q, yy, cz - q, cx + q, yy + h - 1, cz + q, 'minecraft:air'); s.box(cx - q, yy - 1, cz - q, cx + q, yy - 1, cz + q, floor); s.frame(cx - q, yy, cz - q, cx + q, yy + h - 2, cz + q, wall)
            for x, z in ((cx - q, cz - q), (cx + q, cz - q), (cx - q, cz + q), (cx + q, cz + q)): s.box(x, yy, z, x, yy + h - 2, z, pillar)
            for i in range(-q + 2, q - 1):
                for k in range(1, h - 2):
                    s.set(cx + i, yy + k, cz - q, face(P + 'lattice', 'n')); s.set(cx + i, yy + k, cz + q, face(P + 'lattice', 's')); s.set(cx - q, yy + k, cz + i, face(P + 'lattice', 'w')); s.set(cx + q, yy + k, cz + i, face(P + 'lattice', 'e'))
            if t == 0:
                for sd in door:
                    ox, oz = OUT[sd]
                    for a in (-1, 0, 1) if q > 2 else (0,): s.box(cx + ox * q + (a if oz else 0), yy, cz + oz * q + (a if ox else 0), cx + ox * q + (a if oz else 0), yy + 2, cz + oz * q + (a if ox else 0), 'minecraft:air')
            s.set(cx, yy + h - 2, cz, P + 'paper_lantern'); last = t == tiers - 1; s.roof(cx - q, cz - q, cx + q, cz + q, yy + h - 1, R, 1 if q < 4 else 2, ridge=False, max_h=99 if last else 1 if q < 4 else 2)
            yy += h + (0 if q < 4 else 1) if not last else h - 1 + q + 2
        for k in range(3): s.set(cx, yy - 1 + k, cz, spire)
        return yy
    def pavilion(s, cx, cz, r, y=1, h=4, R=AZ, pillar=P + 'vermilion_pillar', base='minecraft:smooth_stone', floor=P + 'vermilion_planks', over=1, rail=None):
        s.box(cx - r - 1, y, cz - r - 1, cx + r + 1, y, cz + r + 1, base); s.box(cx - r, y, cz - r, cx + r, y, cz + r, floor); s.box(cx - r, y + 1, cz - r, cx + r, y + h, cz + r, 'minecraft:air')
        for x, z in ((cx - r, cz - r), (cx + r, cz - r), (cx - r, cz + r), (cx + r, cz + r)): s.box(x, y + 1, z, x, y + h, z, pillar)
        for sd, (ox, oz) in OUT.items():
            for a in (-1, 0, 1): s.set(cx + ox * (r + 2) + (a if oz else 0), y, cz + oz * (r + 2) + (a if ox else 0), stair('minecraft:stone_brick_stairs', sd))
            if rail:
                for a in range(-r + 1, r):
                    if abs(a) > 1: s.set(cx + ox * r + (a if oz else 0), y + 1, cz + oz * r + (a if ox else 0), rail)
        s.box(cx - r, y + h + 1, cz - r, cx + r, y + h + 1, cz + r, floor); s.roof(cx - r, cz - r, cx + r, cz + r, y + h + 1, R, over); s.set(cx, y + h, cz, P + 'paper_lantern')
    def gate(s, cx, z, half=4, y=1, h=6, pillar=P + 'vermilion_pillar', beam=P + 'vermilion_planks', R=AZ, base='minecraft:smooth_stone'):
        """Memorial gate (paifang) spanning x, road along z."""
        for x in (cx - half, cx + half): s.box(x - 1, y, z - 1, x + 1, y, z + 1, base); s.box(x, y + 1, z, x, y + h, z, pillar)
        for x in (cx - half - 3, cx + half + 3): s.set(x, y, z, base); s.box(x, y + 1, z, x, y + h - 2, z, pillar)
        s.box(cx - half - 3, y + h - 1, z, cx + half + 3, y + h - 1, z, beam); s.box(cx - half, y + h + 1, z, cx + half, y + h + 1, z, beam); s.box(cx - 2, y + h, z, cx + 2, y + h, z, P + 'azure_bricks')
        for x in range(cx - half - 1, cx + half + 2): s.set(x, y + h + 2, z - 1, stair(R.st, 'n')); s.set(x, y + h + 2, z, R.full); s.set(x, y + h + 2, z + 1, stair(R.st, 's')); s.set(x, y + h + 3, z, R.sl)
        for sd in (-1, 1):
            for x in range(half + 1, half + 5): X = cx + sd * x; s.set(X, y + h, z - 1, stair(R.st, 'n')); s.set(X, y + h, z, R.full); s.set(X, y + h, z + 1, stair(R.st, 's')); s.set(X, y + h + 1, z, R.sl)
            s.set(cx + sd * (half - 1), y + h - 2, z, P + 'paper_lantern'); s.set(cx + sd * (half + 2), y + h - 3, z, None if False else P + 'paper_lantern')
    def wall(s, x0, z0, x1, z1, y=1, h=3, b=P + 'azure_bricks', cap=AZ, gaps=()):
        """Perimeter wall with a tiled cap. gaps: (side, from, to) openings."""
        for side in 'nsew':
            rng = range(x0, x1 + 1) if side in 'ns' else range(z0, z1 + 1)
            for i in rng:
                if any(g[0] == side and g[1] <= i <= g[2] for g in gaps): continue
                x, z = (i, z0 if side == 'n' else z1) if side in 'ns' else (x0 if side == 'w' else x1, i); s.box(x, y, z, x, y + h - 1, z, b); s.set(x, y + h, z, cap.sl)
    def tree(s, x, z, y=1, h=5, leaf=P + 'blossom_leaves', trunk=P + 'spirit_log', r=3, lean=0):
        tx, tz = x, z
        for k in range(h): 
            if lean and k > h // 2: tx = x + (1 if lean > 0 else -1)
            s.set(tx, y + k, tz, trunk)
        top = y + h; 
        for dx in range(-r - 1, r + 2):
            for dz in range(-r - 1, r + 2):
                for dy in range(-2, 3):
                    q = (dx * dx + dz * dz) / (r + 0.4) ** 2 + (dy / 2.3) ** 2 + s.r.uniform(-0.14, 0.2)
                    if q <= 1 and s.get(tx + dx, top + dy - 1, tz + dz) in (None, 'minecraft:air'): s.set(tx + dx, top + dy - 1, tz + dz, leaf)
    def pine(s, x, z, y=1, h=8, leaf='minecraft:spruce_leaves', trunk='minecraft:spruce_log'):
        for k in range(h): s.set(x, y + k, z, trunk)
        for k in range(3, h + 1, 2):
            r = max(1, round((h + 1 - k) * 0.42)); s.disc(x, z, r, y + k, leaf, test=lambda a, b: s.get(a, y + k, b) in (None, 'minecraft:air'))
        s.set(x, y + h, z, leaf); s.set(x, y + h + 1, z, leaf)
    def bamboo(s, x, z, y=1, n=5):
        for _ in range(n):
            a, b = x + s.r.randint(-2, 2), z + s.r.randint(-2, 2)
            if s.get(a, y, b) in (None, 'minecraft:air'):
                for k in range(s.r.randint(4, 7)): s.set(a, y + k, b, 'minecraft:bamboo[bamboo_leaf_size=large_leaves,bamboo_stalk_thickness=thick,age_bit=false]' if k > 2 else 'minecraft:bamboo[bamboo_leaf_size=no_leaves,bamboo_stalk_thickness=thick,age_bit=false]')
    def rock(s, x, z, r=2, y=1, b='minecraft:stone', h=None):
        f = b if callable(b) else (lambda *_: b)
        for dx in range(-r, r + 1):
            for dz in range(-r, r + 1):
                k = (1 - (dx * dx + dz * dz) / (r + 0.6) ** 2) * (h or r * 1.3) + s.r.uniform(-0.5, 0.5)
                for q in range(int(round(k))): s.set(x + dx, y + q, z + dz, f())
    def lamp(s, x, z, y=1, post='minecraft:stone_brick_wall', h=2): s.box(x, y, z, x, y + h - 1, z, post); s.set(x, y + h, z, P + 'paper_lantern')
    def pond(s, cx, cz, rx, rz, edge='minecraft:mossy_cobblestone', fluid='minecraft:water', depth=2, bed='minecraft:gravel'):
        for x in range(int(cx - rx) - 2, int(cx + rx) + 3):
            for z in range(int(cz - rz) - 2, int(cz + rz) + 3):
                q = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 + (s.n(x, z, 4) - 0.5) * 0.25
                if q <= 1:
                    s.box(x, -depth, z, x, -1, z, fluid); s.set(x, -depth - 1, z, bed); s.set(x, 0, z, 'minecraft:air' if fluid.endswith('air') else fluid)
                elif q <= 1.35 and s.get(x, 0, z): s.set(x, 0, z, edge)
    def scatter(s, x0, z0, x1, z1, n, b, y=1, on=None):
        for _ in range(n):
            x, z = s.r.randint(x0, x1), s.r.randint(z0, z1); u = s.get(x, y - 1, z)
            if s.get(x, y, z) in (None, 'minecraft:air') and u and u != 'minecraft:air' and 'water' not in u and (on is None or any(o in u for o in on)): s.set(x, y, z, b() if callable(b) else b)
    def arena(s, cx, cz, r, floor, edge, y=0, clear=14):
        s.disc(cx, cz, r, y, floor); s.ringd(cx, cz, r, y, edge, t=1.2); s.ringd(cx, cz, r * 0.45, y, edge, t=1); s.disc(cx, cz, r, y + 1, 'minecraft:air', y + clear)
    # ---- export
    def trim(s):
        used = np.where((s.a != VOID).any(axis=(0, 2)))[0]; hi = int(used.max()) + 1; s.a = s.a[:, :hi, :]; s.h = hi; return s
