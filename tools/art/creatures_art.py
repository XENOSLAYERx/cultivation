"""Spirit beasts, monsters and beast bosses. Every species has its own skeleton and silhouette."""
import numpy as np
from model import Model, vnoise

def eyes(eye='gold', x=2, y=3, glow=True, w=2, nose=None, pupil=True):
    def f(F):
        for sx in (x, F.W - x - w): F.rows(['e' * w, ('eE' if sx < F.W / 2 else 'Ee')[:w]], sx, y, {'e': (eye, 5, glow), 'E': (eye, 3, glow)})
        if nose: F.rect(F.W / 2 - 1, F.H - 3, F.W / 2 + 1, F.H - 1, nose, 1)
    return f
def side_eye(eye='gold', glow=True, y=3, x=2):
    def f(F): F.rows(['ee', 'eE'], x, y, {'e': (eye, 5, glow), 'E': (eye, 2, glow)})
    return f
def belly(r, frac=.62):
    def f(F):
        y, x = F.grid(); m = y > F.H * frac + np.sin(x * 1.3) * 1.2; F.col[m] = np.array(F.ramp(r))[np.where((x + y) % 3 == 0, 3, 4)[m]]
    return f
def stripes(r, period=6, w=2, glow=False, slope=.4, i=2):
    def f(F):
        y, x = F.grid(); m = ((x + (np.abs(y - F.H / 2) * slope).astype(int)) % period < w) & (y < F.H * .72); F.col[m] = F.ramp(r)[i]
        if glow: F.g[m] = True
    return f
def veins(r, p=.10, cell=4, i=4):
    def f(F):
        n = vnoise(F.r, F.H, F.W, cell); m = np.abs(n - .5) < p * .5; F.col[m] = F.ramp(r)[i]; F.g[m] = True
    return f
def spots(r, p=.93, i=4, glow=False):
    def f(F):
        n = vnoise(F.r, F.H, F.W, 1.6); m = n > p - .15; F.col[m] = F.ramp(r)[i]
        if glow: F.g[m] = True
    return f
def swirl(r, i=5, glow=False):
    def f(F):
        y, x = F.grid(); cx, cy = F.W * .5, F.H * .5; d = np.hypot(x - cx, y - cy); a = np.arctan2(y - cy, x - cx); m = (np.abs(((d * .55 - a) % (2 * np.pi)) - np.pi) < .62) & (d < min(F.W, F.H) * .55); F.col[m] = F.ramp(r)[i]
        if glow: F.g[m] = True
    return f
def both(*fs):
    def f(F):
        for g in fs: g(F)
    return f

def legs4(m, x, y, zf, zb, w, mat, ramp, foot=None, thigh=None, over=None, parent='root'):
    """four legs with an articulated lower joint"""
    for n, sx, z in (('FR', -1, zf), ('FL', 1, zf), ('BR', -1, zb), ('BL', 1, zb)):
        l = m.bone('leg' + n, [x * sx, y, z], parent); k = y * .5; ex = {'over': {'all': over}} if over else {}
        l.cube([x * sx - w / 2 - .3, k - .5, z - w / 2 - .3], [w + .6, y - k + 1.6, w + .6 + (thigh or 0) * (n[0] == 'B')], mat, ramp, tag='thigh' + n[0], **ex)
        s = m.bone('shin' + n, [x * sx, k, z], 'leg' + n); s.cube([x * sx - w / 2, 0, z - w / 2 + (.6 if n[0] == 'B' else 0)], [w, k + .3, w], mat, ramp, tag='shin' + n[0], **ex)
        if foot: s.cube([x * sx - w / 2 - .3, 0, z - w / 2 - 1], [w + .6, 1.6, w + 1.2], foot[0], foot[1], tag='foot')

def wolf():
    m = Model('wolf', (2.2, 1.8)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 11, 0], 'root')
    b.cube([-3, 8, -1], [6, 6, 9], 'fur', 'azure', over={'all': belly('snow', .7), 'east': both(belly('snow', .7), swirl('snow', 4)), 'west': both(belly('snow', .7), swirl('snow', 4))}); b.cube([-4, 7.5, -8], [8, 8, 8], 'fur', 'azure', over={'all': belly('snow', .66)}, tag='ruff')
    b.cube([-3.4, 13.5, -7], [6.8, 3.4, 9], 'fur', 'snow', rot=[8, 0, 0], pivot=[0, 14, -3], tag='mane')
    n = m.bone('neck', [0, 13, -7], 'body', [-8, 0, 0]); n.cube([-3, 10, -11], [6, 7, 5], 'fur', 'snow', tag='ruff2')
    h = m.bone('head', [0, 15, -10], 'neck', [8, 0, 0]); h.cube([-3.2, 12, -15], [6.4, 6, 5.4], 'fur', 'azure', over={'north': eyes('ice', 1, 3)}); h.cube([-1.6, 12, -19], [3.2, 2.8, 4.4], 'fur', 'snow', over={'north': lambda F: F.rect(1, 0, F.W - 1, 2, 'ink', 1)})
    m.bone('jaw', [0, 12.4, -14.6], 'head').cube([-1.4, 11, -18.4], [2.8, 1.2, 4], 'fur', 'snow')
    for sx in (-1, 1): e = m.bone('ear' + ('R' if sx < 0 else 'L'), [2.2 * sx, 18, -11.5], 'head', [0, 0, 8 * sx]); e.cube([1 if sx > 0 else -3.4, 17.6, -12.4], [2.4, 3.6, 1.2], 'fur', 'azure', over={'north': lambda F: F.rect(1, 2, F.W - 1, F.H, 'skin', 3)}, tag='ear')
    t = m.bone('tail', [0, 13, 7.5], 'body', [38, 0, 0]); t.cube([-1.5, 11.4, 7.5], [3, 3, 6], 'fur', 'azure'); t2 = m.bone('tail2', [0, 13, 13], 'tail', [-24, 0, 0]); t2.cube([-2.2, 10.8, 12.6], [4.4, 4.4, 7], 'fur', 'snow', over={'all': swirl('azure', 3)}); t2.cube([-1.2, 11.8, 19.4], [2.4, 2.4, 2.6], 'fur', 'ice')
    legs4(m, 2.6, 9, -5, 5.6, 2.6, 'fur', 'azure', ('fur', 'snow'), 1.2); return m

