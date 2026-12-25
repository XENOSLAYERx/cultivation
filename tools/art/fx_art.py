"""Technique effect models (grayscale, tinted at runtime), flying sword, meditation seat and the 3D robe sets."""
import numpy as np, zlib
from model import Model, vnoise
from pix import RAMPS

def paint(fn, glow=True):
    """fn(X, Y, F) -> (alpha 0..1, shade 0..5 float) with X,Y in -1..1"""
    def f(F):
        y, x = F.grid(); X, Y = (x + .5) / F.W * 2 - 1, ((y + .5) / F.H * 2 - 1) * (-1 if F.face == 'down' else 1); al, sh = fn(X, Y, F); F.col[:] = np.array(F.ramp('light'))[np.clip(np.round(sh * np.ones((F.H, F.W))), 0, 5).astype(int)]; F.a[:] = (np.clip(al, 0, 1) * 255).astype(np.uint8); F.g[:] = F.a > 0
    return f
def _ring(X, Y, F):
    r, a = np.hypot(X, Y), np.arctan2(Y, X); al = np.zeros_like(r)
    for c, w in ((.96, .025), (.88, .014), (.62, .016), (.36, .02)): al = np.maximum(al, np.abs(r - c) < w)
    al = np.maximum(al, ((np.abs(r - .75) < .075) & (np.cos(a * 24) > .15) & (np.sin(r * 90 + np.floor(a * 24 / np.pi / 2 + .5) * 2.1) > -.35)) * .95)
    for k in range(2):  # two interlocked triangles/hex star
        for i in range(3):
            t = np.pi * 2 * i / 3 + k * np.pi / 3 + np.pi / 2; d = X * np.cos(t) + Y * np.sin(t); al = np.maximum(al, (np.abs(d - .305) < .014) & (r < .61))
    for i in range(8):
        t = np.pi / 4 * i; cx, cy = .49 * np.cos(t), .49 * np.sin(t); q = np.hypot(X - cx, Y - cy); al = np.maximum(al, (np.abs(q - .075) < .015) | (q < .03))
    yy = (r < .2) * (.55 + .45 * (((X > 0) ^ (np.hypot(X, Y - .1) < .1)) & ~(np.hypot(X, Y + .1) < .1))); al = np.maximum(al, yy); fill = (r < .96) * .10
    return np.maximum(al, fill), np.where(al > .5, 5, 3)
def _crescent(X, Y, F):
    X = X * 1.0; r1 = np.hypot(X, Y * 1.0); r2 = np.hypot(X, Y + .55); m = (r1 < .99) & (r2 > .99); e = np.clip((.99 - r1) / .5, 0, 1); st = .75 + .25 * np.sin(np.arctan2(Y, X) * 40 + r1 * 30); return m * np.clip(1.1 - e * 1.5, .12, 1) * np.where(e > .2, st, 1), np.clip(5.4 - e * 4, 2, 5)
def _beam(X, Y, F): d = np.abs(X); return np.clip(1.1 - d * 1.05, 0, 1) * np.clip((Y + 1) * 3, 0, 1) * (.8 + .2 * np.sin(Y * 30 + X * 5)), np.clip(5.5 - d * 4, 2, 5)
def _petal(X, Y, F): w = np.sqrt(np.clip(1 - np.abs(Y) ** 1.6, 0, 1)) * (1 - .25 * (Y < 0)); d = np.abs(X) / np.maximum(w, .01); return (d < 1) * (.72 + .28 * (d > .72)), np.clip(5 - (Y + 1) * 1.3 - (np.abs(X) < .08) * -1, 1, 5)
def _halo(X, Y, F): r = np.hypot(X, Y); a = np.arctan2(Y, X); return np.clip(1 - np.abs(r - .8) * 9, 0, 1) + (np.cos(a * 12) > .8) * (np.abs(r - .93) < .06) * .9, 5
def _disc(X, Y, F): r = np.hypot(X, Y); return (r < .98) * (.38 + .5 * (r > .9) + .28 * (np.sin(X * 6 + Y * 9) > .8) * (r < .9)), np.where(r > .9, 5, 4 + (np.sin(X * 6 + Y * 9) > .8))
def _paper(X, Y, F):
    al = (np.abs(X) < .92) * 1.0; ink = (np.abs(np.abs(X) - .75) < .07) | (np.abs(np.abs(Y) - .9) < .035); r = np.hypot(X, Y * 1.9 + .8); ink |= np.abs(r - .38) < .1; ink |= (np.abs(X + .28 * np.sin(Y * 11)) < .12) & (Y > -.15) & (Y < .75); return al, np.where(ink, 1, 5)
