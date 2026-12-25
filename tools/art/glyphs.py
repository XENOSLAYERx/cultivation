"""HUD glyph sheet (font/glyph_E5.png) and technique icons."""
import numpy as np
from PIL import Image, ImageDraw
from pix import RAMPS, Canvas
from fx_art import fx, flying_sword
from model import render
import icons
CELL = 32
def bead(ramp, fill):
    im = np.zeros((CELL, CELL, 4), np.uint8); y, x = np.mgrid[0:CELL, 0:CELL] + .5; X, Y = x - 12, y - 16; d = np.hypot(X, Y); L = RAMPS[ramp]; im[d < 11.6] = (*RAMPS['ink'][0], 255); im[d < 10] = (*RAMPS['ink'][2], 235); im[(d < 10) & (Y < -3)] = (*RAMPS['ink'][1], 235)
    lvl = 10 - 20 * fill; m = (d < 9.4) & (Y > lvl)
    if fill > 0:
        sh = np.clip(3.2 - (X + Y) * .13 - (d > 7.6) * 1.1, 1, 5).astype(int); im[m, :3] = np.array(L)[sh][m]; im[m, 3] = 255; im[m & (np.abs(Y - lvl) < 1.3) & (fill < 1), :3] = L[5]; hl = (np.hypot(X + 3.4, Y + 4) < 2.2) & m; im[hl, :3] = 255
    return Image.fromarray(im, 'RGBA')
def paste_icon(shape, ramp, opt=None): return icons.icon(shape, ramp, opt).resize((CELL, CELL), 0)
def sigil(ramp, art):  # element emblem: disc with pictogram
    im = np.zeros((CELL, CELL, 4), np.uint8); y, x = np.mgrid[0:CELL, 0:CELL] + .5; X, Y = (x - 16) / 15, (y - 16) / 15; d = np.hypot(X, Y); L = RAMPS[ramp]; im[d < 1] = (*L[0], 255); im[d < .88] = (*L[1], 255); im[(d < .88) & (d > .76)] = (*L[3], 255); a = np.arctan2(Y, X); m = art(X, Y, d, a) & (d < .74); im[m] = (*L[5], 255); s = np.roll(m, 1, 0) & ~m & (d < .74); im[s] = (*L[2], 255); return Image.fromarray(im, 'RGBA')
EL_ART = {
    'none': ('steel', lambda X, Y, d, a: np.abs(d - .4) < .1), 'metal': ('steel', lambda X, Y, d, a: (np.abs(X) < .5 - Y * .2) & (np.abs(Y) < .16) | (np.abs(X) < .14) & (np.abs(Y) < .5)), 'wood': ('leaf', lambda X, Y, d, a: (np.abs(X) < .09) | (np.abs(np.abs(X) - (Y * -.5 + .22)) < .09) & (Y < .4)), 'water': ('azure', lambda X, Y, d, a: np.abs(((Y * 3.2 + .5 * np.sin(X * 6)) % 1) - .5) < .2), 'fire': ('ember', lambda X, Y, d, a: np.hypot(X * (1.3 + 1.6 * np.clip(-Y, 0, 1)), (Y - .15) * .9) < .46), 'earth': ('wood', lambda X, Y, d, a: (Y > np.abs(X) * 1.1 - .45) & (Y < .4)),
    'wind': ('jade', lambda X, Y, d, a: np.abs(np.sin(a + d * 7)) < .32), 'lightning': ('violet', lambda X, Y, d, a: np.abs(X - np.where(Y < 0, -.2 - Y * .7 - .1, .38 - Y * .75 - .1)) < .15), 'ice': ('ice', lambda X, Y, d, a: np.min([np.abs(np.sin(a + k * np.pi / 3)) * d for k in range(3)], 0) < .075), 'light': ('gold', lambda X, Y, d, a: (d < .3) | (np.cos(a * 8) > .7) & (d > .4)), 'dark': ('void', lambda X, Y, d, a: (d < .55) & (np.hypot(X - .25, Y + .1) > .45)), 'yang': ('amber', lambda X, Y, d, a: (d < .42)), 'yin': ('cloth', lambda X, Y, d, a: (d < .55) & (d > .36)), 'space': ('violet', lambda X, Y, d, a: (np.abs(d - .5) < .07) | (d < .16) | (np.abs(Y - X * .4) < .06)), 'time': ('amber', lambda X, Y, d, a: (np.abs(X) < np.abs(Y) * .9) & (np.abs(Y) < .52)), 'sword': ('snow', lambda X, Y, d, a: (np.abs(X) < .1) & (Y < .35) & (Y > -.65) | (np.abs(Y - .36) < .08) & (np.abs(X) < .36) | (np.abs(X) < .07) & (Y > .3)), 'chaos': ('crimson', lambda X, Y, d, a: np.sin(a * 3 + d * 9) > .3)}