def deer():
    m = Model('deer', (2.4, 3)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 17, 0], 'root'); b.cube([-4, 13, -7], [8, 8, 15], 'fur', 'ember', over={'east': both(belly('bone', .74), spots('amber', .9, 5, True)), 'west': both(belly('bone', .74), spots('amber', .9, 5, True)), 'up': stripes('gold', 5, 2, True, 0, 4)}); b.cube([-4.4, 12.6, -8.4], [8.8, 9, 6], 'fur', 'wood', tag='chest')
    n = m.bone('neck', [0, 19, -7], 'body', [22, 0, 0]); n.cube([-2.2, 17, -10], [4.4, 12, 4.6], 'fur', 'ember'); n.cube([-2.8, 17, -10.6], [5.6, 5, 5.6], 'fur', 'bone', tag='bib')
    h = m.bone('head', [0, 28, -8], 'neck', [-22, 0, 0]); h.cube([-2.4, 26.5, -13], [4.8, 5, 6.4], 'fur', 'ember', over={'east': side_eye('gold', y=3, x=2), 'west': side_eye('gold', y=3, x=8)}); h.cube([-1.6, 26.5, -16.6], [3.2, 3, 4], 'fur', 'wood', over={'north': lambda F: F.rect(1, 0, F.W - 1, 2, 'ink', 1)})
    for sx in (-1, 1):
        e = m.bone('ear' + ('R' if sx < 0 else 'L'), [2.4 * sx, 30, -8], 'head', [0, 0, 50 * sx]); e.cube([2.4 * sx - .9, 30, -8.6], [1.8, 4, 1], 'fur', 'ember', tag='ear')
        a = m.bone('antler' + ('R' if sx < 0 else 'L'), [1.4 * sx, 31.4, -9], 'head', [-14, 0, 20 * sx]); c = 1.4 * sx
        for o, s, r in (([c - .7, 31, -9.6], [1.4, 8, 1.4], None), ([c - .55, 36, -9.4], [1.1, 7, 1.1], [0, 0, 28 * sx]), ([c - .55, 34, -9.4], [1.1, 6, 1.1], [42, 0, 0]), ([c - .5, 38, -9.4], [1, 5, 1], [-26, 0, -22 * sx]), ([c - .5, 41, -9.4], [1, 5, 1], [18, 0, 34 * sx])): a.cube(o, s, 'glow', 'ember', glow=True, rot=r, pivot=[c, o[1], -9] if r else None)
    m.bone('tail', [0, 20, 8], 'body', [30, 0, 0]).cube([-1.2, 16, 7.6], [2.4, 5, 1.6], 'fur', 'bone')
    legs4(m, 2.7, 14, -5, 5.6, 2, 'fur', 'ember', ('bone', 'ink'), 1.6); return m

def serpent():
    m = Model('serpent', (4, 2.2)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 3, -6], 'root'); P, z = 'body', -6; ov = {'up': veins('gold', .16, 3, 5), 'east': belly('gold', .7), 'west': belly('gold', .7)}
    b.cube([-2.4, .6, -7], [4.8, 4.6, 7.5], 'scales', 'azure', over=ov, tag='seg')
    n = m.bone('neck', [0, 3, -6], 'body', [-46, 0, 0]); n.cube([-2.2, .8, -14], [4.4, 4.2, 8.6], 'scales', 'azure', over=ov, tag='neck')
    h = m.bone('head', [0, 3, -14], 'neck', [46, 0, 0]); h.cube([-3, .8, -20], [6, 3.6, 6.8], 'scales', 'azure', over={'up': veins('gold', .14, 3, 5), 'east': side_eye('gold', y=1, x=8), 'west': side_eye('gold', y=1, x=4)}); h.cube([-2, .8, -23], [4, 2.8, 3.4], 'scales', 'azure', tag='snout'); m.bone('jaw', [0, 1, -15], 'head', [6, 0, 0]).cube([-2, -.4, -22.4], [4, 1.2, 8], 'scales', 'gold')
    for sx in (-1, 1): h.cube([1.6 if sx > 0 else -2.6, 4, -15.6], [1, 1, 6], 'glow', 'gold', glow=True, rot=[24, 14 * sx, 0], pivot=[2.1 * sx, 4, -15.6]); h.cube([2.6 if sx > 0 else -5.2, 1, -14.6], [2.6, 4, .4], 'crystal', 'gold', rot=[0, 34 * -sx, 0], pivot=[2.6 * sx, 2, -14.6]); m.bones['jaw'].cube([1.4 * sx - .3, .6, -22], [.6, 1.6, .6], 'bone', 'bone')
    p = 'body'
    for i, (w, L) in enumerate(((5, 8), (4.8, 8), (4.2, 8), (3.4, 8), (2.4, 8), (1.4, 7))):
        z0 = .5 + i * 7.5; s = m.bone(f'seg{i+1}', [0, 3, z0], p, [0, (20, -34, 36, -34, 28, -20)[i], 0]); s.cube([-w / 2, 3 - w / 2 + (.2 if i > 3 else 0), z0 - .4], [w, w * .94, L], 'scales', 'azure', over=ov, tag='seg'); p = f'seg{i+1}'
        if i < 5: s.cube([-.4, 3 + w / 2 - .6, z0 + 1], [.8, 2.6 - i * .3, 5], 'glow' if i % 2 == 0 else 'crystal', 'gold', glow=i % 2 == 0)
    return m

def eagle():
    m = Model('eagle', (3.6, 2.2)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 9, 0], 'root'); b.cube([-3, 6, -4.6], [6, 6.4, 9.6], 'feather', 'amber', over={'north': stripes('gold', 3, 1, False, .3, 4)}); b.cube([-2.4, 5.4, -5.2], [4.8, 5, 4], 'feather', 'gold')
    n = m.bone('head', [0, 11.6, -4.4], 'body'); n.cube([-2.2, 10.6, -7.6], [4.4, 5, 4.6], 'feather', 'gold', over={'east': side_eye('ember', y=3, x=5), 'west': side_eye('ember', y=3, x=2)}); n.cube([-1, 11.8, -10.4], [2, 2, 3], 'bone', 'amber'); n.cube([-.6, 10.4, -10.6], [1.2, 1.8, 1.2], 'bone', 'ink')
    for i, x in enumerate((-1.2, 0, 1.2)): n.cube([x - .5, 15, -4.6 + i % 2 * .6], [1, 1, 5], 'glow', 'gold', glow=True, rot=[26 + i % 2 * 10, 8 * (i - 1), 0], pivot=[x, 15.4, -4.6])
    for sx in (-1, 1):
        s = 'R' if sx < 0 else 'L'; w = m.bone('wing' + s, [3 * sx, 11.6, -2], 'body', [0, 0, 0]); w.cube([3 if sx > 0 else -12, 10.8, -4.4], [9, 1.4, 6], 'feather', 'amber', tag='wing1')
        for j in range(3): w.cube([(3.4 + j * 3) if sx > 0 else -(6.4 + j * 3), 10.6 - j * .05, 1.2], [3, .7, 6 + j], 'feather', 'gold', tag='quill')
        o = m.bone('wingtip' + s, [12 * sx, 11.6, -2], 'wing' + s); o.cube([12 if sx > 0 else -19, 11, -4], [7, 1, 4], 'feather', 'amber', tag='wing2')
        for j in range(4): o.cube([(12 + j * 2) if sx > 0 else -(14 + j * 2), 10.8, -.4], [2, .6, 9 - j * 1.2], 'feather', 'gold' if j % 2 else 'amber', tag='quill2', rot=[0, 7 * j * sx, 0], pivot=[(13 + j * 2) * sx, 11, 0])
        l = m.bone('leg' + s, [1.6 * sx, 6.4, 1], 'root'); l.cube([1.6 * sx - 1.1, 3.4, -.4], [2.2, 3.4, 2.6], 'feather', 'amber', tag='leg'); l.cube([1.6 * sx - .5, .4, .4], [1, 3.4, 1], 'scales', 'gold'); l.cube([1.6 * sx - 1.2, 0, -1.6], [2.4, .8, 3], 'scales', 'gold', over={'north': lambda F: F.rect(0, 0, F.W, F.H, 'ink', 1)})
    t = m.bone('tail', [0, 9.6, 4.6], 'body', [-10, 0, 0])
    for x, r in ((-2.6, -14), (-.9, -4), (.9, 4), (2.6, 14)): t.cube([x - .9, 9, 4.6], [1.8, .6, 9 - abs(x)], 'feather', 'gold', rot=[0, r, 0], pivot=[x, 9, 4.6], tag='tf')
    return m

