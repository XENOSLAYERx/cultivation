"""Humanoid family: villagers, sect cultivators, bandits, demons, soldiers, humanoid bosses."""
import numpy as np
from model import Model

def face(eye='ink', brow='ink', skin='skin', beard=None, mouth=True, glow=False, old=False, fem=False, scar=False, mark=None, blush=False, closed=False, mask=None):
    def f(F):
        k = {'w': ('bone', 5), 'e': (eye, 4 if glow else 1, glow), 'E': (eye, 5 if glow else 3, glow), 'b': (brow, 1), 's': (skin, 1), 'm': ('red' if fem else skin, 3 if fem else 1), 'n': (skin, 2), 'c': ('red', 4)}
        if closed: F.rows(['.sss......sss...'], 1, 9, k)
        else:
            F.rows(['.bbb......bbb...' if not old else 'bbbb......bbbb..', '................' if not fem else '.bbb......bbb...', '.weE......Eew...' if not glow else '.EEE......EEE...', '.wee......eew...' if not glow else '.eEe......eEe...'], 1, 6, k)
        F.rows(['..n.', '.nn.'], 6, 10, k)
        if mouth: F.rows(['.mmmm.' if not fem else '..mm..'], 5, 13, k)
        if blush: F.rows(['cc........cc'], 2, 11, k)
        if old: F.rows(['s.............s', '.s...........s.'], 0, 10, k)
        if scar: F.rows(['m....', '.m...', '..m..', '...m.', '....m'], 9, 5, {'m': ('red', 2)})
        if beard:
            y, x = F.grid(); m = (y >= 12) & (np.abs(x - 7.5) < 6.5 - (y == 12) * 3); m &= ~((y == 13) & (np.abs(x - 7.5) < 2)); F.col[m] = np.array(F.ramp(beard))[np.where((x + y) % 3 == 0, 3, 4)[m]]
        if mark: F.rows(['.m.', 'mMm', '.m.'], 6, 2, {'m': (mark, 3, True), 'M': (mark, 5, True)})
        if mask: y, x = F.grid(); m = y >= 10; F.col[m] = np.array(F.ramp(mask))[np.where((x + y * 2) % 5 == 0, 1, 2)[m]]
    return f

def hem(r1='gold', r2=None):
    def f(F):
        y, x = F.grid(); F.col[(y == F.H - 3)] = F.ramp(r1)[3]
        if r2: F.col[(y == F.H - 5) & (x % 3 == 0)] = F.ramp(r2)[4]
    return f
def lapel(trim='gold', inner='bone', emblem=None):
    def f(F):
        y, x = F.grid(); c = F.W / 2 - .5; d = np.abs(x - c); F.col[(d < 4.5 - y * .55)] = F.ramp(inner)[4]; F.col[np.abs(d - (4.8 - y * .5)) < .9] = F.ramp(trim)[3]; F.col[np.abs(x - c - (y - 9) * .35 + .5)[:] * (y > 8) + (y <= 8) * 9 < .8] = F.ramp(trim)[3]
        if emblem: F.rows(['.ee.', 'e..e', 'e..e', '.ee.'], int(F.W) - 6, 7, {'e': (emblem, 4)})
    return f
def plates(r='gold'):
    def f(F):
        y, x = F.grid(); F.col[(y % 5 == 4)] = F.ramp('ink')[1]; F.col[(y % 5 == 0) & (x % 4 == 1)] = F.ramp(r)[4]
    return f
def cracks(r='crimson', p=.10):
    def f(F):
        from model import vnoise
        n = vnoise(F.r, F.H, F.W, 4); m = np.abs(n - .5) < p * .5; F.col[m] = F.ramp(r)[4]; F.g[m] = True
    return f