def _bolt(X, Y, F):
    knots = np.array([0, .5, -.35, .25, -.55, .1, .6, -.2, .35, -.45, .15, -.1, 0]); t = (Y + 1) / 2 * 11.99; i = t.astype(int); c = (knots[i] * (1 - t % 1) + knots[i + 1] * (t % 1)) * .8; d = np.abs(X - c); al = np.clip(1.3 - d * 7, 0, 1); b1 = np.abs(X - c - ((t % 4) - 2) * .22) < .045; al = np.maximum(al, b1 * ((t % 4) > 2) * .8)
    return al, np.clip(5.6 - d * 9, 2, 5)
def _claw(X, Y, F):
    al = np.zeros_like(X)
    for k in (-.55, -.18, .18, .55): c = k + .22 * Y ** 2 - .1 * Y; al = np.maximum(al, np.clip((.10 * (1 - Y ** 2) - np.abs(X - c)) * 40, 0, 1))
    return al, np.clip(3 + al * 2, 0, 5)
SEAL = ["111111111111", "1..........1", "1.1.1111.1.1", "1.1....1.1.1", "1.111111.1.1", "1..1..1..1.1", "1.11..1111.1", "1..1..1....1", "1.111111.1.1", "1....1...1.1", "1..........1", "111111111111"]
def _seal(F):
    k = F.W / 12; y, x = F.grid(); m = np.array([[c == '1' for c in r] for r in SEAL]); q = m[np.clip((y / F.H * 12).astype(int), 0, 11), np.clip((x / k).astype(int), 0, 11)]; F.col[q] = F.ramp('light')[5]; F.g[q] = True