def tortoise():
    m = Model('tortoise', (3, 2)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 6, 0], 'root'); hexg = lambda F: (lambda y, x: F.col.__setitem__(((x + (y // 6 % 2) * 4) % 8 == 0) | (y % 6 == 0), F.ramp('gold')[3]))(*F.grid())
    b.cube([-8, 4, -9], [16, 3, 18], 'scales', 'wood', tag='rim'); b.cube([-7, 6.6, -8], [14, 5, 16], 'crystal', 'jade', over={'all': hexg}); b.cube([-5, 11.4, -6], [10, 3, 12], 'crystal', 'jade', over={'all': hexg}); b.cube([-3, 14.2, -3.6], [6, 1.6, 7], 'crystal', 'jade', over={'up': swirl('gold', 5, True)})
    b.cube([-6.4, 3, -8], [12.8, 1.2, 16], 'scales', 'bone'); b.cube([-6, 11.4, 1.6], [4, 1.2, 5], 'fur', 'leaf'); b.cube([2.6, 14, -2], [3, 1, 4], 'fur', 'leaf')
    for x, z, h in ((-4.4, 3, 3), (3.6, .6, 2.4), (4.6, -4, 2)): b.cube([x, 11.6, z], [.6, h, .6], 'fur', 'leaf'); b.cube([x - .7, 11.6 + h, z - .7], [2, 1.2, 2], 'fur', 'leaf')
    n = m.bone('neck', [0, 5.6, -8], 'body', [-14, 0, 0]); n.cube([-1.8, 4, -12.6], [3.6, 3.6, 5.6], 'scales', 'leaf'); h = m.bone('head', [0, 6, -12], 'neck', [14, 0, 0]); h.cube([-2.4, 4, -17], [4.8, 4.4, 5.6], 'scales', 'leaf', over={'east': side_eye('amber', y=3, x=7), 'west': side_eye('amber', y=3, x=2)}); h.cube([-1.2, 7.8, -14], [2.4, 1, 4], 'fur', 'bone'); m.bone('jaw', [0, 4.4, -12.6], 'head').cube([-2, 3, -16.6], [4, 1.2, 5], 'scales', 'bone'); h.cube([-1.4, 1.6, -16], [.6, 2.6, .6], 'fur', 'bone'); h.cube([.8, 1.6, -16], [.6, 2.6, .6], 'fur', 'bone')
    t = m.bone('tail', [0, 5, 8.6], 'body', [-12, 0, 0]); t.cube([-1.2, 4, 8.4], [2.4, 2, 6], 'scales', 'leaf'); m.bone('tail2', [0, 5, 14], 'tail', [30, 0, 0]).cube([-1.8, 3.6, 13.8], [3.6, 2.8, 3], 'fur', 'bone')
    legs4(m, 6.2, 5, -5.6, 5.8, 3.8, 'scales', 'leaf', ('bone', 'bone')); return m

def panther():
    m = Model('panther', (2.4, 1.8)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 11, 0], 'root'); ov = {'east': veins('violet', .13, 5), 'west': veins('violet', .13, 5)}
    b.cube([-3, 8, -1], [6, 5.4, 10], 'fur', 'ink', over=ov); b.cube([-3.6, 7.6, -8], [7.2, 7, 8], 'fur', 'ink', over=ov, tag='chest'); b.cube([-1.4, 13.6, -8.6], [2.8, 1.4, 6], 'fur', 'void', tag='sh')
    n = m.bone('neck', [0, 12, -7], 'body', [-6, 0, 0]); n.cube([-2.4, 9.8, -10.6], [4.8, 5, 4], 'fur', 'ink'); h = m.bone('head', [0, 13, -10], 'neck', [6, 0, 0]); h.cube([-2.8, 10.6, -15], [5.6, 5, 5.2], 'fur', 'ink', over={'north': eyes('violet', 1, 3)}); h.cube([-1.8, 10.6, -17], [3.6, 2.6, 2.4], 'fur', 'void', over={'north': lambda F: F.rect(2, 0, F.W - 2, 2, 'red', 1)})
    j = m.bone('jaw', [0, 11, -14], 'head'); j.cube([-1.6, 9.8, -16.6], [3.2, 1, 3], 'fur', 'ink')
    for sx in (-1, 1): m.bone('ear' + ('R' if sx < 0 else 'L'), [2 * sx, 15, -12], 'head').cube([1 if sx > 0 else -2.8, 15, -12.6], [1.8, 1.8, 1], 'fur', 'ink', tag='ear'); h.cube([1.3 * sx - .3, 9.2, -16.8], [.6, 1.6, .6], 'bone', 'bone')
    p = 'body'
    for i in range(4): s = m.bone('tail' + ('' if i == 0 else str(i + 1)), [0, 12, 8.6 + i * 5], p, [(-34, 26, 26, 18)[i], 0, 0]); s.cube([-.8, 11.2, 8.4 + i * 5], [1.6, 1.6, 5.4], 'fur', 'ink' if i < 3 else 'violet', tag='t', **({'over': {'all': veins('violet', .4, 2)}} if i == 3 else {})); p = s.name
    for x, z, h2 in ((-1.6, 2, 3), (1.2, -3, 3.6), (.2, 5.4, 2.6)): b.cube([x, 13, z], [.8, h2, 1.6], 'glow', 'violet', glow=True, rot=[-28, 0, 0], pivot=[x, 13, z])
    legs4(m, 2.4, 9, -5, 6, 2.4, 'fur', 'ink', ('fur', 'void'), 1.4); return m

def scorpion(name='scorpion', shell='crimson', glow='amber', boss=False):
    m = Model(name, (4, 3) if not boss else (6, 5)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 5, 0], 'root'); ov = {'up': veins(glow, .16, 4)} if boss else {'up': stripes(glow, 6, 2, True, 0, 4)}
    b.cube([-5, 3, -7], [10, 4, 8], 'chitin', shell, over=ov); b.cube([-4.4, 3.2, 1], [8.8, 3.4, 4], 'chitin', shell, over=ov, tag='ab'); b.cube([-3.6, 3.4, 5], [7.2, 3, 4], 'chitin', shell, over=ov, tag='ab')
    h = m.bone('head', [0, 5, -7], 'body'); h.cube([-3.6, 3, -10], [7.2, 3.6, 3.4], 'chitin', shell, over={'north': lambda F: [F.rect(x, 2, x + 2, 4, glow, 5, True) for x in (2, 5, F.W - 7, F.W - 4)] and None})
    for sx in (-1, 1): m.bone('mand' + ('R' if sx < 0 else 'L'), [1.6 * sx, 3.6, -10], 'head', [0, 10 * -sx, 0]).cube([1.6 * sx - .7, 2.8, -12.4], [1.4, 1.6, 2.8], 'bone', 'ink')
    if boss:
        for x, h2 in ((-3, 3), (-1, 5), (1, 5), (3, 3)): h.cube([x - .5, 6.4, -9], [1, h2, 1], 'metal', 'gold', rot=[14, 0, x * 5], pivot=[x, 6.4, -8.6])
        for sx in (-1, 1): b.cube([3.6 * sx - .8, 6.8, -5], [1.6, 3, 2], 'crystal', 'amber', rot=[-20, 0, 20 * sx], pivot=[3.6 * sx, 7, -4]); b.cube([2.4 * sx - .8, 6.4, 2], [1.6, 3, 2], 'crystal', 'amber', rot=[-20, 0, 16 * sx], pivot=[2.4 * sx, 6.4, 3])
    for sx in (-1, 1):
        s = 'R' if sx < 0 else 'L'; a = m.bone('claw' + s, [5 * sx, 4.6, -6], 'body', [0, 26 * -sx, 0]); a.cube([4 if sx > 0 else -8, 3.6, -8.6], [4, 2, 2.4], 'chitin', shell, tag='arm'); c = m.bone('pincer' + s, [7.4 * sx, 4.6, -8], 'claw' + s, [0, 14 * sx, 0]); c.cube([5.4 if sx > 0 else -9.4, 2.8, -14], [4, 3.6, 6], 'chitin', shell, tag='palm'); c.cube([(7.6 if sx > 0 else -9.4), 3.2, -18.6], [1.8, 2.8, 5], 'chitin', shell, tag='f1'); m.bone('finger' + s, [5.9 * sx, 4.6, -13.6], 'pincer' + s, [0, 16 * sx, 0]).cube([5.2 if sx > 0 else -6.6, 3.4, -18], [1.4, 2.4, 4.8], 'chitin', shell, tag='f2')
        for i in range(3): l = m.bone(f'leg{i}{s}', [4.6 * sx, 4.4, -3.6 + i * 3.4], 'body', [0, (22 - i * 22) * sx, 26 * sx]); z = -4.2 + i * 3.4; l.cube([4.4 if sx > 0 else -9.4, 3.8, z], [5, 1.4, 1.4], 'chitin', shell, tag='l1'); k = m.bone(f'foot{i}{s}', [9.2 * sx, 4.5, z + .7], l.name, [0, 0, 46 * sx]); k.cube([9 if sx > 0 else -14.6, 4, z + .1], [5.6, 1, 1.2], 'chitin', 'ink', tag='l2')
    p, y, z = 'body', 5, 9
    for i in range(5): t = m.bone('tail' + (str(i + 1) if i else ''), [0, 5, 8.6 + i * 4], p, [(34, 36, 38, 38, 40)[i], 0, 0]); w = 4 - i * .4; t.cube([-w / 2, 5 - w / 2 + .2, 8.4 + i * 4], [w, w * .85, 4.4], 'chitin', shell, over={'up': veins(glow, .2, 3)} if boss else {}, tag='t'); p = t.name
    st = m.bone('sting', [0, 5, 28.4], p, [24, 0, 0]); st.cube([-1.8, 3.4, 28], [3.6, 3.4, 3.6], 'glow', glow, glow=True); st.cube([-.5, 4.6, 31], [1, 1, 3.4], 'bone', 'ink', rot=[-24, 0, 0], pivot=[0, 5, 31]); return m

def fox(name='fox', tails=3, fur='snow', tip='ice', boss=False):
    m = Model(name, (2.6, 2) if not boss else (5, 4)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 9, 0], 'root'); b.cube([-2.4, 7, -.6], [4.8, 4.8, 7], 'fur', fur); b.cube([-2.9, 6.6, -6], [5.8, 5.8, 6], 'fur', fur, tag='chest'); b.cube([-2, 5.8, -6.6], [4, 5, 2], 'fur', tip, tag='bib')
    n = m.bone('neck', [0, 11, -5], 'body', [-10, 0, 0]); n.cube([-1.8, 9, -8], [3.6, 5, 3.6], 'fur', fur); h = m.bone('head', [0, 13, -7], 'neck', [10, 0, 0]); h.cube([-2.8, 11, -11.6], [5.6, 4.8, 5], 'fur', fur, over={'north': both(eyes('azure', 1, 3), lambda F: F.rows(['.m.', 'mMm', 'm.m'], int(F.W / 2) - 1, 0, {'m': ('azure', 3, True), 'M': ('ice', 5, True)}))}); h.cube([-1.1, 11, -14.6], [2.2, 2, 3.2], 'fur', fur, over={'north': lambda F: F.rect(1, 0, F.W - 1, 2, 'ink', 0)}); m.bone('jaw', [0, 11.4, -11.4], 'head').cube([-1, 10.3, -14], [2, .8, 3], 'fur', fur)
    for sx in (-1, 1): e = m.bone('ear' + ('R' if sx < 0 else 'L'), [1.8 * sx, 15.6, -9], 'head', [0, 0, 10 * sx]); e.cube([.7 if sx > 0 else -2.9, 15.4, -9.6], [2.2, 4, 1], 'fur', fur, over={'north': lambda F: F.rect(1, 3, F.W - 1, F.H, tip, 3)}, tag='ear'); e.cube([1 * sx + (-.1 if sx > 0 else -.9), 19.2, -9.5], [1, 1.4, .8], 'fur', tip)
    if boss:
        h.cube([-3.2, 15.6, -11.8], [6.4, 1, 5.4], 'metal', 'steel'); [h.cube([x - .4, 16.4, -11.8], [.8, h2, .8], 'crystal', 'ice') for x, h2 in ((-2.4, 2), (0, 3.6), (2.4, 2))]; b.cube([-3.3, 9, -5], [6.6, 4, 7], 'cloth', 'azure', trim='steel', inflate=.1, tag='mantle')
    for i in range(tails):
        k = (i - (tails - 1) / 2) / max(1, (tails - 1) / 2) if tails > 1 else 0; a = m.bone(f'tail_{i}', [k * .8, 11, 6], 'body', [34 - 16 * abs(k), 58 * k, 0]); x = k * .8; a.cube([x - 1.1, 10, 5.8], [2.2, 2.2, 6], 'fur', fur, tag='ta'); c = m.bone(f'tail_{i}b', [x, 11, 11.4], a.name, [16, 12 * k, 0]); c.cube([x - 1.7, 9.4, 11.2], [3.4, 3.4, 7], 'fur', fur, tag='tb'); c.cube([x - 1.1, 10, 18], [2.2, 2.2, 3], 'glow', tip, glow=True)
    legs4(m, 2, 7.4, -4.4, 4.8, 1.8, 'fur', fur, ('fur', tip), 1.2); return m

def moth():
    m = Model('moth', (3.4, 2)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 8, 0], 'root'); b.cube([-2, 6.4, -2.6], [4, 4, 5], 'fur', 'violet', over={'all': spots('bone', .9)}); b.cube([-2.4, 7, -4], [4.8, 4, 2.6], 'fur', 'bone', tag='ruff'); ab = m.bone('tail', [0, 8, 2], 'body', [24, 0, 0]); ab.cube([-1.7, 6.4, 2], [3.4, 3.4, 4], 'glow', 'amber', glow=True); ab.cube([-1.2, 6.8, 6], [2.4, 2.4, 3], 'glow', 'gold', glow=True); ab.cube([-2, 6.2, 3.4], [4, 3.8, .7], 'fur', 'violet')
    h = m.bone('head', [0, 9, -4], 'body'); h.cube([-1.8, 7.4, -6.8], [3.6, 3.4, 3], 'fur', 'violet', over={'north': lambda F: (F.rect(0, 2, 3, 5, 'ice', 5, True), F.rect(F.W - 3, 2, F.W, 5, 'ice', 5, True)) and None})
    for sx in (-1, 1):
        s = 'R' if sx < 0 else 'L'; h.cube([.8 * sx - .3, 10.6, -6], [.6, 4, .6], 'fur', 'bone', rot=[-24, 0, 24 * sx], pivot=[.8 * sx, 10.6, -5.7]); h.cube([.8 * sx - 1, 12.6, -6], [2, 1.4, .3], 'fur', 'bone', rot=[-24, 0, 24 * sx], pivot=[.8 * sx, 10.6, -5.7])
        def wing(F, big=True):
            y, x = F.grid(); W, H = F.W, F.H; cx, cy = W * .5, H * .5; d = np.hypot((x - cx) / (W * .52), (y - cy) / (H * .52)); F.cut(d > 1.02); e = np.hypot(x - W * .55, y - H * .45); F.col[(e < min(W, H) * .30)] = F.ramp('amber')[4]; F.g[e < min(W, H) * .22] = True; F.col[e < min(W, H) * .12] = F.ramp('ink')[0]; F.col[(np.abs(d - .86) < .08)] = F.ramp('ice')[4]; F.g[(np.abs(d - .86) < .05)] = True
        w = m.bone('wing' + s, [1.8 * sx, 10, -1.6], 'body', [0, 0, -16 * sx]); w.cube([1.8 if sx > 0 else -15.8, 10, -8], [14, .2, 11], 'feather', 'violet', over={'all': wing}, tag='fw'); w2 = m.bone('wingB' + s, [1.8 * sx, 9.6, 1], 'body', [0, 14 * -sx, -6 * sx]); w2.cube([1.8 if sx > 0 else -11.8, 9.6, 0], [10, .2, 9], 'feather', 'void', over={'all': wing}, tag='hw')
        for i in range(2): l = m.bone(f'leg{i}{s}', [1.4 * sx, 6.6, -1.6 + i * 2.4], 'body', [0, 0, 30 * -sx]); l.cube([1.4 * sx - .25, 3.6, -1.8 + i * 2.4], [.5, 3.2, .5], 'chitin', 'ink')
    return m

def qilin():
    m = Model('qilin', (3, 3.2)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 18, 0], 'root'); ov = {k: both(belly('gold', .76)) for k in ('east', 'west')}
    b.cube([-4.4, 13.6, -8], [8.8, 9, 16], 'scales', 'jade', over=ov); b.cube([-4.8, 13.2, -9.4], [9.6, 10, 7], 'scales', 'jade', over=ov, tag='chest'); b.cube([-3, 14, -10.2], [6, 7, 1.4], 'scales', 'gold'); p = 'body'
    for z in range(-6, 8, 3): b.cube([-.5, 22.4, z], [1, 2.2, 2.4], 'glow', 'gold', glow=True)
    n = m.bone('neck', [0, 20, -8], 'body', [18, 0, 0]); n.cube([-2.8, 18, -12], [5.6, 12, 6], 'scales', 'jade', over={'north': lambda F: F.rect(3, 0, F.W - 3, F.H, 'gold', 4)}); n.cube([-1.4, 19, -6.6], [2.8, 13, 3.4], 'hair', 'gold', tag='mane'); n.cube([-3.4, 20, -7], [6.8, 9, 1.6], 'hair', 'amber', tag='mane2')
    h = m.bone('head', [0, 29, -9.6], 'neck', [-18, 0, 0]); h.cube([-3, 27, -15], [6, 6, 7], 'scales', 'jade', over={'north': eyes('gold', 1, 3), 'east': side_eye('gold', y=4, x=10), 'west': side_eye('gold', y=4, x=2)}); h.cube([-2.2, 27, -20], [4.4, 3.4, 5.4], 'scales', 'jade', tag='snout', over={'north': lambda F: (F.rect(1, 1, 3, 3, 'ink', 1), F.rect(F.W - 3, 1, F.W - 1, 3, 'ink', 1)) and None}); m.bone('jaw', [0, 27.4, -14.6], 'head').cube([-1.8, 25.6, -19.4], [3.6, 1.4, 5], 'scales', 'gold'); h.cube([-1, 23.4, -17], [2, 3, 1.4], 'hair', 'gold')
    hn = m.bone('horn', [0, 33, -12], 'head', [-20, 0, 0]); hn.cube([-.8, 32.4, -12.8], [1.6, 6, 1.6], 'glow', 'jade', glow=True); hn.cube([-.5, 38, -12.5], [1, 4, 1], 'glow', 'jade', glow=True)
    for sx in (-1, 1): h.cube([2.4 * sx - .6, 32.6, -10], [1.2, 5, 1.2], 'bone', 'gold', rot=[-40, 0, 26 * sx], pivot=[2.4 * sx, 32.6, -9.4]); m.bone('ear' + ('R' if sx < 0 else 'L'), [3 * sx, 31, -9], 'head', [0, 0, 60 * sx]).cube([3 * sx - .8, 31, -9.6], [1.6, 3.4, .8], 'scales', 'jade', tag='ear'); h.cube([2.2 * sx - .2, 26, -21.4], [.4, .4, 6], 'glow', 'gold', glow=True, rot=[-20, 40 * -sx, 0], pivot=[2.2 * sx, 28, -19])
    for i in range(3): t = m.bone('tail' + ('' if i == 0 else str(i + 1)), [0, 21, 7.6 + i * 6], p, [(38, -24, -26)[i], 0, 0]); w = (2.6, 3.6, 2.4)[i]; t.cube([-w / 2, 21 - w / 2, 7.4 + i * 6], [w, w, 6.6], *(('scales', 'jade') if i == 0 else ('hair', 'gold')), tag='t'); p = t.name
    legs4(m, 3, 14.4, -5.8, 6, 2.6, 'scales', 'jade', ('metal', 'gold'), 1.4)
    for n2, sx, z in (('FR', -1, -5.8), ('FL', 1, -5.8), ('BR', -1, 6), ('BL', 1, 6)): m.bones['shin' + n2].cube([3 * sx - 1.9, 3.4, z - 1.5], [3.8, 3, 4], 'hair', 'gold', tag='fetlock')
    return m