def humanoid(name, robe='azure', trim='gold', skin='skin', hair='ink', hair_style='topknot', face_opts=None, legs='ink', skirt=True, sleeve=True, under='bone', emblem=None, armor=None, hat=None, weapon=None, cape=None, halo=None, wings=None, scale=1, bulk=0, beard_long=None, glowcrack=None, mats=None, extra=None, child=False, arms4=False, horns=None, bounds=None):
    m = Model(name, bounds or (3, 3.2)); mats = mats or {}; cm = mats.get('cloth', 'cloth'); sm = mats.get('skin', 'smooth'); B = bulk; ov = {}
    if glowcrack: ov = {'all': cracks(glowcrack)}
    root = m.bone('root', [0, 0, 0]); w = m.bone('waist', [0, 12, 0], 'root')
    body = m.bone('body', [0, 24, 0], 'waist'); body.cube([-4 - B, 12, -2 - B / 2], [8 + 2 * B, 12, 4 + B], cm, robe, over={'north': lapel(trim, under, emblem), **({'south': cracks(glowcrack)} if glowcrack else {})}, tag='torso')
    body.cube([-4 - B, 12, -2 - B / 2], [8 + 2 * B, 2, 4 + B], 'cloth', trim, inflate=.3); body.cube([-1, 9, -2.9 - B / 2], [2, 4, .5], 'cloth', trim)
    if armor:
        body.cube([-4 - B, 16, -2 - B / 2], [8 + 2 * B, 8, 4 + B], 'metal', armor, inflate=.55, over={'all': plates(trim)}, tag='cuirass')
    head = m.bone('head', [0, 24, 0], 'body'); fo = dict(skin=skin); fo.update(face_opts or {}); head.cube([-4, 24, -4], [8, 8, 8], sm, skin, over={'north': face(**fo), **({'east': cracks(glowcrack), 'west': cracks(glowcrack)} if glowcrack else {})}, tag='face')
    H = lambda *a, **k: head.cube(*a, **k)
    if hair_style != 'bald':
        H([-4, 28.5, -3.6], [8, 4, 8], 'hair', hair, inflate=.35); H([-4, 24, .5], [8, 6, 4], 'hair', hair, inflate=.3); H([-4.3, 26, -4.35], [1.5, 5, 1], 'hair', hair); H([2.8, 26, -4.35], [1.5, 5, 1], 'hair', hair); H([-3, 30.6, -4.45], [6, 1.6, .6], 'hair', hair)
    if hair_style in ('topknot', 'crownknot'): H([-1.5, 32, 0], [3, 3, 3], 'hair', hair); H([-2, 32.6, -.4], [4, 1, 4], 'metal', trim)
    if hair_style == 'crownknot': H([-2.5, 33, -1], [5, 2.5, .6], 'metal', 'gold'); H([-.5, 35, -1], [1, 2, .6], 'metal', 'gold')
    if hair_style in ('long', 'crownknot', 'ponytail', 'topknot', 'wild'):
        t = m.bone('hairBack', [0, 31, 4], 'head', [8, 0, 0]); L = {'long': 15, 'crownknot': 13, 'ponytail': 13, 'topknot': 9, 'wild': 12}[hair_style]; wd = {'ponytail': 3, 'wild': 9}.get(hair_style, 7); t.cube([-wd / 2, 31 - L, 3.6], [wd, L, 1.6], 'hair', hair)
        if hair_style == 'ponytail': t.cube([-2, 29, 3.2], [4, 1.4, 2.4], 'cloth', trim)
    if hair_style == 'buns': H([-6, 30.5, -1], [3, 3, 3], 'hair', hair); H([3, 30.5, -1], [3, 3, 3], 'hair', hair); H([-6.2, 31, -1.2], [1, 1, 3.4], 'cloth', trim); H([5.2, 31, -1.2], [1, 1, 3.4], 'cloth', trim)
    if beard_long: bb = m.bone('beard', [0, 25, -4], 'head'); bb.cube([-2, 18, -4.7], [4, 7, 1], 'hair', beard_long)
    if hat == 'straw': H([-8, 32, -8], [16, 1, 16], 'wood', 'paper', tag='brim'); H([-5, 33, -5], [10, 1.5, 10], 'wood', 'paper'); H([-2.5, 34.5, -2.5], [5, 2, 5], 'wood', 'paper')
    if hat == 'hood': H([-4, 24, -4], [8, 9, 8], 'cloth', robe, inflate=.7, over={'north': lambda F: F.cut((lambda y, x: (y > 4) & (np.abs(x - F.W / 2 + .5) < 7))(*F.grid()))}, tag='hood')
    if hat == 'scholar': H([-4.2, 32, -4.2], [8.4, 3, 8.4], 'cloth', 'ink'); H([-1, 32, 4], [2, 1, 3], 'cloth', 'ink'); H([-9, 33, 2], [5, 1, 1], 'cloth', 'ink'); H([4, 33, 2], [5, 1, 1], 'cloth', 'ink')
    if hat == 'helm':
        H([-4, 28, -4], [8, 5, 8], 'metal', armor or 'steel', inflate=.6, over={'all': plates(trim)}, tag='helm'); H([-.5, 33.5, -.5], [1, 4, 1], 'metal', trim); H([-1.5, 36, -1.5], [3, 5, 3], 'hair', 'red'); H([-5.2, 24.5, -1], [1, 5, 4], 'metal', armor or 'steel'); H([4.2, 24.5, -1], [1, 5, 4], 'metal', armor or 'steel')
    if hat == 'crown':
        H([-4.4, 31.6, -4.4], [8.8, 2, 8.8], 'metal', 'gold')
        for x in (-4, -.75, 2.5): H([x, 33.6, -4.4], [1.5, 3 if x == -.75 else 2, .8], 'metal', 'gold')
        H([-5.5, 34.5, -2.5], [11, .6, 6], 'metal', 'ink')
        for x in (-4.5, -1.5, 1.5, 4): H([x, 31.5, -2.6], [.5, 3, .3], 'glow', 'gold', glow=True)
    if horns:
        for sx in (-1, 1): H([2.6 if sx > 0 else -4.1, 31, -2.5], [1.5, 4, 1.5], 'bone', horns, rot=[-18, 0, 22 * sx], pivot=[3.2 * sx, 31, -2]); H([4 if sx > 0 else -5, 34, -3.6], [1, 4, 1], 'bone', horns, rot=[-34, 0, 8 * sx], pivot=[4.4 * sx, 34, -3])
    for side, sx in (('right', -1), ('left', 1)):
        a = m.bone(side + 'Arm', [5 * sx + B * sx, 22, 0], 'body'); x0 = (-8 - B if sx < 0 else 4 + B); aw = 4 + (B > 0)
        if sx < 0 and B: x0 = -9 - B + .0
        a.cube([x0, 12, -2], [aw, 12, 4], cm, robe, tag='arm', over=ov); a.cube([x0 + .5, 10.6, -1.5], [aw - 1, 2.4, 3], sm, skin)
        if sleeve: a.cube([x0 - .5, 11.5, -2.6], [aw + 1, 6, 5.6], cm, robe, trim=trim, tag='cuff')
        if armor: a.cube([x0 - (.8 if sx < 0 else .2), 20, -2.8], [aw + 1, 4.4, 5.6], 'metal', armor, over={'all': plates(trim)}, tag='pauldron')
        item = m.bone(side + 'Item', [6 * sx + B * sx, 11.5, -1], side + 'Arm'); 
        if arms4:
            a2 = m.bone(side + 'Arm2', [5 * sx + B * sx, 18, 1], 'body', [0, 0, 28 * sx * -1]); a2.cube([x0, 8, -1], [aw, 11, 4], cm, robe, tag='arm'); a2.cube([x0 + .5, 6.6, -.5], [aw - 1, 2.4, 3], sm, skin); a2.cube([x0 - .5, 8, -1.6], [aw + 1, 5, 5.2], cm, robe, trim=trim, tag='cuff')
        l = m.bone(side + 'Leg', [2 * sx, 12, 0], 'root'); lx = -4 if sx < 0 else 0; l.cube([lx + .1 * -sx, 0, -2], [3.9, 12, 4], 'cloth', legs, tag='leg'); l.cube([lx - .1, 0, -2.5], [4.1, 3, 4.6], 'smooth', 'ink' if legs != 'ink' else 'wood')
        if skirt: l.cube([lx - (.6 if sx < 0 else 0), 1.5, -2.7], [4.6, 11, 5.4], cm, robe, trim=trim, tag='skirt', over={'north': hem(trim), 'south': hem(trim)})
    if cape: c = m.bone('cape', [0, 24, 2.6 + B / 2], 'body', [6, 0, 0]); c.cube([-5 - B, 3, 2.6 + B / 2], [10 + 2 * B, 21, .8], 'cloth', cape, trim=trim, tag='cape')
    if halo:
        h = m.bone('halo', [0, 28, 6], 'body'); n = 16
        for k in range(n):
            an = k * 360 / n; h.cube([-1.6, 36.4, 6], [3.2, 1.2, .6], 'glow', halo, glow=True, rot=[0, 0, an], pivot=[0, 28, 6.3])
            if k % 2 == 0: h.cube([-.5, 37.4, 6], [1, 3, .6], 'glow', halo, glow=True, rot=[0, 0, an], pivot=[0, 28, 6.3])
    if wings:
        for sx in (-1, 1):
            wn = m.bone(('right' if sx < 0 else 'left') + 'Wing', [1.5 * sx, 21, 2.4], 'body', [0, 24 * -sx, 0])
            for j, (L, y0, rz) in enumerate(((13, 20, 34), (15, 17.5, 12), (13, 15, -10), (10, 13, -32))): wn.cube([1.5 if sx > 0 else -1.5 - L, y0, 2.4 + j * .25], [L, 3, .6], 'feather', wings, rot=[0, 0, -rz * sx], pivot=[1.5 * sx, y0 + 1.5, 2.6], tag='quill')
    if weapon: _weapon(m, weapon)
    if extra: extra(m)
    return m