KINDS = ['ring', 'sword', 'palm', 'bell', 'lotus', 'mountain', 'spear', 'crescent', 'pillar', 'star', 'mirror', 'talisman', 'bolt', 'claw', 'bird', 'orb', 'halo', 'tombsword', 'crystal', 'banner', 'seat', 'fist']
def fx(kind):
    m = Model('fx_' + kind, (20, 20)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 0, 0], 'root'); P = lambda o, s, fn, **k: b.cube(o, s, 'glow', 'light', glow=True, over={'all': paint(fn)}, tag=k.pop('tag', 'p'), **k); C = lambda o, s, mat='glow', **k: b.cube(o, s, mat, 'light', glow=True, **k)
    if kind in ('ring', 'seat'): P([-24, .3, -24], [48, 0, 48], _ring)
    if kind == 'sword': C([-1.4, 0, -.3], [2.8, 26, .6]); C([-.7, -5, -.3], [1.4, 5, .6]); C([-.35, -8, -.3], [.7, 3, .6]); C([-4.4, 26, -.9], [8.8, 2, 1.8], 'metal'); C([-.7, 28, -.7], [1.4, 7, 1.4], 'wood'); C([-1.2, 35, -1.2], [2.4, 2, 2.4], 'metal'); P([-4, -8, 0], [8, 36, 0], _beam)
    if kind == 'tombsword': C([-1.4, 2, -.3], [2.8, 24, .6], 'metal', rot=[4, 0, 7], pivot=[0, 0, 0]); C([-4.4, 26, -.9], [8.8, 2, 1.8], 'metal', rot=[4, 0, 7], pivot=[0, 0, 0]); C([-.7, 28, -.7], [1.4, 7, 1.4], 'wood', rot=[4, 0, 7], pivot=[0, 0, 0])
    if kind == 'palm':
        C([-10, 4, -10], [20, 5, 18], 'smooth'); 
        for i, (x, L) in enumerate(((-10, 14), (-4.8, 18), (.4, 19), (5.6, 15))): C([x, 4.4, -10 - L], [4.6, 4.2, L], 'smooth', rot=[3, (6, 2, -2, -7)[i] * -1, 0], pivot=[x + 2.3, 6, -10])
        C([10, 4.2, -6], [12, 4.4, 5], 'smooth', rot=[0, 34, 0], pivot=[10, 6, -3]); C([-8, 4, 8], [16, 4.6, 8], 'cloth'); P([-20, 3.4, -30], [40, 0, 48], lambda X, Y, F: (np.clip(1 - np.hypot(X, Y), 0, 1) * .8, 5))
    if kind == 'fist': C([-7, 0, -7], [14, 12, 12], 'smooth'); [C([-7 + i * 3.5, 1, -9.4], [3.3, 11, 4], 'smooth', tag='kn') for i in range(4)]; C([5.6, 0, -8], [4, 5, 9], 'smooth'); C([-5, 1, 5], [10, 10, 12], 'cloth')
    if kind == 'bell':
        for y, w in ((0, 30), (6, 27), (14, 26), (24, 25), (32, 20)): h = 8 if y else 6; [P(o, s, lambda X, Y, F: (.16 + .5 * ((np.abs(Y) > .82) | ((np.abs(np.sin(X * 9)) < .25) & (np.abs(Y) < .5))), 5)) for o, s in (([-w / 2, y, -w / 2], [w, h, 0]), ([-w / 2, y, w / 2], [w, h, 0]), ([-w / 2, y, -w / 2], [0, h, w]), ([w / 2, y, -w / 2], [0, h, w]))]
        P([-10, 40, -10], [20, 0, 20], _disc); C([-3, 40, -1.5], [6, 5, 3])
    if kind == 'lotus':
        for ring, (n, tilt, L, W) in enumerate(((8, 62, 14, 8), (8, 36, 12, 7), (6, 12, 10, 5.4))):
            for i in range(n): b.cube([-W / 2, 0, 1.4], [W, L, 0], 'glow', 'light', glow=True, over={'all': paint(_petal)}, tag='pt' + str(ring), rot=[tilt, 360 / n * (i + ring * .5), 0], pivot=[0, 0, 0])
        C([-1.6, 1, -1.6], [3.2, 3, 3.2])
    if kind == 'mountain': b.cube([-16, 0, -16], [32, 12, 32], 'stone', 'light', over={'down': _seal}); b.cube([-12, 12, -12], [24, 12, 24], 'stone', 'light', over={k: _seal for k in ('north', 'south', 'east', 'west')}); b.cube([-7, 24, -8], [14, 12, 14], 'stone', 'light'); b.cube([-3, 36, -4], [7, 8, 7], 'stone', 'light'); b.cube([-15, 12, 4], [9, 7, 9], 'stone', 'light')
    if kind == 'spear': C([-.8, 0, -.8], [1.6, 34, 1.6], 'wood'); C([-1.6, -6, -.4], [3.2, 7, .8]); C([-.8, -11, -.4], [1.6, 5, .8]); C([-2, 1, -2], [4, 3, 4], 'hair'); P([-5, -12, 0], [10, 46, 0], _beam)
    if kind == 'crescent': P([-24, 6, -10], [48, 0, 22], _crescent); P([-22, 8, -8], [44, 0, 20], _crescent, tag='p2'); C([-6, 5.6, -10.4], [12, 1, 1.4])
    if kind == 'pillar': [P([-10, 0, 0], [20, 112, 0], _beam, rot=[0, a, 0], pivot=[0, 0, 0]) for a in (0, 60, 120)]; P([-24, .4, -24], [48, 0, 48], _ring, tag='r')
    if kind == 'star': C([-7, 1, -7], [14, 14, 14], 'crystal'); C([-7, 1, -7], [14, 14, 14], 'crystal', rot=[45, 0, 45], pivot=[0, 8, 0], tag='s2'); [P([-16, -8, 0], [32, 32, 0], _halo, rot=[0, a, 0], pivot=[0, 8, 0]) for a in (0, 90)]
    if kind == 'orb': C([-4, 4, -4], [8, 8, 8]); C([-3, 3, -3], [6, 10, 6]); C([-5, 5, -3], [10, 6, 6]); C([-3, 5, -5], [6, 6, 10]); P([-10, -2, 0], [20, 20, 0], lambda X, Y, F: (np.clip(1 - np.hypot(X, Y), 0, 1) ** 1.4, 5)); P([0, -2, -10], [0, 20, 20], lambda X, Y, F: (np.clip(1 - np.hypot(X, Y), 0, 1) ** 1.4, 5))
    if kind == 'mirror': P([-14, 2, 0], [28, 28, 0], _disc); P([-16, 0, .3], [32, 32, 0], _halo, tag='h')
    if kind == 'halo': P([-16, 0, 0], [32, 32, 0], _halo)
    if kind == 'talisman': P([-4, 0, 0], [8, 18, 0], _paper)
    if kind == 'bolt': P([-10, 0, 0], [20, 112, 0], _bolt); P([0, 0, -10], [0, 112, 20], _bolt, tag='b2')
    if kind == 'claw': P([-20, 0, 0], [40, 36, 0], _claw)
    if kind == 'bird':
        C([-1.6, 5, -6], [3.2, 3, 10], 'feather'); C([-1.2, 6.4, -9], [2.4, 2.4, 3.4]); C([-.4, 6.8, -11], [.8, .8, 2])
        for sx in (-1, 1): w = m.bone('wing' + ('R' if sx < 0 else 'L'), [1.4 * sx, 7, -2], 'body'); w.cube([1.4 if sx > 0 else -13.4, 7, -6], [12, 0, 10], 'glow', 'light', glow=True, over={'all': paint(lambda X, Y, F, s=sx: ((-Y < .95 - 1.1 * np.abs(X + .75 * s) ** 1.3 + .22 * np.sin(X * 24)) * (Y < .9 - .5 * np.abs(X + s)) * .92, 4.6 - (np.sin(X * 24) > .5) * 1.6))}, tag='w' + str(sx))
        P([-3, 6, 4], [6, 0, 12], _petal, tag='t')
    if kind == 'crystal':
        for i, (x, z, h, w, rx, rz) in enumerate(((0, 0, 26, 6, 0, 0), (-6, 2, 18, 5, -10, -22), (6, -1, 20, 5, 8, 20), (1, 6, 15, 4, 26, 4), (-2, -6, 16, 4, -24, -6))): C([x - w / 2, 0, z - w / 2], [w, h, w], 'crystal', rot=[rx, i * 22, rz], pivot=[x, 0, z]); C([x - w / 4, h, z - w / 4], [w / 2, 3, w / 2], 'crystal', rot=[rx, i * 22, rz], pivot=[x, 0, z])
    if kind == 'banner': C([-.8, 0, -.8], [1.6, 44, 1.6], 'wood'); C([-8, 40, -.6], [16, 1.4, 1.2], 'wood'); C([-1.4, 44, -1.4], [2.8, 4, 2.8]); P([-7, 12, 0], [14, 28, 0], lambda X, Y, F: ((Y < .75 + .2 * np.cos(X * 9)) * .95, np.where((np.hypot(X, Y + .2) < .5) & (np.hypot(X, Y + .2) > .34) | (np.abs(X) > .86) | (np.abs(X) < .07) & (np.abs(Y + .2) < .3), 5, 2)))
    return m