def dragon():
    m = Model('dragon', (7, 5)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 18, 0], 'root'); ov = {'all': veins('amber', .06, 6)}; mossy = {'up': spots('leaf', .72, 3), 'all': veins('amber', .05, 6)}
    b.cube([-8, 10, -12], [16, 14, 24], 'stone', 'wood', over=mossy); b.cube([-9, 9, -14], [18, 15, 10], 'stone', 'wood', over=mossy, tag='chest'); b.cube([-6, 8.4, -13], [12, 2, 24], 'scales', 'bone')
    for i, z in enumerate((-12, -7, -2, 3, 8)): b.cube([-1.6, 23.4, z], [3.2, (4, 6, 7, 6, 4)[i], 3.6], 'stone', 'steel', rot=[-22, 0, 0], pivot=[0, 23.4, z + 1.8], tag='spike'); [b.cube([sx * 5 - 1.2, 23, z + 1], [2.4, 3.4, 2.6], 'crystal', 'amber', rot=[-18, 0, 18 * sx], pivot=[5 * sx, 23, z + 2], tag='cr') for sx in (-1, 1) if i % 2 == 0]
    n = m.bone('neck', [0, 19, -13], 'body', [-24, 0, 0]); n.cube([-4.4, 14, -22], [8.8, 9, 10], 'stone', 'wood', over=ov); n2 = m.bone('neck2', [0, 19, -21], 'neck', [-14, 0, 0]); n2.cube([-3.8, 15, -29], [7.6, 7.6, 9], 'stone', 'wood', over=ov, tag='n2'); [q.cube([-1, y, z], [2, 3.4, 3], 'stone', 'steel', rot=[-20, 0, 0], pivot=[0, y, z]) for q, y, z in ((n, 22.6, -20), (n2, 22, -27))]
    h = m.bone('head', [0, 19, -28], 'neck2', [38, 0, 0]); h.cube([-5, 15, -37], [10, 8, 10], 'stone', 'wood', over={'north': eyes('amber', 2, 4, w=3), 'east': side_eye('amber', y=5, x=14), 'west': side_eye('amber', y=5, x=4)}); h.cube([-3.6, 15, -46], [7.2, 5, 9.4], 'stone', 'wood', tag='snout', over={'north': lambda F: (F.rect(2, 1, 5, 4, 'ember', 4, True), F.rect(F.W - 5, 1, F.W - 2, 4, 'ember', 4, True)) and None}); j = m.bone('jaw', [0, 15.4, -36], 'head', [4, 0, 0]); j.cube([-3.4, 12.6, -45], [6.8, 2.6, 10], 'stone', 'wood')
    for sx in (-1, 1):
        [h.cube([sx * 3.2 - .4, 13.4, z], [.8, 2, .8], 'bone', 'bone') for z in (-45.4, -42, -39)]; h.cube([sx * 3.4 - 1, 22, -31], [2, 2, 9], 'bone', 'bone', rot=[26, 14 * sx, 0], pivot=[3.4 * sx, 23, -30]); h.cube([sx * 3.4 - .6, 26.2, -23.4], [1.2, 1.2, 6], 'bone', 'bone', rot=[40, 14 * sx, 0], pivot=[3.4 * sx, 25, -24]); h.cube([sx * 4.6 - .6, 16, -31], [1.2, 5, 5], 'crystal', 'amber', rot=[0, 26 * sx, 0], pivot=[4.6 * sx, 18, -31])
    j.cube([-1, 9.4, -44], [2, 3.4, 2], 'hair', 'leaf'); p = 'body'
    for i in range(5): w = 9 - i * 1.7; t = m.bone('tail' + ('' if i == 0 else str(i + 1)), [0, 17, 11 + i * 9], p, [(-12, -4, 4, 6, 8)[i], 0, 0]); t.cube([-w / 2, 17 - w / 2, 10.6 + i * 9], [w, w, 9.6], 'stone', 'wood', over=ov, tag='t'); t.cube([-.8, 17 + w / 2 - .4, 13 + i * 9], [1.6, 3.4 - i * .4, 3], 'stone', 'steel', rot=[-24, 0, 0], pivot=[0, 17 + w / 2, 14 + i * 9]); p = t.name
    legs4(m, 8, 13, -8, 8, 5.6, 'stone', 'wood', ('bone', 'steel'), 1.6); return m