def _weapon(m, spec):
    kind, ramp, *g = spec if isinstance(spec, tuple) else (spec, 'steel'); r = m.bones['rightItem']; x = r.pivot[0]; glow = bool(g and g[0]); mat = 'glow' if glow else 'metal'
    if kind == 'sword': r.cube([x - .5, 11, -5.5], [1, 1, 5], 'wood', 'wood'); r.cube([x - .7, 10, -6.4], [1.4, 3, 1], 'metal', 'gold'); r.cube([x - .3, 10.6, -22], [.6, 1.9, 15.8], mat, ramp, glow=glow); r.cube([x - .3, 11.1, -23.5], [.6, .9, 1.5], mat, ramp, glow=glow)
    if kind == 'saber': r.cube([x - .5, 11, -4.5], [1, 1, 5], 'wood', 'wood'); r.cube([x - .8, 10, -5.4], [1.6, 3, 1], 'metal', 'gold'); r.cube([x - .3, 10.4, -15], [.6, 2.6, 9.8], mat, ramp, glow=glow); r.cube([x - .3, 11.2, -21], [.6, 3, 6.4], mat, ramp, glow=glow, rot=[-10, 0, 0], pivot=[x, 12, -15])
    if kind == 'greatsaber': r.cube([x - .7, 10.8, -4], [1.4, 1.4, 8], 'wood', 'wood'); r.cube([x - 1, 9.4, -5], [2, 4.4, 1.2], 'metal', 'gold'); r.cube([x - .5, 9.6, -20], [1, 4.4, 15.2], mat, ramp, glow=glow); r.cube([x - .5, 11.2, -26], [1, 4, 6.4], mat, ramp, glow=glow, rot=[-12, 0, 0], pivot=[x, 13, -20]); r.cube([x - .3, 14, -16], [.6, 1, 9], 'metal', 'gold')
    if kind == 'spear': r.cube([x - .5, 11.1, -20], [1, 1, 32], 'wood', 'red'); r.cube([x - .9, 10.6, -22], [1.8, 1.9, 2.4], 'hair', 'red'); r.cube([x - .3, 10.4, -28], [.6, 2.4, 6.4], mat, ramp, glow=glow); r.cube([x - .3, 11, -30], [.6, 1.2, 2], mat, ramp, glow=glow)
    if kind == 'halberd':
        r.cube([x - .6, 11, -22], [1.2, 1.2, 36], 'wood', 'ink'); r.cube([x - .3, 10.2, -31], [.6, 2.8, 9.4], mat, ramp, glow=glow); r.cube([x - .3, 12.2, -25], [.6, 5, 5], mat, ramp, glow=glow); r.cube([x - .3, 6.4, -24.4], [.6, 4.6, 3.4], mat, ramp, glow=glow); r.cube([x - 1, 10.6, -22.6], [2, 2, 2], 'hair', 'red')
    if kind == 'bow':
        l = m.bones['leftItem']; x = l.pivot[0]; l.cube([x - .5, 8, -3], [1, 7, 1.2], 'wood', 'wood'); l.cube([x - .5, 14, -2.6], [1, 6, 1], 'wood', 'wood', rot=[-22, 0, 0], pivot=[x, 14.5, -2]); l.cube([x - .5, 3, -2.6], [1, 6, 1], 'wood', 'wood', rot=[22, 0, 0], pivot=[x, 8.5, -2]); l.cube([x - .1, 3.6, .4], [.2, 16, .2], 'bone', 'bone')
    if kind == 'staff':
        r.cube([x - .5, -2, -1.5], [1, 30, 1], 'wood', 'wood'); r.cube([x - 1.5, 28, -2.5], [3, 3, 3], 'glow', ramp, glow=True); r.cube([x - 2.2, 27.4, -3.2], [4.4, .8, 4.4], 'metal', 'gold')
    if kind == 'fan': r.cube([x - 3.5, 9, -8], [7, .5, 7], 'cloth', ramp, trim='gold')