def arrow(k):
    c = Canvas(CELL); t = k * np.pi / 4; p = lambda r, b: (16 + r * np.sin(t + b), 16 - r * np.cos(t + b)); c.fill(c.poly([p(14, 0), p(13, 2.5), p(4, np.pi), p(13, -2.5)]), 'gold', .7); return c.img()
def realm_mark(i):
    im = np.zeros((CELL, CELL, 4), np.uint8); y, x = np.mgrid[0:CELL, 0:CELL] + .5; X, Y = (x - 16) / 15, (y - 16) / 15; d, a = np.hypot(X, Y), np.arctan2(Y, X); ramp = ['bone', 'jade', 'azure', 'gold', 'violet', 'cloth', 'void', 'jade', 'ember', 'violet', 'ice', 'gold', 'crimson', 'gold'][i]; L = RAMPS[ramp]; n = 3 + i % 6; pet = d < .52 + .42 * np.abs(np.cos(a * n / 2 + (i % 2) * .5)) ** (.6 + i * .06); im[pet] = (*L[1], 255); im[d < (.40 + .42 * np.abs(np.cos(a * n / 2 + (i % 2) * .5)) ** (.6 + i * .06))] = (*L[3], 255); im[d < .44] = (*L[0], 255); im[d < .34] = (*L[4], 255); im[d < .18] = (*L[5], 255)
    if i >= 10: im[(np.abs(d - .92) < .06)] = (*RAMPS['gold'][4], 255)
    return Image.fromarray(im, 'RGBA')
GLYPH = {}  # name -> codepoint
def sheet():
    S = Image.new('RGBA', (512, 512)); k = 0
    def put(name, im):
        nonlocal k; r, c = divmod(k, 16); S.paste(im, (c * CELL, r * CELL)); GLYPH[name] = 0xE500 + k; k += 1
    for nm, ramp in (('hp', 'crimson'), ('qi', 'azure'), ('cp', 'gold'), ('dev', 'violet'), ('foe', 'ember')):
        for f in range(5): put(f'{nm}{f}', bead(ramp, f / 4))
    for e, (rp, art) in EL_ART.items(): put('el_' + e, sigil(rp, art))
    for i in range(14): put(f'realm{i}', realm_mark(i))
    for d in range(8): put(f'dir{d}', arrow(d))
    for nm, (sh, rp) in dict(sword=('sword', 'steel'), fist=('gauntlet', 'steel'), palm=('leaf', 'jade'), spear=('spear', 'steel'), book=('book', 'jade'), seal=('seal', 'azure'), pill=('pill', 'jade'), stone=('crystal', 'azure'), core=('orb', 'amber'), token=('token', 'gold'), key=('key', 'jade'), herb=('grass', 'jade'), furnace=('cauldron', 'gold'), bell=('bell', 'gold'), mirror=('mirror', 'steel'), feather=('feather', 'gold'), fang=('fang', 'bone'), compass=('compass', 'azure'), hourglass=('hourglass', 'amber'), drum=('drum', 'ember'), crown=('crown', 'gold'), droplet=('droplet', 'crimson'), flower=('flower', 'ember'), talisman=('talisman', 'amber'), robe=('robe', 'azure'), shard=('shard', 'steel')).items(): put('i_' + nm, paste_icon(sh, rp))
    return S