def crawler():
    m = Model('crawler', (3, 2)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 8, 0], 'root'); ov = {'all': veins('violet', .09, 3)}; b.cube([-3.6, 5.6, -5], [7.2, 5, 11], 'chitin', 'void', over=ov); b.cube([-4.4, 6.4, -6], [8.8, 5.4, 5], 'chitin', 'ink', over=ov, tag='hump')
    for i, (x, z, h) in enumerate(((-2, -4, 5), (2, -3, 4), (0, 0, 6), (-1.6, 3, 4), (1.6, 4, 3))): b.cube([x - .7, 10.6, z], [1.4, h, 1.4], 'crystal', 'violet', rot=[-20 + i * 6, 0, x * 8], pivot=[x, 10.6, z])
    h = m.bone('head', [0, 8, -6], 'body'); h.cube([-2.8, 5.4, -10.6], [5.6, 5, 5], 'chitin', 'ink', over={'north': lambda F: F.rect(2, 1, F.W - 2, F.H - 1, 'void', 0).rect(F.W / 2 - 3, 2, F.W / 2 + 3, 6, 'crimson', 4, True).rect(F.W / 2 - 1, 2, F.W / 2 + 1, 6, 'ink', 0) and None})
    for sx in (-1, 1): m.bone('mand' + ('R' if sx < 0 else 'L'), [2 * sx, 6, -10], 'head', [0, 16 * -sx, 0]).cube([2 * sx - .7, 5, -14], [1.4, 1.6, 4.6], 'bone', 'bone', tag='m')
    for sx in (-1, 1):
        s = 'R' if sx < 0 else 'L'
        for i in range(4): z = -4.4 + i * 2.9; l = m.bone(f'leg{i}{s}', [3.4 * sx, 8, z], 'body', [0, (32 - i * 22) * sx, -28 * sx]); l.cube([3 if sx > 0 else -9.4, 7.4, z - .7], [6.4, 1.4, 1.4], 'chitin', 'ink', tag='l1'); f = m.bone(f'foot{i}{s}', [9 * sx, 8, z], l.name, [0, 0, 92 * sx]); f.cube([8.6 if sx > 0 else -18.6, 7.5, z - .55], [10, 1.1, 1.1], 'chitin', 'void', over=ov, tag='l2')
    m.bone('tail', [0, 8, 6], 'body', [-20, 0, 0]).cube([-2.4, 6, 5.6], [4.8, 4, 6], 'chitin', 'void', over=ov); return m