E = lambda **k: k
SKINS = {  # NPC skins: all use the same bone names, one geometry each for silhouette variety
    'elder_m': E(robe='wood', trim='gold', hair='snow', hair_style='topknot', beard_long='snow', face_opts=E(beard='snow', old=True, brow='snow'), weapon=('staff', 'jade')),
    'elder_f': E(robe='leaf', trim='amber', hair='steel', hair_style='buns', face_opts=E(old=True, brow='steel', fem=True)),
    'scholar_f': E(robe='violet', trim='bone', hair='ink', hair_style='long', face_opts=E(fem=True, eye='violet'), under='bone'),
    'scholar_m': E(robe='ink', trim='steel', hair='ink', hair_style='topknot', hat='scholar', face_opts=E()),
    'smith': E(robe='ember', trim='wood', skirt=False, sleeve=False, hair='wood', hair_style='bald', bulk=1, face_opts=E(beard='wood', brow='wood')),
    'merchant': E(robe='gold', trim='red', hair='ink', hair_style='topknot', bulk=1, face_opts=E(blush=True)),
    'child': E(robe='red', trim='gold', hair='ink', hair_style='buns', skirt=False, face_opts=E(blush=True)),
    'drunk': E(robe='steel', trim='wood', hair='snow', hair_style='wild', face_opts=E(beard='snow', closed=True, blush=True)),
    'azure_master': E(robe='snow', trim='azure', hair='snow', hair_style='crownknot', beard_long='snow', cape='azure', face_opts=E(beard='snow', brow='snow', eye='azure'), emblem='azure'),
    'azure_elder': E(robe='azure', trim='bone', hair='steel', hair_style='topknot', beard_long='steel', face_opts=E(beard='steel', old=True, brow='steel')),
    'azure_disciple': E(robe='azure', trim='bone', hair_style='topknot', emblem='azure', weapon=('sword', 'steel')),
    'azure_disciple_f': E(robe='azure', trim='bone', hair_style='ponytail', face_opts=E(fem=True), emblem='azure'),
    'azure_rival': E(robe='snow', trim='violet', hair='wood', hair_style='ponytail', cape='violet', face_opts=E(eye='violet', mark='violet'), weapon=('sword', 'azure')),
    'verdant_master': E(robe='jade', trim='gold', hair='wood', hair_style='crownknot', face_opts=E(fem=True, eye='jade'), cape='leaf'),
    'verdant_elder': E(robe='leaf', trim='gold', hair='snow', hair_style='bald', beard_long='snow', face_opts=E(beard='snow', old=True, brow='snow')),
    'verdant_disciple': E(robe='jade', trim='bone', hair_style='topknot'), 'verdant_disciple_f': E(robe='jade', trim='bone', hair_style='long', face_opts=E(fem=True)),
    'hunter_f': E(robe='wood', trim='leaf', hair='ember', hair_style='ponytail', skirt=False, face_opts=E(fem=True), armor='wood'),
    'crimson_master': E(robe='crimson', trim='gold', hair='ember', hair_style='wild', bulk=1, face_opts=E(beard='ember', brow='ember', eye='ember'), armor='amber', skirt=True),
    'crimson_elder': E(robe='ink', trim='ember', hair='steel', hair_style='topknot', bulk=1, face_opts=E(beard='steel', scar=True), sleeve=False),
    'crimson_disciple': E(robe='crimson', trim='gold', hair_style='topknot', sleeve=False, bulk=1), 'crimson_disciple_f': E(robe='crimson', trim='gold', hair_style='buns', sleeve=False, face_opts=E(fem=True, scar=True)),
    'frost_master': E(robe='ice', trim='steel', hair='snow', hair_style='crownknot', cape='ice', face_opts=E(fem=True, eye='azure', mark='azure', brow='steel')),
    'frost_elder': E(robe='azure', trim='ice', hair='bone', hair_style='topknot', beard_long='bone', face_opts=E(beard='bone', old=True, brow='steel')),
    'frost_disciple': E(robe='ice', trim='azure', hair_style='topknot'), 'frost_disciple_f': E(robe='ice', trim='azure', hair_style='buns', face_opts=E(fem=True, blush=True)),
    'umbral_master': E(robe='ink', trim='violet', hair='ink', hair_style='crownknot', cape='void', face_opts=E(eye='violet', glow=True, mark='violet')),
    'umbral_elder': E(robe='void', trim='steel', hair='steel', hair_style='long', hat='hood', face_opts=E(old=True, eye='violet')),
    'umbral_disciple': E(robe='void', trim='violet', hair_style='topknot', face_opts=E(mask='ink')), 'umbral_disciple_f': E(robe='void', trim='crimson', hair_style='ponytail', face_opts=E(fem=True, eye='crimson')),
    'hermit': E(robe='bone', trim='ink', hair='snow', hair_style='bald', hat='straw', face_opts=E(closed=True, beard='snow')),
    'peddler': E(robe='wood', trim='leaf', hat='straw', hair_style='topknot', face_opts=E(), extra=lambda m: (m.bones['body'].cube([-5, 13, 2.6], [10, 11, 5], 'wood', 'wood'), m.bones['body'].cube([-4, 24, 3], [8, 3, 4], 'cloth', 'red'))),
    'immortal_hermit': E(robe='bone', trim='gold', hair='bone', hair_style='crownknot', beard_long='bone', cape='gold', halo='gold', face_opts=E(beard='bone', eye='gold', brow='steel')),
    'fisher': E(robe='azure', trim='bone', hat='straw', hair='steel', hair_style='topknot', face_opts=E(beard='steel', old=True)),
}
FOES = {
    'bandit': E(robe='wood', trim='red', legs='ink', skirt=False, sleeve=False, hair_style='wild', face_opts=E(mask='red', scar=True), armor='wood', weapon=('saber', 'steel')),
    'bandit_archer': E(robe='leaf', trim='wood', legs='ink', skirt=False, sleeve=False, hair_style='topknot', hat='hood', face_opts=E(mask='ink'), weapon=('bow', 'wood')),
    'rogue': E(robe='steel', trim='crimson', hair_style='long', hat='straw', face_opts=E(eye='crimson', scar=True), weapon=('sword', 'crimson'), cape='ink'),
    'demon': E(robe='ink', trim='crimson', skin='cloth', hair='bone', hair_style='wild', face_opts=E(eye='crimson', glow=True, skin='cloth', mark='crimson'), horns='ink', weapon=('saber', 'crimson', True), cape='crimson', glowcrack=None),
    'wraith': E(robe='ink', trim='steel', skin='void', hair_style='bald', face_opts=E(eye='azure', glow=True, skin='void', mouth=False), armor='steel', hat='helm', weapon=('spear', 'steel'), mats=E(cloth='cloth')),
    'heaven_soldier': E(robe='snow', trim='gold', armor='gold', hat='helm', hair_style='bald', face_opts=E(eye='gold', glow=True, mouth=False), weapon=('spear', 'gold', True), wings='snow', bounds=(5, 3.4)),
    'corrupted': E(robe='snow', trim='violet', skin='steel', hair='snow', hair_style='crownknot', face_opts=E(eye='violet', glow=True, skin='steel', mark='violet'), halo='violet', cape='void', weapon=('sword', 'violet', True), glowcrack='violet'),
    'heart_demon': E(robe='void', trim='violet', skin='ink', hair='void', hair_style='long', face_opts=E(eye='crimson', glow=True, skin='ink', mouth=False), weapon=('sword', 'crimson', True), glowcrack='crimson', mats=E(cloth='void', skin='void')),
    'bandit_king': E(robe='red', trim='gold', hair='ink', hair_style='wild', bulk=2, armor='steel', face_opts=E(scar=True, beard='ink', eye='ember'), weapon=('greatsaber', 'steel'), cape='wood', sleeve=False, bounds=(4, 3.4)),
    'general': E(robe='ink', trim='crimson', skin='void', hair_style='bald', bulk=2, armor='violet', hat='helm', face_opts=E(eye='crimson', glow=True, skin='void', mouth=False), weapon=('halberd', 'steel'), cape='crimson', glowcrack='violet', bounds=(5, 3.6)),
    'magistrate': E(robe='gold', trim='bone', skin='jade', hair='bone', hair_style='bald', hat='crown', bulk=1, face_opts=E(eye='gold', glow=True, skin='jade', closed=False, mark='gold'), halo='gold', arms4=True, cape='bone', weapon=('sword', 'gold', True), bounds=(5, 4)),
    'emperor': E(robe='ink', trim='gold', skin='ink', hair='bone', hair_style='long', hat='crown', face_opts=E(eye='gold', glow=True, skin='ink', mouth=False), halo='gold', cape='gold', armor='gold', weapon=('sword', 'gold', True), glowcrack='gold', bounds=(5, 4)),
}