# technique -> (effect model, tint ramp, yaw, pitch, repeats)
TI = dict(flowing_cloud_cuts=('crescent', 'ice', 30, 40), azure_dragon_slash=('crescent', 'azure', 200, 35), falling_star_thrust=('sword', 'gold', 10, 80), orbiting_blades=('halo', 'azure', 20, 10, 'sword'), thousand_shadow=('claw', 'void', 10, 5, 'sword'), seven_star_formation=('ring', 'azure', 10, 60, 'sword'), heavenly_execution=('sword', 'gold', 25, 10, 'bolt'), sword_domain=('ring', 'snow', 20, 40, 'tombsword'), void_severance=('crescent', 'violet', 100, 80), ten_thousand_swords=('sword', 'snow', 0, 0, 'multi'), primordial_cleave=('crescent', 'crimson', 45, 88),
    iron_fist_barrage=('fist', 'steel', 30, 15), white_tiger_descends=('claw', 'snow', 0, 0), dragon_elephant_fist=('fist', 'amber', -30, 20, 'ring'), star_shattering_fist=('fist', 'gold', 20, 10, 'star'), mountain_suppression=('palm', 'amber', 160, 60), cotton_cloud_palm=('palm', 'snow', 180, 85), myriad_lotus_palm=('lotus', 'leaf', 20, 40, 'palm'), heaven_covering_hand=('palm', 'gold', 200, 30, 'ring'), river_piercing_spear=('spear', 'azure', 20, 70), dragon_tail_sweep=('crescent', 'jade', 60, 70, 'spear'), hundred_birds=('bird', 'gold', 30, 50), sky_falling_spear=('spear', 'gold', 20, 5, 'pillar'),
    cloud_step=('ring', 'snow', 0, 20, 'gust'), wind_riding=('bird', 'jade', 200, 30), lightning_step=('bolt', 'violet', 45, 60), moon_mirror_step=('mirror', 'ice', 30, 5), void_walk=('ring', 'violet', 0, 88), iron_skin=('bell', 'steel', 20, 10), immortal_body=('halo', 'gold', 0, 0, 'star'), titan_vein_form=('mountain', 'amber', 30, 15, 'fist'), soul_lash=('crescent', 'cloth', 120, 60), soul_lantern=('lotus', 'gold', 10, 15, 'orb'), severing_gaze=('mirror', 'crimson', 0, 0), soul_suppression=('orb', 'void', 0, 0, 'halo'), dream_butterfly=('bird', 'cloth', 0, 88), crimson_lotus_flame=('lotus', 'ember', 15, 35), thorn_prison=('crystal', 'leaf', 0, 10), umbral_chains=('halo', 'void', 40, 30, 'claw'), rising_mountain_wall=('mountain', 'wood', 20, 25), frozen_lotus=('lotus', 'ice', 10, 60), returning_tide=('crescent', 'azure', 0, 20, 'ring'), chain_verdict=('bolt', 'violet', 0, 0), gale_spiral=('ring', 'jade', 40, 30, 'halo'), yin_yang_millstone=('orb', 'cloth', 0, 0, 'ring'), radiant_judgement=('pillar', 'gold', 0, 5), collapsing_star=('star', 'violet', 20, 20), nine_suns=('orb', 'ember', 0, 0, 'halo'), frozen_instant=('crystal', 'ice', 20, 20, 'halo'), golden_bell=('bell', 'gold', 30, 10), water_mirror=('mirror', 'azure', 0, 0), tortoise_array=('ring', 'jade', 20, 55, 'bell'), boiling_blood=('orb', 'crimson', 0, 0, 'claw'), grave_banner=('banner', 'void', 15, 5), soul_burning_strike=('fist', 'crimson', 40, 10, 'orb'), heaven_devouring=('ring', 'crimson', 0, 88, 'orb'), first_dawn=('halo', 'gold', 0, 0, 'pillar'))
def _r(kind, ramp, yaw, pitch, n=60):
    m = fx(kind); g = m.geo(); t, _ = m.paint(); tint = tuple(np.array(RAMPS[ramp][4]) / 255.); k = render(g, t, n, yaw, pitch, bg=(0, 0, 0), tint=tint); return np.array(k).astype(float)
def tech_icon(tid):
    kind, ramp, yaw, pitch, *ex = TI[tid]; L = np.array(RAMPS[ramp], float); n = 64; y, x = np.mgrid[0:n, 0:n] + .5; d = np.hypot(x - 32, y - 32) / 32; bg = L[0] * (1 - np.clip(1 - d, 0, 1)[..., None] * .75) + L[2] * np.clip(1 - d, 0, 1)[..., None] * .75; im = bg.copy()
    def add(k, yaw, pitch, s=60, ox=0, oy=0, w=1.):
        a = _r(k, ramp, yaw, pitch, s); o = (n - s) // 2; X, Y = o + ox, o + oy; x0, y0, x1, y1 = max(0, X), max(0, Y), min(n, X + s), min(n, Y + s); sub = im[y0:y1, x0:x1]; b = a[y0 - Y:y1 - Y, x0 - X:x1 - X]; l = np.clip(b.max(-1, keepdims=True) / 200, 0, 1) * w; sub[:] = sub * (1 - l) + b * l
    if ex and ex[0] == 'multi': [add('sword', 0, 0, s, ox, oy) for s, ox, oy in ((40, -20, -4), (40, 20, -4), (40, -10, 4), (40, 10, 4), (54, 0, 0))]
    else:
        if ex and ex[0] in ('ring', 'halo', 'pillar', 'star', 'bell', 'orb'): add(ex[0], 10, 60 if ex[0] == 'ring' else 5, 62, 0, 0, .55)
        add(kind, yaw, pitch, dict(sword=92, spear=96, bolt=130, banner=84, pillar=120, crescent=74, bird=70).get(kind, 54))
        if ex and ex[0] in ('sword', 'tombsword', 'bolt', 'palm', 'spear', 'claw', 'fist'): add(ex[0], 15, 8, dict(sword=80, spear=84, bolt=120, tombsword=66).get(ex[0], 46), 0, -2, .95)
    im = np.clip(im, 0, 255); out = np.zeros((n, n, 4), np.uint8); out[..., :3] = im; out[..., 3] = 255
    e = np.maximum(np.abs(x - 32), np.abs(y - 32)); c = (np.abs(x - 32) + np.abs(y - 32)) > 57; out[c] = 0; b = ((e > 29) | ((np.abs(x - 32) + np.abs(y - 32)) > 53)) & ~c; out[b, :3] = L[3]; b2 = ((e > 31) | ((np.abs(x - 32) + np.abs(y - 32)) > 55.4)) & ~c; out[b2, :3] = L[0]
    return Image.fromarray(out, 'RGBA')