def sentinel():
    m = Model('sentinel', (4, 4)); m.bone('root', [0, 0, 0]); m.bone('waist', [0, 16, 0], 'root'); b = m.bone('body', [0, 34, 0], 'waist'); seal = lambda F: (F.rows(['..gggg..', '.g....g.', 'g..gg..g', 'g.gggg.g', 'g..gg..g', '.g....g.', '..gggg..'], int(F.W / 2) - 4, int(F.H / 2) - 4, {'g': ('gold', 5, True)}), None)[1]
    b.cube([-8, 22, -5], [16, 14, 10], 'stone', 'steel', over={'north': seal, 'all': veins('gold', .04, 7)}); b.cube([-5.6, 15, -4], [11.2, 8, 8], 'stone', 'steel', over={'all': veins('gold', .04, 7)}, tag='belly'); b.cube([-9, 33, -6], [18, 4, 12], 'stone', 'jade', trim='gold'); b.cube([-6, 13, -4.6], [12, 3, 9.2], 'metal', 'gold')
    h = m.bone('head', [0, 36, -1], 'body'); h.cube([-4, 36, -5], [8, 8, 8], 'stone', 'steel', over={'north': both(eyes('gold', 3, 5, w=3), lambda F: F.rect(4, 11, F.W - 4, 12, 'ink', 1) and None)}); h.cube([-5, 42.6, -6], [10, 2, 10], 'stone', 'jade', trim='gold'); h.cube([-1.5, 44.4, -2.6], [3, 3, 3], 'stone', 'jade'); h.cube([-2, 33.4, -5.4], [4, 3, 1], 'stone', 'steel')
    for sx, s in ((-1, 'right'), (1, 'left')):
        a = m.bone(s + 'Arm', [10 * sx, 33, 0], 'body'); x = -15 if sx < 0 else 8; a.cube([x, 24, -4], [7, 13, 8], 'stone', 'steel', tag='ua', over={'all': veins('gold', .04, 7)}); a.cube([x - .6, 32, -4.6], [8.2, 6, 9.2], 'stone', 'jade', trim='gold', tag='pad'); f = m.bone(s + 'Fore', [11.5 * sx, 24, 0], s + 'Arm', [-12, 0, 0]); f.cube([x - .5, 11, -4.5], [8, 13, 9], 'stone', 'steel', tag='fa', over={'all': veins('gold', .05, 6)}); f.cube([x - 1, 8, -5], [9, 5, 10], 'stone', 'jade', tag='fist', trim='gold')
        l = m.bone(s + 'Leg', [4 * sx, 15, 0], 'root'); lx = -7.4 if sx < 0 else .6; l.cube([lx, 4, -3.6], [6.8, 11, 7.2], 'stone', 'steel', tag='leg'); l.cube([lx - .4, 0, -5], [7.6, 5, 9.4], 'stone', 'jade', tag='foot', trim='gold')
    return m