def flying_sword():
    m = Model('flying_sword', (4, 1.5)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 4, 0], 'root'); b.cube([-3, 3.4, -24], [6, 1.2, 38], 'metal', 'azure', tag='blade', over={'up': lambda F: F.rect(F.W / 2 - 1, 2, F.W / 2 + 1, F.H - 2, 'ice', 5, True) and None}); b.cube([-2, 3.4, -30], [4, 1.2, 6], 'metal', 'azure'); b.cube([-1, 3.4, -34], [2, 1.2, 4], 'metal', 'ice'); b.cube([-7, 2.8, 14], [14, 2.4, 2.4], 'metal', 'gold'); b.cube([-1.2, 3, 16], [2.4, 2, 9], 'wood', 'crimson'); b.cube([-1.8, 2.4, 25], [3.6, 3.2, 3], 'metal', 'gold'); t = m.bone('tassel', [0, 4, 28], 'body'); t.cube([-1, 3, 28], [2, 2, 7], 'hair', 'red')
    for sx in (-1, 1): b.cube([3 * sx - (.0 if sx > 0 else 1.2), 3.8, -22], [1.2, .4, 34], 'glow', 'ice', glow=True)
    return m

# ------------------------------------------------------------------ robes worn by players
def _rig(m):
    m.bone('waist', [0, 12, 0]); m.bone('body', [0, 24, 0], 'waist'); m.bone('head', [0, 24, 0], 'body'); m.bone('rightArm', [-5, 22, 0], 'body'); m.bone('leftArm', [5, 22, 0], 'body'); m.bone('rightLeg', [-1.9, 12, 0], 'body'); m.bone('leftLeg', [1.9, 12, 0], 'body'); return m.bones
