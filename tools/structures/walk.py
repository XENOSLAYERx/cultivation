"""Checks that every person, gate, altar, gong and coffer can be reached on foot from where visitors arrive."""
import sys, os
from collections import deque
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sites
SOFT = ('short_grass', 'poppy', 'dandelion', 'azure_bluet', 'cornflower', 'fern', 'daisy', 'herb_', 'cluster', 'broken_blade', 'carpet', 'cushion', 'ladder', 'mushroom', 'wheat', 'lantern', 'bamboo', 'waterlily', 'fire', '_banner', 'formation_flag')
def check(fn):
    b = fn(); W, H, D = b.a.shape
    def name(x, y, z):
        v = b.get(x, y, z); return '' if v in (None, 'minecraft:air') else v
    def free(x, y, z): n = name(x, y, z); return (not n or any(s in n for s in SOFT)) and 'campfire' not in n
    def ground(x, y, z): n = name(x, y, z); return n and not any(s in n for s in SOFT) and 'lava' not in n
    def half(x, y, z): n = name(x, y, z); return ('slab' in n and 'top' not in n) or 'stairs' in n
    starts = [m for m in b.marks if m[0] in ('arrive', 'vault')]; bad = []
    if not starts: starts = [['arrive', '', W / 2, 1, D - 1.0, 0]]
    seen = set(); q = deque()
    for m in starts:
        p = (int(m[2]), m[3], int(m[4])); q.append(p); seen.add(p)
        if not (free(*p) and free(p[0], p[1] + 1, p[2])): bad.append(('BLOCKED start', m, name(*p)))
    while q:
        x, y, z = q.popleft()
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, c = x + dx, z + dz
            if not (0 <= a < W and 0 <= c < D): continue
            for dy in (1, 0, -1, -2, -3, -4):
                t = (a, y + dy, c)
                if t in seen or not ground(a, y + dy - 1, c): continue
                if not (free(*t) and free(a, y + dy + 1, c)): continue
                if dy == 1 and not free(x, y + 2, z): continue
                if any(not free(a, y + k, c) for k in range(dy + 1, 2)): continue
                if 'fence' in name(a, y + dy - 1, c) or '_wall' in name(a, y + dy - 1, c): continue
                seen.add(t); q.append(t); break
    for m in b.marks:
        if m[0] in ('stele',): continue
        x, y, z = int(m[2]), m[3], int(m[4]); near = any((x + i, y + k, z + j) in seen for i in range(-2, 3) for j in range(-2, 3) for k in (-1, 0, 1)); inside = m[0] in ('npc', 'boss', 'arrive', 'home') and not (free(x, y, z) and free(x, y + 1, z))
        if not near: bad.append(('unreachable', m))
        if inside: bad.append(('stuck in block', m, name(x, y, z) or name(x, y + 1, z)))
        if m[0] in ('npc', 'boss', 'arrive', 'home') and not ground(x, y - 1, z): bad.append(('no floor', m, name(x, y - 1, z)))
    for x in range(W):
        for z in range(D):
            for y in range(-b.g, H - b.g):
                n = name(x, y, z)
                if ('coffer' in n or 'gong' in n or 'altar' in n or 'realm_gate' in n or 'furnace' in n) and not any((x + i, y + k, z + j) in seen for i in range(-2, 3) for j in range(-2, 3) for k in (-1, 0, 1)): bad.append(('unreachable block', n, x, y, z))
    return bad
if __name__ == '__main__':
    n = 0
    for fn in sites.ALL:
        for e in check(fn): n += 1; print(fn.__name__, e)
    print('problems:', n)