def roc():
    m = Model('roc', (9, 5)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 20, 0], 'root', [-12, 0, 0]); b.cube([-6, 13, -9], [12, 13, 20], 'feather', 'azure', over={'north': stripes('bone', 4, 2, False, .3, 4)}); b.cube([-5, 12, -10], [10, 10, 8], 'feather', 'bone', tag='breast'); [b.cube([x - .6, 25, z], [1.2, 1.2, 8], 'glow', 'gold', glow=True, rot=[18, 0, 0], pivot=[x, 25, z]) for x, z in ((-3, -4), (0, -6), (3, -4), (-1.5, 2), (1.5, 2))]
    n = m.bone('neck', [0, 23, -8], 'body', [6, 0, 0]); n.cube([-3.4, 19, -14], [6.8, 11, 7], 'feather', 'azure'); n.cube([-4.2, 18.6, -14.6], [8.4, 5, 8], 'feather', 'bone', tag='collar'); h = m.bone('head', [0, 29, -11], 'neck', [8, 0, 0]); h.cube([-3.6, 27, -18], [7.2, 7, 8], 'feather', 'azure', over={'east': side_eye('gold', y=5, x=10), 'west': side_eye('gold', y=5, x=4), 'north': eyes('gold', 1, 5)}); h.cube([-1.8, 28, -23.6], [3.6, 3.6, 6], 'bone', 'gold', tag='beak'); h.cube([-1.1, 25.8, -24], [2.2, 3, 2], 'bone', 'amber'); m.bone('jaw', [0, 28, -18], 'head').cube([-1.4, 26.8, -22], [2.8, 1.2, 4.4], 'bone', 'amber')
    for i, x in enumerate((-2.4, -.8, .8, 2.4)): h.cube([x - .6, 33.6, -12], [1.2, 1.2, 9 + (i in (1, 2)) * 3], 'glow', 'gold', glow=True, rot=[30 + (i in (1, 2)) * 8, (i - 1.5) * 9, 0], pivot=[x, 34, -12])
    for sx in (-1, 1):
        s = 'R' if sx < 0 else 'L'; w = m.bone('wing' + s, [6 * sx, 24, -4], 'body', [0, 0, 0]); w.cube([6 if sx > 0 else -26, 22.6, -8], [20, 3, 10], 'feather', 'azure', tag='w1', over={'up': veins('gold', .06, 7, 5)})
        for j in range(5): w.cube([(6 + j * 4) if sx > 0 else -(10 + j * 4), 22.4, 1.6], [4, 1, 11 + j * 1.4], 'feather', 'bone' if j % 2 else 'azure', tag='q1')
        o = m.bone('wingtip' + s, [26 * sx, 24, -4], 'wing' + s, [0, 0, 0]); o.cube([26 if sx > 0 else -42, 23, -7], [16, 2, 7], 'feather', 'azure', tag='w2')
        for j in range(6): o.cube([(26 + j * 3) if sx > 0 else -(29 + j * 3), 22.8, -.6], [3, .8, 18 - j * 1.6], 'feather', 'bone' if j % 2 else 'azure', rot=[0, 9 * j * sx, 0], pivot=[(27 + j * 3) * sx, 23, 0], tag='q2')
        l = m.bone('leg' + s, [3.4 * sx, 13, 3], 'root'); l.cube([3.4 * sx - 2.2, 7, 0], [4.4, 7, 5.6], 'feather', 'azure', tag='leg'); l.cube([3.4 * sx - .9, 1, 2], [1.8, 7, 1.8], 'scales', 'gold'); [l.cube([3.4 * sx - .8 + t * 1.6, 0, -3.4], [1.4, 1.4, 6], 'scales', 'gold', rot=[0, t * 18, 0], pivot=[3.4 * sx, 0, 2.6], tag='toe') for t in (-1, 0, 1)]
    t = m.bone('tail', [0, 20, 10], 'body', [6, 0, 0]); [t.cube([x - 1.6, 19, 10], [3.2, .9, 20 - abs(x) * 1.4], 'feather', 'azure' if i % 2 else 'bone', rot=[0, x * 3.6, 0], pivot=[x, 19, 10], tag='tf') for i, x in enumerate((-5.4, -2.7, 0, 2.7, 5.4))]; return m