SETS = dict(wayfarer=('bone', 'wood', 'ink', 'straw'), cloudsilk=('azure', 'snow', 'snow', 'ribbon'), flameguard=('crimson', 'gold', 'ink', 'flame'), starwoven=('void', 'violet', 'ink', 'stars'), immortal=('snow', 'gold', 'gold', 'halo'))
def robe(sid, slot):
    main, trim, dark, style = SETS[sid]; m = Model(f'armor_{sid}_{slot}', (3, 3)); B = _rig(m); glowy = sid in ('starwoven', 'immortal')
    star = (lambda F: (lambda n: (F.col.__setitem__(n, F.ramp(trim)[5]), None)[1])(F.r.random((F.H, F.W)) > .965)) if style == 'stars' else None; ov = {'all': star} if star else {}
    if slot == 'crown':
        h = B['head']
        if style == 'straw': h.cube([-8.5, 31.4, -8.5], [17, 1, 17], 'wood', 'paper'); h.cube([-5.5, 32.4, -5.5], [11, 1.6, 11], 'wood', 'paper', tag='b'); h.cube([-3, 34, -3], [6, 1.8, 6], 'wood', 'paper', tag='c')
        else:
            h.cube([-4.6, 30, -4.6], [9.2, 2, 9.2], 'cloth' if style == 'ribbon' else 'metal', trim if style != 'ribbon' else main); 
            if style == 'ribbon': h.cube([-1.4, 29.6, -5.2], [2.8, 2.8, .8], 'crystal', 'jade'); h.cube([1, 21, 4.7], [1.6, 10, .4], 'cloth', main, rot=[8, 0, -6], pivot=[2, 31, 4.7]); h.cube([-2.6, 20, 4.7], [1.6, 11, .4], 'cloth', main, rot=[8, 0, 6], pivot=[-2, 31, 4.7])
            if style == 'flame': [h.cube([x - .9, 32, -4.8 + abs(x) * .3], [1.8, hh, 1], 'metal', 'gold' if abs(x) > 1 else 'ember', rot=[0, 0, x * 7], pivot=[x, 32, -4.4]) for x, hh in ((-3.2, 3), (-1.6, 4.4), (0, 6), (1.6, 4.4), (3.2, 3))]
            if style == 'stars': [h.cube([x - .5, 32, z - .5], [1, hh, 1], 'crystal', 'violet') for x, z, hh in ((-4, -4, 3), (4, -4, 3), (0, -4.4, 5), (-4, 4, 2), (4, 4, 2))]; h.cube([-1.2, 29.8, -5.2], [2.4, 2.4, .8], 'crystal', 'ice')
            if style == 'halo': h.cube([-2, 32, -3], [4, 4, 3], 'metal', 'gold'); h.cube([-6, 33.2, -2], [12, .8, .8], 'metal', 'gold'); [h.cube([-1, 37.6, 5.6], [2, 1.2, .6], 'metal', 'gold', rot=[0, 0, a], pivot=[0, 30, 6]) for a in range(0, 360, 24)]
    if slot == 'robe':
        def front(F):
            y, x = F.grid(); c = F.W / 2 - .5; d = np.abs(x - c); F.col[d < 4.6 - y * .5] = F.ramp('snow' if main != 'snow' else 'azure')[3]; F.col[np.abs(d - (5 - y * .5)) < 1] = F.ramp(trim)[3]
            if star: star(F)
        b = B['body']; b.cube([-4, 12, -2], [8, 12, 4], 'cloth', main, inflate=1.02, over={'north': front, **ov}); b.cube([-4, 12.4, -2], [8, 2, 4], 'cloth', trim, inflate=1.3); b.cube([-1.4, 7.4, -3.6], [2.8, 6, .4], 'cloth', trim, tag='sash')
        for side, sx in (('right', -1), ('left', 1)):
            a = B[side + 'Arm']; x = -8 if sx < 0 else 4; a.cube([x, 13, -2], [4, 11, 4], 'cloth', main, inflate=.9, tag='arm', over=ov); a.cube([x - .6, 11.4, -2.6], [5.2, 6, 6.4], 'cloth', main, inflate=.55, trim=trim, tag='cuff', over=ov)
            if style in ('flame', 'halo'): a.cube([x - (1.6 if sx < 0 else -.0), 21.6, -3], [5.6, 3.4, 6], 'metal', 'gold' if style == 'halo' else 'amber', inflate=.4, trim=main, tag='pad')
        if style in ('halo', 'stars', 'ribbon'): b.cube([-5, 1.6, 3.4], [10, 22, .5], 'cloth', trim if style != 'stars' else main, trim='gold' if style == 'halo' else trim, rot=[5, 0, 0], pivot=[0, 24, 3.4], tag='cape', over=ov)
    if slot == 'sash':
        B['body'].cube([-4, 12, -2], [8, 3, 4], 'cloth', dark, inflate=.55)
        for side, sx in (('right', -1), ('left', 1)): l = B[side + 'Leg']; x = -3.9 if sx < 0 else -.1; l.cube([x, 1, -2], [4, 11, 4], 'cloth', dark, inflate=.5, tag='leg'); l.cube([x, 2.2, -2.2], [4, 10, 4.4], 'cloth', main, inflate=.85, trim=trim, tag='skirt', over=ov)
    if slot == 'boots':
        for side, sx in (('right', -1), ('left', 1)): l = B[side + 'Leg']; x = -3.9 if sx < 0 else -.1; l.cube([x, 0, -2], [4, 5, 4], 'smooth', dark if dark != 'snow' else 'azure', inflate=.95, trim=trim, tag='boot'); l.cube([x, -.6, -3.4], [4, 2, 5], 'smooth', 'ink' if sid != 'immortal' else 'gold', inflate=.35, tag='sole')
    return m