def ape():
    m = Model('ape', (5, 4.6)); m.bone('root', [0, 0, 0]); m.bone('waist', [0, 14, 2], 'root'); b = m.bone('body', [0, 16, 2], 'waist', [18, 0, 0]); b.cube([-9, 24, -7], [18, 14, 13], 'fur', 'ink', over={'north': lambda F: F.rect(5, 6, F.W - 5, F.H, 'cloth', None) and None}); b.cube([-7, 13, -5], [14, 12, 11], 'fur', 'ink', over={'north': lambda F: F.rect(5, 0, F.W - 5, F.H - 4, 'cloth', None) and None}, tag='belly')
    pl = m.bone('plates', [0, 30, 6], 'body')
    for y, w, z in ((35, 14, 5), (30, 17, 6), (25, 15, 6), (20, 12, 5)): pl.cube([-w / 2, y - 1, z], [w, 6, 2.6], 'metal', 'leaf', trim='gold', rot=[-14, 0, 0], pivot=[0, y, z], tag='pl'); [pl.cube([x - 1, y + 1.4, z + 2], [2, 2, 4], 'crystal', 'jade', rot=[-24, 0, 0], pivot=[x, y + 2, z + 2], tag='sp') for x in (-w / 3, 0, w / 3)]
    h = m.bone('head', [0, 36, -5], 'body', [-18, 0, 0]); h.cube([-4.6, 33, -13], [9.2, 9, 9], 'fur', 'ink', over={'north': lambda F: F.rect(2, 5, F.W - 2, F.H, 'cloth', None).rect(3, 6, 7, 8, 'amber', 5, True).rect(F.W - 7, 6, F.W - 3, 8, 'amber', 5, True).rect(2, 4, F.W - 2, 6, 'ink', 0) and None}); h.cube([-3.4, 32.4, -16], [6.8, 5, 3.4], 'smooth', 'cloth', over={'north': lambda F: (F.rect(4, 1, 6, 3, 'ink', 0), F.rect(F.W - 6, 1, F.W - 4, 3, 'ink', 0), F.rect(2, F.H - 3, F.W - 2, F.H - 2, 'ink', 0)) and None}); h.cube([-3.6, 41.6, -11.6], [7.2, 3, 7], 'fur', 'cloth', tag='crest')
    j = m.bone('jaw', [0, 33.4, -11], 'head'); j.cube([-3.2, 30.4, -15.6], [6.4, 2.4, 6], 'smooth', 'cloth'); [j.cube([x, 32, -15.8], [1.2, 2.6, 1], 'bone', 'bone') for x in (-2.8, 1.6)]
    for sx, s in ((-1, 'right'), (1, 'left')):
        x = -17 if sx < 0 else 9; a = m.bone(s + 'Arm', [11 * sx, 35, 0], 'body', [-24, 0, 0]); a.cube([x, 21, -4.6], [8, 17, 9], 'fur', 'ink', tag='ua'); a.cube([x - .6, 32, -5.2], [9.2, 7, 10.2], 'metal', 'leaf', trim='gold', tag='pad'); f = m.bone(s + 'Fore', [13 * sx, 22, 0], s + 'Arm', [6, 0, 0]); f.cube([x - .8, 7, -5], [9.6, 16, 10], 'fur', 'ink', tag='fa'); f.cube([x - 1, 12, -5.4], [10, 5, 10.8], 'metal', 'leaf', trim='gold', tag='brace'); f.cube([x - .4, 3, -5], [8.8, 5, 9], 'smooth', 'cloth', tag='fist')
        l = m.bone(s + 'Leg', [5 * sx, 14, 3], 'root'); lx = -9 if sx < 0 else 1; l.cube([lx, 3, -1.6], [8, 12, 9], 'fur', 'ink', tag='leg'); l.cube([lx, 0, -5], [8, 4, 12], 'smooth', 'cloth', tag='foot')
    return m

def maw():
    m = Model('maw', (7, 6)); m.bone('root', [0, 0, 0]); b = m.bone('body', [0, 18, 0], 'root'); ov = {'all': veins('violet', .07, 6)}
    b.cube([-11, 12, -9], [22, 20, 20], 'void', 'void', over=ov); b.cube([-13, 16, -6], [26, 13, 14], 'chitin', 'ink', over=ov, tag='wide'); b.cube([-8, 31, -6], [16, 5, 14], 'chitin', 'ink', over=ov, tag='top')
    eye = lambda F: (lambda y, x: (F.col.__setitem__(np.hypot(x - F.W / 2 + .5, (y - F.H / 2 + .5)) < F.W * .5, F.ramp('bone')[4]), F.col.__setitem__(np.hypot(x - F.W / 2 + .5, y - F.H / 2 + .5) < F.W * .36, F.ramp('crimson')[4]), F.g.__setitem__(np.hypot(x - F.W / 2 + .5, y - F.H / 2 + .5) < F.W * .36, True), F.col.__setitem__((np.abs(x - F.W / 2 + .5) < F.W * .08) & (np.abs(y - F.H / 2 + .5) < F.H * .32), F.ramp('ink')[0]), None)[-1])(*F.grid())
    u = m.bone('head', [0, 24, -4], 'body'); u.cube([-10, 23, -15], [20, 11, 12], 'chitin', 'ink', over=ov, tag='upper'); e = m.bone('eye', [0, 29, -15], 'head'); e.cube([-4, 25.5, -16.2], [8, 7, 2], 'smooth', 'void', over={'north': eye}); [u.cube([x, 29, -15.8], [2.4, 2.4, 1.4], 'glow', 'crimson', glow=True) for x in (-8.6, 6.2)]
    j = m.bone('jaw', [0, 18, -3], 'body', [16, 0, 0]); j.cube([-9.4, 11, -15], [18.8, 6, 13], 'chitin', 'ink', over=ov, tag='lower'); j.cube([-8, 16.6, -13.6], [16, .8, 11], 'glow', 'crimson', glow=True)
    for i, x in enumerate(np.linspace(-8.6, 7, 6)): u.cube([float(x), 18.8 + (i % 2), -14.8], [1.7, 4.6, 1.6], 'bone', 'bone', tag='tooth'); j.cube([float(x) + .9, 16.8, -14.6], [1.5, 3.6 + (i % 2), 1.5], 'bone', 'bone', tag='tooth2')
    for i in range(6):
        an = i * 60 + 30; r = np.radians(an); px, pz = 9 * np.sin(r), 9 * np.cos(r) + 1; p = 'body'
        for k in range(3): t = m.bone(f'tent{i}' + 'abc'[k], [px, 13 - k * 0 if k == 0 else 13, pz + k * 9], p, [(38, -22, -30)[k], an if k == 0 else 0, 0]); w = 4.4 - k * 1.2; t.cube([px - w / 2, 13 - w / 2, pz + k * 9 - .4], [w, w, 9.8], 'scales' if k < 2 else 'crystal', 'void' if k < 2 else 'violet', over=ov if k < 2 else {}, tag='t' + str(k)); p = t.name
    for i, (x, y, z, h) in enumerate(((-7, 35, 0, 7), (-3, 35.6, 4, 9), (2, 35.6, 1, 11), (6, 35, 4, 7), (0, 35, -3, 6))): b.cube([x - 1.2, y - 1, z - 1.2], [2.4, h, 2.4], 'crystal', 'violet', rot=[-14 + i * 5, 0, x * 3.6], pivot=[x, y, z])
    return m

CREATURE_MODELS = dict(wolf=wolf, deer=deer, serpent=serpent, eagle=eagle, tortoise=tortoise, panther=panther, scorpion=scorpion, fox=fox, moth=moth, qilin=qilin, dragon=dragon, crawler=crawler, sentinel=sentinel, roc=roc, ape=ape, scorpion_empress=lambda: scorpion('scorpion_empress', 'ink', 'amber', True), matriarch=lambda: fox('matriarch', 9, 'snow', 'ice', True), maw=maw)
